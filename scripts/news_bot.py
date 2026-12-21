#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
오루 뉴스속보 봇 (scripts/news_bot.py)
============================================================================
· 코인 / 국내주식 / 미국주식 공개 RSS + Google News RSS 수집 (Python 표준 라이브러리만 사용)
· HTML 엔티티/태그 정리, 중복 제거(data/news_seen.json), 최근 뉴스 JSON(news/data/latest.json) 생성
· 새 뉴스가 있을 때만 텔레그램 공개 채널 @oru_live_news_2612 로 HTML 속보 발송 (429 방어 · 도배 방지)
· --welcome : 채널 상단 고정용 [오루의 뉴스속보방 이용 안내 & 무료 링크 모음] 1회 발송
· --dry-run : 수집/선별/메시지 미리보기만 (파일 쓰기·발송 없음)
· --no-send : latest.json 만 갱신 (발송·seen 갱신 없음)

환경변수
  TELEGRAM_NEWS_BOT_TOKEN   (필수, 발송 시) 텔레그램 봇 토큰 — 절대 출력하지 않음
  TELEGRAM_NEWS_CHANNEL     (선택) 기본 @oru_live_news_2612
============================================================================
"""

import argparse
import hashlib
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

# ── 경로 / 상수 ────────────────────────────────────────────────────────────────
ROOT = Path(__file__).resolve().parent.parent
LATEST_PATH = ROOT / "news" / "data" / "latest.json"
SEEN_PATH = ROOT / "data" / "news_seen.json"

KST = timezone(timedelta(hours=9))
SITE = "https://sjo924237-cpu.github.io/daily-play-arcade"
CHART_URL = SITE + "/chart/"
NEWS_URL = SITE + "/news/"
TOOLS_URL = SITE + "/tools/"
YOUTUBE_URL = "https://www.youtube.com/@elwl1745"
BLOG_URL = "https://daily-life-tips-note.blogspot.com/"
TG_CHANNEL_LINK = "https://t.me/oru_live_news_2612"
DEFAULT_CHANNEL = "@oru_live_news_2612"

USER_AGENT = (
    "Mozilla/5.0 (compatible; OruNewsBot/1.0; +"
    "https://sjo924237-cpu.github.io/daily-play-arcade/)"
)

MAX_PER_CAT = 2          # 카테고리별 1회 최대 발송
MAX_TOTAL = 6            # 1회 최대 발송
MAX_PER_DAY = 24         # 하루(KST) 최대 발송 (도배 방지)
SEND_MAX_AGE_HOURS = 8   # 이보다 오래된 뉴스는 속보로 보내지 않음
FIRST_RUN_MAX_AGE_HOURS = 18
SEND_MIN_SCORE = 5.0
LATEST_MAX_AGE_HOURS = 72
LATEST_PER_CAT = 14
SEEN_RETENTION_DAYS = 14
SEEN_MAX_ITEMS = 4000
HTTP_TIMEOUT = 15
GNEWS_GAP_SEC = 1.5

CAT_ORDER = ["coin", "kr", "us"]
CAT_META = {
    "coin": {
        "label": "코인 속보",
        "short": "코인",
        "tg_header": "🚨 [코인 속보]",
        "emoji": "🪙",
        "accent": "#D9A35F",
    },
    "kr": {
        "label": "국내주식",
        "short": "국내주식",
        "tg_header": "📊 [국내증시]",
        "emoji": "🇰🇷",
        "accent": "#8FAE8B",
    },
    "us": {
        "label": "미국주식",
        "short": "미국주식",
        "tg_header": "🗽 [미국증시]",
        "emoji": "🇺🇸",
        "accent": "#7FA8A0",
    },
}

# 속보 메시지 하단 고정 파이프라인 링크 푸터
FOOTER_LINKS = [
    ("📈", "실시간 코인 차트", CHART_URL),
    ("📰", "전체 뉴스 허브", NEWS_URL),
    ("📺", "유튜브", YOUTUBE_URL),
    ("🛠️", "무료 도구·아케이드", TOOLS_URL),
    ("📝", "블로그", BLOG_URL),
]


# ── 키워드 사전 ────────────────────────────────────────────────────────────────
RELEVANCE = {
    "coin": [
        "비트코인", "이더리움", "솔라나", "리플", "도지코인", "알트코인", "코인", "가상자산",
        "가상화폐", "암호화폐", "디지털자산", "블록체인", "스테이블코인", "비트", "이더",
        "btc", "eth", "sol", "xrp", "doge", "bitcoin", "ethereum", "crypto", "altcoin",
        "blockchain", "stablecoin", "defi", "nft", "token", "btcusdt",
    ],
    "kr": [
        "코스피", "코스닥", "국내증시", "증시", "주가", "주식", "환율", "원달러", "원·달러",
        "외국인", "기관", "개인", "국고채", "회사채", "채권", "금리", "상장", "공모주",
        "배당", "실적", "어닝", "반도체", "삼성전자", "sk하이닉스", "현대차", "기아",
        "lg에너지", "셀트리온", "naver", "카카오", "포스코", "한화", "코스피200", "선물",
        "옵션", "거래소", "시가총액", "시총", "상한가", "하한가", "공매도", "etf", "펀드",
        "기준금리", "한국은행", "수급", "매수", "매도", "유상증자", "무상증자", "액면분할",
        "최대주주", "지분", "증권", "거래대금", "호가", "지수", "종합지수", "코스닥150",
    ],
    "us": [
        "나스닥", "s&p", "s&p500", "s&p 500", "다우", "다우존스", "엔비디아", "테슬라",
        "애플", "마이크로소프트", "아마존", "메타", "알파벳", "구글", "브로드컴", "tsmc",
        "amd", "팔란티어", "미국증시", "뉴욕증시", "월가", "연준", "fomc", "금리",
        "인플레이션", "cpi", "pce", "고용", "실적", "어닝", "국채", "달러", "나스닥100",
        "stock", "stocks", "nasdaq", "dow", "nvidia", "tesla", "apple", "microsoft",
        "amazon", "meta", "alphabet", "broadcom", "palantir", "federal reserve", "fed",
        "inflation", "earnings", "wall street", "treasury", "s&p 500", "dow jones",
        "stock market", "chip stocks", "ai stocks", "ipo", "tariff",
    ],
}

# 일반 경제/종합 피드에서 '확실히 시장·증시 기사'만 고르기 위한 강한 키워드
KR_STRONG = [
    "코스피", "코스닥", "증시", "주가", "주식", "환율", "원달러", "원·달러",
    "외국인 순매수", "외국인 매수", "외국인 매도", "외국인 투자자",
    "국고채", "공모주", "배당", "실적", "어닝", "삼성전자", "sk하이닉스",
    "현대차", "기아", "셀트리온", "naver", "카카오", "포스코", "lg에너지", "한화에어로",
    "시총", "시가총액", "상한가", "하한가", "공매도", "etf", "기준금리", "한국은행",
    "유상증자", "무상증자", "거래대금", "코스피200", "코스닥150",
]
US_STRONG = [
    "나스닥", "s&p", "s&p 500", "s&p500", "다우", "다우존스", "엔비디아", "테슬라",
    "애플", "마이크로소프트", "아마존", "메타", "알파벳", "브로드컴", "tsmc", "amd",
    "팔란티어", "미국증시", "뉴욕증시", "월가", "fomc", "인플레이션", "cpi", "pce",
    "stock", "stocks", "nasdaq", "dow", "nvidia", "tesla", "federal reserve", "fed",
    "earnings", "wall street", "treasury", "dow jones", "stock market", "s&p 500",
    "chip stocks", "ai stocks", "tariff",
]

PRIORITY_SOURCES = {
    "연합뉴스", "한국경제", "매일경제", "머니투데이", "서울경제", "조선비즈", "CNBC",
    "CoinDesk", "Cointelegraph", "The Block", "Decrypt", "블록미디어", "Bloomberg",
    "Reuters", "MarketWatch", "Barron's", "Yahoo Finance", "Investing.com",
}

SPAM_WORDS = [
    "리딩방", "수익 보장", "수익보장", "원금 보장", "원금보장", "고수익 보장",
    "무료 리딩", "급등주 추천", "세력", "작전주", "유료 회원", "프로모션 코드",
    "쿠폰 코드", "카카오톡 오픈채팅", "텔레그램 방", "입장료", "출금 신청",
]

# 종목 홍보성 정형 기사(뉴스핌 '장중수급포착' 등)는 속보·허브에서 제외
JUNK_TITLE_RE = re.compile(r"장중수급포착|외국인/기관 동시 순매수|외국인·기관 동시 순매수")
REPORTER_PREFIX_RE = re.compile(r"^\[[^\]]{2,24}기자\]\s*|^[가-힣]{2,4} 기자\s*[=:]?\s*")


# ── 공통 유틸 ──────────────────────────────────────────────────────────────────
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso_utc(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def kst_str(dt: datetime, with_sec: bool = False) -> str:
    k = dt.astimezone(KST)
    return k.strftime("%Y-%m-%d %H:%M:%S" if with_sec else "%Y-%m-%d %H:%M")


def esc(text: str) -> str:
    """텔레그램 HTML parse_mode 용 이스케이프"""
    return html.escape(str(text or ""), quote=False)


def esc_attr(text: str) -> str:
    return html.escape(str(text or ""), quote=True)


def strip_tags(text: str) -> str:
    if not text:
        return ""
    s = str(text)
    for _ in range(2):
        s = html.unescape(s)
    s = re.sub(r"<(script|style)\b[^>]*>.*?</\1>", " ", s, flags=re.S | re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    s = s.replace("\xa0", " ").replace("\u200b", "")
    s = re.sub(r"\s+", " ", s).strip()
    return s


def truncate(text: str, limit: int) -> str:
    text = (text or "").strip()
    if len(text) <= limit:
        return text
    return text[: max(1, limit - 1)].rstrip() + "…"


def load_json(path: Path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2, sort_keys=False)
        f.write("\n")
    os.replace(tmp, path)


def log(msg: str) -> None:
    print(msg, flush=True)


# ── HTTP ──────────────────────────────────────────────────────────────────────
def http_get_bytes(url: str, timeout: int = HTTP_TIMEOUT, retries: int = 2, backoff: float = 1.2):
    """외부 HTTP GET. 429/5xx 는 지수 백오프로 재시도. 실패 시 None."""
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "*/*",
        "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
    }
    last = ""
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}"
            if e.code == 429:
                wait = backoff * (attempt + 1) * 2.0
                retry_after = e.headers.get("Retry-After") if e.headers else None
                if retry_after and str(retry_after).isdigit():
                    wait = min(float(retry_after), 8.0)
                time.sleep(min(wait, 8.0))
                continue
            if 500 <= e.code < 600:
                time.sleep(backoff * (attempt + 1))
                continue
            break
        except Exception as e:  # noqa: BLE001 — 네트워크 예외는 모두 우아하게 처리
            last = type(e).__name__
            time.sleep(backoff * (attempt + 1))
    log(f"  [fetch-fail] {last}: {url[:110]}")
    return None


# ── RSS 수집 ───────────────────────────────────────────────────────────────────
def gnews_url(query: str, hl: str = "ko", gl: str = "KR", ceid: str = "KR:ko") -> str:
    qs = urllib.parse.urlencode({"q": query, "hl": hl, "gl": gl, "ceid": ceid})
    return "https://news.google.com/rss/search?" + qs


def build_feeds():
    """카테고리별 수집 소스. filter=True 인 피드는 일반 피드라서 키워드 필터를 거친다."""
    return {
        "coin": [
            {
                "name": "Google News 코인",
                "url": gnews_url("비트코인 OR 이더리움 OR 알트코인 OR 가상화폐 OR 코인시세"),
                "gnews": True,
                "filter": False,
            },
            {"name": "블록미디어", "url": "https://www.blockmedia.co.kr/feed", "filter": False},
            {"name": "Cointelegraph", "url": "https://cointelegraph.com/rss", "filter": False},
            {"name": "The Block", "url": "https://www.theblock.co/rss.xml", "filter": False},
            {"name": "Decrypt", "url": "https://decrypt.co/feed", "filter": False},
            {"name": "Bitcoin Magazine", "url": "https://bitcoinmagazine.com/.rss/full/", "filter": False},
            {"name": "CryptoSlate", "url": "https://cryptoslate.com/feed/", "filter": False},
            {"name": "CoinDesk", "url": "https://www.coindesk.com/arc/outboundfeeds/rss/", "filter": False},
        ],
        "kr": [
            {
                "name": "Google News 국내증시",
                "url": gnews_url("코스피 OR 코스닥 OR 국내증시 OR 환율 OR 외국인 순매수"),
                "gnews": True,
                "filter": True,
                "strong": KR_STRONG,
                "title_only": True,
            },
            {"name": "연합뉴스 경제", "url": "https://www.yna.co.kr/rss/economy.xml", "filter": True, "strong": KR_STRONG, "title_only": True},
            {"name": "매일경제", "url": "https://www.mk.co.kr/rss/30000001/", "filter": True, "strong": KR_STRONG, "title_only": True},
            {"name": "머니투데이", "url": "https://rss.mt.co.kr/mt_news.xml", "filter": True, "strong": KR_STRONG, "title_only": True},
        ],
        "us": [
            {
                "name": "Google News 미국증시",
                "url": gnews_url("나스닥 OR S&P500 OR 미국증시 OR 뉴욕증시 OR 엔비디아 주가 OR 테슬라 주가"),
                "gnews": True,
                "filter": True,
                "strong": US_STRONG,
                "title_only": True,
            },
            {
                "name": "CNBC Markets",
                "url": "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839069",
                "filter": False,
            },
            {
                "name": "CNBC Top News",
                "url": "https://www.cnbc.com/id/100003114/device/rss/rss.html",
                "filter": True,
                "strong": US_STRONG,
            },
            {
                "name": "MarketWatch",
                "url": "https://feeds.marketwatch.com/marketwatch/topstories/",
                "filter": True,
                "strong": US_STRONG,
            },
            {
                "name": "Investing.com",
                "url": "https://www.investing.com/rss/news_25.rss",
                "filter": True,
                "strong": US_STRONG,
            },
            {
                "name": "BBC Business",
                "url": "https://feeds.bbci.co.uk/news/business/rss.xml",
                "filter": True,
                "strong": US_STRONG,
            },
            {
                "name": "The Guardian Business",
                "url": "https://www.theguardian.com/uk/business/rss",
                "filter": True,
                "strong": US_STRONG,
            },
        ],
    }


def parse_date(value: str):
    if not value:
        return None
    s = str(value).strip()
    try:
        dt = parsedate_to_datetime(s)
        if dt is None:
            return None
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        pass
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        return None


def find_text(elem, tags):
    for tag in tags:
        node = elem.find(tag)
        if node is not None and node.text and node.text.strip():
            return node.text.strip()
    return ""


def parse_feed(raw: bytes, feed_name: str, is_gnews: bool, fetched_at: datetime):
    """RSS 2.0 / RSS 1.0(RDF) / Atom 을 모두 처리해 dict 리스트로 반환"""
    try:
        root = ET.fromstring(raw)
    except Exception:
        return []

    out = []

    def add_item(title, link, desc, date_raw, source):
        title = strip_tags(title)
        if not title:
            return
        if source:
            source = strip_tags(source)
        src = source or feed_name
        # 제목 끝의 " - 출처" 제거 (Google News 등)
        if source and title.lower().endswith(" - " + source.lower()):
            title = title[: -(len(source) + 3)].strip()
        elif is_gnews:
            m = re.search(r"\s[-–—|]\s([^\s]{2,20})$", title)
            if m:
                title = title[: m.start()].strip()
        dt = parse_date(date_raw) or fetched_at
        summary = "" if is_gnews else truncate(REPORTER_PREFIX_RE.sub("", strip_tags(desc)), 180)
        # Google News description 은 제목+출처 반복이라 요약으로 쓰지 않는다
        if summary and source and summary.startswith(title[:18]) and len(summary) < len(title) + len(source) + 40:
            summary = ""
        out.append(
            {
                "title": title,
                "link": (link or "").strip(),
                "summary": summary,
                "source": src,
                "dt": dt,
                "gnews": is_gnews,
            }
        )

    # RSS 2.0 / RSS 1.0
    items = root.findall(".//item")
    for it in items:
        title = find_text(it, ["title"])
        link = find_text(it, ["link"])
        desc = find_text(it, ["description", "{http://purl.org/rss/1.0/modules/content/}encoded"])
        date_raw = find_text(it, ["pubDate", "{http://purl.org/dc/elements/1.1/}date", "date"])
        src_el = it.find("source")
        source = (src_el.text or "").strip() if src_el is not None else ""
        add_item(title, link, desc, date_raw, source)

    # Atom
    if not out:
        ns = "{http://www.w3.org/2005/Atom}"
        for e in root.findall(".//" + ns + "entry"):
            title = find_text(e, [ns + "title", "title"])
            link = ""
            for l in e.findall(ns + "link"):
                href = l.get("href")
                if href and l.get("rel") in (None, "alternate"):
                    link = href
                    break
            if not link:
                link = find_text(e, [ns + "link", "link"])
            desc = find_text(e, [ns + "summary", ns + "content", "summary", "content"])
            date_raw = find_text(e, [ns + "published", ns + "updated", "published", "updated"])
            author = e.find(ns + "author")
            source = ""
            if author is not None:
                source = find_text(author, [ns + "name", "name"])
            add_item(title, link, desc, date_raw, source)

    return out


# ── 정규화 · 중복 제거 · 점수 ──────────────────────────────────────────────────
def norm_title(title: str) -> str:
    t = (title or "").lower()
    t = re.sub(r"^\s*(\[[^\]]{1,14}\]|\([^)]{1,14}\)|<[^>]{1,14}>)\s*", "", t)
    t = re.sub(r"\[(속보|단독|종합|영상|포토|인포그래픽|그래픽|1보|2보)\]", " ", t)
    t = re.sub(r"[^0-9a-z가-힣]+", "", t)
    return t


TOKEN_RE = re.compile(r"[가-힣]{2,}|[a-z]{2,}|\d{1,6}")


def token_set(title: str):
    return set(TOKEN_RE.findall((title or "").lower()))


def similar_tokens(a, b) -> bool:
    if not a or not b:
        return False
    inter = len(a & b)
    if inter < 2:
        return False
    union = len(a | b)
    if union == 0:
        return False
    return (inter / union) >= 0.72 or (inter / min(len(a), len(b))) >= 0.86


def is_spam(text: str) -> bool:
    low = (text or "").lower()
    return any(w in low for w in SPAM_WORDS)


def kw_pattern(word: str):
    """키워드 매치용 정규식. '주식'은 '주식회사'를 잡지 않도록 예외 처리."""
    w = word.lower()
    if w == "주식":
        return re.compile(r"주식(?!회사)")
    if w == "상장":
        return re.compile(r"상장(?!회사)")
    if w == "stock":
        return re.compile(r"\bstocks?\b")
    if w == "fed":
        return re.compile(r"\bfed\b")
    if w == "cpi":
        return re.compile(r"\bcpi\b")
    if w == "pce":
        return re.compile(r"\bpce\b")
    if w == "ipo":
        return re.compile(r"\bipo\b")
    if w == "nasdaq":
        return re.compile(r"\bnasdaq\b")
    if w == "dow":
        return re.compile(r"\bdow\b")
    if w == "tariff":
        return re.compile(r"\btariffs?\b")
    if w == "etf":
        return re.compile(r"\betf\b")
    return re.compile(re.escape(w))


_KW_PAT_CACHE = {}


def words_to_patterns(words):
    key = id(words)
    pats = _KW_PAT_CACHE.get(key)
    if pats is None:
        pats = [kw_pattern(w) for w in words]
        _KW_PAT_CACHE[key] = pats
    return pats


def has_any(text: str, words) -> bool:
    low = (text or "").lower()
    return any(p.search(low) for p in words_to_patterns(words))


def count_hits(text: str, words) -> int:
    low = (text or "").lower()
    return sum(1 for p in words_to_patterns(words) if p.search(low))


def score_item(item, cat: str, now: datetime) -> float:
    text = item.get("title", "") + " " + item.get("summary", "")
    hits = count_hits(text, RELEVANCE[cat])
    s = min(hits * 2.0, 10.0)
    age_h = max((now - item["dt"]).total_seconds() / 3600.0, 0.0)
    if age_h <= 1:
        s += 5.0
    elif age_h <= 3:
        s += 3.5
    elif age_h <= 6:
        s += 2.0
    elif age_h <= 12:
        s += 1.0
    if item.get("source") in PRIORITY_SOURCES:
        s += 1.5
    return round(s, 2)


# ── 시세 요약 (실패 시 우아한 생략) ────────────────────────────────────────────
def fetch_crypto_quotes():
    coins = [
        ("BTC", "bitcoin", "비트코인"),
        ("ETH", "ethereum", "이더리움"),
        ("SOL", "solana", "솔라나"),
        ("XRP", "ripple", "리플"),
    ]
    out = []
    # 1차: CoinGecko (해외 어디서나 안정적)
    raw = http_get_bytes(
        "https://api.coingecko.com/api/v3/simple/price"
        "?ids=bitcoin,ethereum,solana,ripple&vs_currencies=usd,krw&include_24hr_change=true",
        timeout=12,
        retries=1,
    )
    if raw:
        try:
            data = json.loads(raw.decode("utf-8", "replace"))
            for sym, cid, name in coins:
                d = data.get(cid) or {}
                if d.get("usd") is not None:
                    out.append(
                        {
                            "symbol": sym,
                            "name": name,
                            "usd": round(float(d["usd"]), 2),
                            "krw": int(round(float(d["krw"]))) if d.get("krw") is not None else None,
                            "change_24h": round(float(d.get("usd_24h_change") or 0.0), 2),
                        }
                    )
        except Exception:
            out = []
    if out:
        return out
    # 2차: Upbit (KRW)
    raw = http_get_bytes("https://api.upbit.com/v1/ticker?markets=KRW-BTC,KRW-ETH,KRW-SOL,KRW-XRP", timeout=12, retries=1)
    if raw:
        try:
            data = json.loads(raw.decode("utf-8", "replace"))
            by_market = {d.get("market"): d for d in data}
            for sym, _cid, name in coins:
                d = by_market.get("KRW-" + sym)
                if not d:
                    continue
                out.append(
                    {
                        "symbol": sym,
                        "name": name,
                        "usd": None,
                        "krw": int(round(float(d["trade_price"]))),
                        "change_24h": round(float(d.get("signed_change_rate") or 0.0) * 100, 2),
                    }
                )
        except Exception:
            out = []
    return out


def fetch_yahoo_chart(symbol: str):
    url = "https://query1.finance.yahoo.com/v8/finance/chart/" + urllib.parse.quote(symbol, safe="") + "?range=1d&interval=1d"
    raw = http_get_bytes(url, timeout=12, retries=1)
    if not raw:
        return None
    try:
        data = json.loads(raw.decode("utf-8", "replace"))
        meta = data["chart"]["result"][0]["meta"]
        price = meta.get("regularMarketPrice")
        if price is None:
            return None
        prev = meta.get("chartPreviousClose") or meta.get("previousClose")
        chg = meta.get("regularMarketChangePercent")
        if chg is None and prev:
            chg = (float(price) - float(prev)) / float(prev) * 100.0
        return {"price": float(price), "change_pct": round(float(chg or 0.0), 2), "ts": meta.get("regularMarketTime")}
    except Exception:
        return None


def fetch_quotes():
    quotes = {"crypto": [], "fx": None, "indices": [], "updated_at": iso_utc(now_utc())}
    try:
        quotes["crypto"] = fetch_crypto_quotes()
    except Exception:
        quotes["crypto"] = []

    # USD/KRW — 1차 Yahoo, 2차 open.er-api
    fx = fetch_yahoo_chart("KRW=X")
    if fx:
        quotes["fx"] = {"usd_krw": round(fx["price"], 2), "change_pct": fx["change_pct"]}
    else:
        raw = http_get_bytes("https://open.er-api.com/v6/latest/USD", timeout=12, retries=1)
        if raw:
            try:
                data = json.loads(raw.decode("utf-8", "replace"))
                krw = (data.get("rates") or {}).get("KRW")
                if krw:
                    quotes["fx"] = {"usd_krw": round(float(krw), 2), "change_pct": None}
            except Exception:
                pass

    for sym, name, code in [
        ("^KS11", "코스피", "KOSPI"),
        ("^KQ11", "코스닥", "KOSDAQ"),
        ("^GSPC", "S&P 500", "SPX"),
        ("^IXIC", "나스닥", "NASDAQ"),
    ]:
        q = fetch_yahoo_chart(sym)
        if q:
            quotes["indices"].append(
                {"symbol": code, "name": name, "value": round(q["price"], 2), "change_pct": q["change_pct"]}
            )
        time.sleep(0.15)
    return quotes


# ── 텔레그램 ──────────────────────────────────────────────────────────────────
def tg_api_call(token: str, method: str, payload: dict, max_429_retries: int = 2):
    """텔레그램 Bot API 호출. (ok, result, error) 반환. 토큰은 절대 출력하지 않는다."""
    url = f"https://api.telegram.org/bot{token}/{method}"
    body = json.dumps(payload).encode("utf-8")
    headers = {"Content-Type": "application/json", "User-Agent": "OruNewsBot/1.0"}
    for attempt in range(max_429_retries + 1):
        try:
            req = urllib.request.Request(url, data=body, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8", "replace"))
                return bool(data.get("ok")), data.get("result"), None
        except urllib.error.HTTPError as e:
            code = e.code
            desc = ""
            retry_after = 0
            try:
                err = json.loads(e.read().decode("utf-8", "replace"))
                desc = str(err.get("description") or "")[:200]
                retry_after = int(((err.get("parameters") or {}).get("retry_after")) or 0)
            except Exception:
                pass
            if code == 429:
                wait = min(max(retry_after, 3), 60)
                log(f"  [telegram 429] retry_after={wait}s (attempt {attempt + 1})")
                if attempt < max_429_retries:
                    time.sleep(wait)
                    continue
                return False, None, f"429 {desc}".strip()
            if 500 <= code < 600 and attempt < max_429_retries:
                time.sleep(2 + attempt * 2)
                continue
            return False, None, f"{code} {desc}".strip()
        except Exception as e:  # noqa: BLE001
            if attempt < max_429_retries:
                time.sleep(2 + attempt * 2)
                continue
            return False, None, f"{type(e).__name__}"
    return False, None, "failed"


def build_message(item: dict) -> str:
    meta = CAT_META[item["cat"]]
    lines = [f"<b>{esc(meta['tg_header'])}</b>", ""]
    title = truncate(item.get("title", ""), 140)
    summary = truncate(item.get("summary", ""), 170)
    if summary:
        lines.append(f"<b>{esc(title)}</b>")
        lines.append(f"📌 <b>핵심 한눈에:</b> {esc(summary)}")
    else:
        lines.append(f"📌 <b>{esc(title)}</b>")
    lines.append("")
    bits = []
    if item.get("source"):
        bits.append(f"🏷 {esc(item['source'])}")
    if item.get("published_kst"):
        bits.append(f"🕒 {item['published_kst']} KST")
    if bits:
        lines.append(" · ".join(bits))
    link = item.get("link") or ""
    if link.startswith("http"):
        lines.append(f'🔗 <a href="{esc_attr(link)}">기사 원문 보기 →</a>')
    lines.append("")
    lines.append("━━━━━━━━━━━━━━━")
    for emoji, label, url in FOOTER_LINKS:
        lines.append(f"{emoji} {label}: {url}")
    return "\n".join(lines)


def build_welcome_message() -> str:
    return "\n".join(
        [
            "📢 <b>오루의 뉴스속보방 이용 안내 &amp; 무료 링크 모음</b>",
            "",
            "안녕하세요! 코인·국내주식·미국주식 핵심 시황을 가장 빠르게 전해드리는 <b>오루의 뉴스속보</b>입니다. 🚀",
            "",
            "🔥 <b>[무료입장] 24시간 코인·미국주식 실시간 속보 &amp; AI 자동매매 세팅 공유방</b>",
            "놓치면 손해 보는 핵심 시황을 가장 먼저 받아보세요.",
            "",
            "⏰ <b>자동 속보 시간표</b>",
            "• 24시간 연중무휴 · <b>30분마다 자동 발송</b>",
            "• 🪙 <b>코인 속보</b> — 비트코인·이더리움·알트코인 주요 뉴스",
            "• 📊 <b>국내증시</b> — 코스피·코스닥·환율·수급",
            "• 🗽 <b>미국증시</b> — 나스닥·S&amp;P500·엔비디아·테슬라",
            "• 카테고리별 최대 2건, 꼭 봐야 할 핵심만 선별해 정리해 드립니다.",
            "",
            "🔗 <b>무료로 바로 쓰는 오루 파이프라인</b>",
            f"📈 실시간 코인 차트: {CHART_URL}",
            f"📰 전체 뉴스 허브: {NEWS_URL}",
            f"📺 유튜브 (생활꿀팁 리뷰노트): {YOUTUBE_URL}",
            f"🛠️ 무료 도구·아케이드: {TOOLS_URL}",
            f"📝 블로그 (생활꿀팁 노트): {BLOG_URL}",
            "",
            "💬 지인에게 이 채널을 공유하면 매일 30분마다 시황을 함께 받아볼 수 있어요!",
            f"👉 {TG_CHANNEL_LINK}",
            "",
            "⚠️ 본 채널의 모든 내용은 정보 제공 목적이며 투자 자문·매매 권유가 아닙니다. 투자 판단과 책임은 본인에게 있습니다.",
        ]
    )


# ── 상태(seen) 관리 ───────────────────────────────────────────────────────────
def default_state():
    return {"version": 1, "updated_at": None, "welcome_sent_at": None, "items": {}, "sent_log": {}}


def load_state():
    st = load_json(SEEN_PATH, None)
    if not isinstance(st, dict):
        st = default_state()
    for k, v in default_state().items():
        st.setdefault(k, v)
    if not isinstance(st.get("items"), dict):
        st["items"] = {}
    if not isinstance(st.get("sent_log"), dict):
        st["sent_log"] = {}
    return st


def prune_state(st, now):
    cutoff = now - timedelta(days=SEEN_RETENTION_DAYS)
    kept = {}
    for k, v in st["items"].items():
        ts = v.get("ts") if isinstance(v, dict) else None
        try:
            if ts and datetime.fromisoformat(ts.replace("Z", "+00:00")) < cutoff:
                continue
        except Exception:
            pass
        kept[k] = v
    if len(kept) > SEEN_MAX_ITEMS:
        ordered = sorted(kept.items(), key=lambda kv: (kv[1].get("ts") if isinstance(kv[1], dict) else "") or "")
        kept = dict(ordered[-SEEN_MAX_ITEMS:])
    st["items"] = kept
    # sent_log 는 최근 14일만 유지
    cutoff_day = (now.astimezone(KST) - timedelta(days=SEEN_RETENTION_DAYS)).strftime("%Y-%m-%d")
    st["sent_log"] = {d: c for d, c in st["sent_log"].items() if d >= cutoff_day}
    return st


# ── 메인 수집 파이프라인 ───────────────────────────────────────────────────────
def collect(now: datetime):
    feeds = build_feeds()
    per_cat = {}
    gnews_used = 0
    for cat in CAT_ORDER:
        raw_items = []
        for feed in feeds[cat]:
            if feed.get("gnews"):
                if gnews_used > 0:
                    time.sleep(GNEWS_GAP_SEC)
                gnews_used += 1
            raw = http_get_bytes(feed["url"], timeout=HTTP_TIMEOUT, retries=2)
            if not raw:
                continue
            parsed = parse_feed(raw, feed["name"], bool(feed.get("gnews")), now)
            filtered = 0
            for it in parsed:
                text = it["title"] + " " + it["summary"]
                if is_spam(text) or JUNK_TITLE_RE.search(it["title"]):
                    continue
                if feed.get("filter"):
                    target = it["title"] if feed.get("title_only") else text
                    if not has_any(target, feed.get("strong") or RELEVANCE[cat]):
                        continue
                if not it["link"].startswith("http"):
                    continue
                it["cat"] = cat
                it["feed"] = feed["name"]
                raw_items.append(it)
                filtered += 1
            log(f"  [{cat}] {feed['name']}: {filtered}/{len(parsed)} items")
        per_cat[cat] = raw_items
    return per_cat


def dedupe_and_rank(per_cat, now: datetime):
    ranked = {}
    for cat in CAT_ORDER:
        seen_ids = set()
        seen_tokens = []
        cleaned = []
        for it in per_cat.get(cat, []):
            title = truncate(it["title"], 140)
            nt = norm_title(title)
            if len(nt) < 6:
                continue
            item_id = hashlib.sha1(nt.encode("utf-8")).hexdigest()[:12]
            if item_id in seen_ids:
                continue
            toks = token_set(title)
            if any(similar_tokens(toks, prev) for prev in seen_tokens):
                continue
            seen_ids.add(item_id)
            seen_tokens.append(toks)
            dt = it["dt"]
            age_h = (now - dt).total_seconds() / 3600.0
            if age_h > LATEST_MAX_AGE_HOURS or age_h < -6:
                continue  # 72시간 초과 또는 미래 시각(시계 오류) 제외
            item = {
                "id": item_id,
                "cat": cat,
                "title": title,
                "link": it["link"],
                "source": it.get("source") or it.get("feed") or CAT_META[cat]["label"],
                "summary": truncate(it.get("summary", ""), 180),
                "published": iso_utc(dt),
                "published_kst": kst_str(dt),
                "ts": dt.timestamp(),
            }
            item["score"] = score_item({**it, "dt": dt}, cat, now)
            cleaned.append(item)
        cleaned.sort(key=lambda x: (-x["ts"], -x["score"]))
        ranked[cat] = cleaned
    return ranked


def build_latest(ranked, quotes, now, sent_ids):
    categories = {}
    flat = []
    for cat in CAT_ORDER:
        items = []
        for it in ranked[cat][:LATEST_PER_CAT]:
            items.append(
                {
                    "id": it["id"],
                    "cat": cat,
                    "title": it["title"],
                    "link": it["link"],
                    "source": it["source"],
                    "summary": it["summary"],
                    "published": it["published"],
                    "published_kst": it["published_kst"],
                    "score": it["score"],
                    "sent": it["id"] in sent_ids,
                }
            )
        categories[cat] = {
            "label": CAT_META[cat]["label"],
            "short": CAT_META[cat]["short"],
            "emoji": CAT_META[cat]["emoji"],
            "count": len(items),
            "items": items,
        }
        flat.extend(items)
    flat.sort(key=lambda x: x["published"], reverse=True)
    return {
        "generated_at": iso_utc(now),
        "generated_at_kst": kst_str(now),
        "quotes": quotes,
        "categories": categories,
        "items": flat,
        "footer_links": [{"emoji": e, "label": l, "url": u} for e, l, u in FOOTER_LINKS],
        "channel": {"handle": DEFAULT_CHANNEL, "url": TG_CHANNEL_LINK, "title": "오루의 뉴스속보"},
    }


def select_for_sending(ranked, state, now, max_per_cat, max_total):
    first_run = not any(
        isinstance(v, dict) and v.get("sent") for v in (state.get("items") or {}).values()
    )
    max_age = FIRST_RUN_MAX_AGE_HOURS if first_run else SEND_MAX_AGE_HOURS
    today_kst = now.astimezone(KST).strftime("%Y-%m-%d")
    day_count = int(state.get("sent_log", {}).get(today_kst, 0) or 0)
    daily_remaining = max(0, MAX_PER_DAY - day_count)

    pools = {}
    for cat in CAT_ORDER:
        pool = []
        for it in ranked[cat]:
            if it["id"] in state["items"]:
                continue
            age_h = (now - datetime.fromtimestamp(it["ts"], tz=timezone.utc)).total_seconds() / 3600.0
            if age_h > max_age:
                continue
            if it["score"] < SEND_MIN_SCORE:
                continue
            pool.append(it)
        pool.sort(key=lambda x: (-x["score"], -x["ts"]))
        pools[cat] = pool

    limit_total = min(max_total, daily_remaining)
    picks = []
    picked_ids = set()
    counts = {c: 0 for c in CAT_ORDER}
    idx = {c: 0 for c in CAT_ORDER}
    while len(picks) < limit_total:
        progressed = False
        for cat in CAT_ORDER:
            if len(picks) >= limit_total:
                break
            if counts[cat] >= max_per_cat:
                continue
            pool = pools[cat]
            while idx[cat] < len(pool) and pool[idx[cat]]["id"] in picked_ids:
                idx[cat] += 1
            if idx[cat] < len(pool):
                candidate = pool[idx[cat]]
                idx[cat] += 1
                picks.append(candidate)
                picked_ids.add(candidate["id"])
                counts[cat] += 1
                progressed = True
        if not progressed:
            break

    # 선별되지 않은 새 후보는 seen 처리(폭주 방지) — 발송 대상은 발송 성공 후 seen 처리
    overflow = []
    for cat in CAT_ORDER:
        for it in pools[cat]:
            if it["id"] not in picked_ids:
                overflow.append(it)
    return picks, overflow, first_run, daily_remaining


def run_welcome(token: str, channel: str, force: bool):
    state = load_state()
    if not token:
        log("[welcome] TELEGRAM_NEWS_BOT_TOKEN 이 설정되지 않아 발송을 건너뜁니다.")
        return 2
    if state.get("welcome_sent_at") and not force:
        log(f"[welcome] 이미 발송됨: {state.get('welcome_sent_at')} — 건너뜁니다.")
        return 0
    text = build_welcome_message()
    ok, result, err = tg_api_call(
        token,
        "sendMessage",
        {
            "chat_id": channel,
            "text": text,
            "parse_mode": "HTML",
            "disable_web_page_preview": True,
        },
    )
    if not ok:
        log(f"[welcome] 발송 실패: {err}")
        return 1
    state["welcome_sent_at"] = iso_utc(now_utc())
    state["updated_at"] = state["welcome_sent_at"]
    save_json(SEEN_PATH, state)
    msg_id = (result or {}).get("message_id") if isinstance(result, dict) else None
    log(f"[welcome] 발송 완료 — message_id={msg_id} chat={channel}")
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description="오루 뉴스속보 봇")
    parser.add_argument("--dry-run", action="store_true", help="수집·선별·메시지 미리보기만 (파일 쓰기/발송 없음)")
    parser.add_argument("--no-send", action="store_true", help="latest.json 만 갱신 (발송/seen 갱신 없음)")
    parser.add_argument("--welcome", action="store_true", help="채널 상단 고정용 이용 안내 메시지 1회 발송")
    parser.add_argument("--force-welcome", action="store_true", help="이미 발송했어도 welcome 다시 발송")
    parser.add_argument("--max-send", type=int, default=MAX_TOTAL, help="이번 실행 최대 발송 수")
    parser.add_argument("--max-per-cat", type=int, default=MAX_PER_CAT, help="카테고리별 최대 발송 수")
    parser.add_argument("--skip-quotes", action="store_true", help="시세 요약 생략")
    args = parser.parse_args(argv)

    token = (os.environ.get("TELEGRAM_NEWS_BOT_TOKEN") or "").strip()
    channel = (os.environ.get("TELEGRAM_NEWS_CHANNEL") or DEFAULT_CHANNEL).strip()

    if args.welcome:
        rc = run_welcome(token, channel, args.force_welcome)
        return rc

    now = now_utc()
    log(f"=== 오루 뉴스속보 봇 시작 · {kst_str(now)} KST ===")

    state = load_state()
    state = prune_state(state, now)

    log("[1/4] RSS 수집 중…")
    per_cat = collect(now)

    log("[2/4] 중복 제거 · 선별 중…")
    ranked = dedupe_and_rank(per_cat, now)
    for cat in CAT_ORDER:
        log(f"  - {CAT_META[cat]['label']}: {len(ranked[cat])}건")

    log("[3/4] 시세 요약 수집 중…")
    quotes = {"crypto": [], "fx": None, "indices": [], "updated_at": iso_utc(now)} if args.skip_quotes else fetch_quotes()
    log(
        f"  - 코인 {len(quotes.get('crypto', []))}개 · 환율 "
        f"{'OK' if quotes.get('fx') else '생략'} · 지수 {len(quotes.get('indices', []))}개"
    )

    picks, overflow, first_run, daily_remaining = select_for_sending(
        ranked, state, now, max(1, args.max_per_cat), max(1, args.max_send)
    )
    log(f"[4/4] 발송 후보 {len(picks)}건 (첫 실행={first_run}, 오늘 남은 발송한도={daily_remaining})")

    # 미리보기 / 메시지 생성
    previews = [(it, build_message(it)) for it in picks]

    if args.dry_run:
        for it, msg in previews:
            log(f"\n----- PREVIEW [{CAT_META[it['cat']]['label']}] score={it['score']} -----")
            log(msg)
        log("\n[DRY-RUN 완료] 파일 쓰기·텔레그램 발송 없음")
        return 0

    sent_ids = set()
    sent_count = 0
    run_errors = []

    if args.no_send:
        log("[no-send] 발송 및 seen 갱신을 건너뜁니다.")
    elif not token:
        log("[notice] TELEGRAM_NEWS_BOT_TOKEN 미설정 — 텔레그램 발송은 건너뛰고 latest.json 만 갱신합니다.")
    else:
        for i, (it, msg) in enumerate(previews):
            ok, result, err = tg_api_call(
                token,
                "sendMessage",
                {
                    "chat_id": channel,
                    "text": msg,
                    "parse_mode": "HTML",
                    "disable_web_page_preview": True,
                },
            )
            if ok:
                msg_id = (result or {}).get("message_id") if isinstance(result, dict) else None
                sent_ids.add(it["id"])
                sent_count += 1
                state["items"][it["id"]] = {"ts": iso_utc(now), "cat": it["cat"], "sent": True}
                today_kst = now.astimezone(KST).strftime("%Y-%m-%d")
                state["sent_log"][today_kst] = int(state["sent_log"].get(today_kst, 0) or 0) + 1
                log(f"  [sent {sent_count}] [{CAT_META[it['cat']]['label']}] {it['title'][:60]} (message_id={msg_id})")
                if i < len(previews) - 1:
                    time.sleep(1.2)
            else:
                run_errors.append(f"{it['id']}: {err}")
                log(f"  [send-fail] {it['title'][:50]} — {err}")
                # 일시적 오류(429/5xx/네트워크)면 이번 실행의 나머지 발송 중단 → 다음 실행에서 재시도
                if err and (err.startswith("429") or err.startswith("5") or err.startswith("URLError") or err.startswith("Timeout")):
                    break
                # 영구 오류(400 등)는 같은 메시지를 무한 재시도하지 않도록 seen 처리
                state["items"][it["id"]] = {"ts": iso_utc(now), "cat": it["cat"], "sent": False}

        # 이번 실행에서 선별되지 못한 새 후보는 seen(미발송) 처리 → 다음에 오래된 뉴스가 몰려 나오지 않게
        for it in overflow:
            state["items"][it["id"]] = {"ts": iso_utc(now), "cat": it["cat"], "sent": False}

    latest = build_latest(ranked, quotes, now, sent_ids | {i for i, v in state["items"].items() if isinstance(v, dict) and v.get("sent")})
    latest["dispatch"] = {
        "sent_this_run": sent_count,
        "candidates": len(picks),
        "first_run": first_run,
        "errors": run_errors,
    }

    if args.no_send:
        save_json(LATEST_PATH, latest)
        log(f"[저장] {LATEST_PATH.relative_to(ROOT)} (no-send: seen 파일 미변경)")
        return 0

    if token:
        state["updated_at"] = iso_utc(now)
        save_json(SEEN_PATH, state)
    save_json(LATEST_PATH, latest)
    log(f"[저장] {LATEST_PATH.relative_to(ROOT)} · 발송 {sent_count}건")
    if token:
        log(f"[저장] {SEEN_PATH.relative_to(ROOT)}")
    return 0 if not run_errors else (1 if sent_count == 0 else 0)


if __name__ == "__main__":
    sys.exit(main())

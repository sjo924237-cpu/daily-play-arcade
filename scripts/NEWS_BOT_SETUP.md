# 오루 뉴스속보 봇 · GitHub Actions 활성화 안내

이 디렉터리의 `news_bot.py`가 코인·국내주식·미국주식 RSS를 모아
`news/data/latest.json`을 갱신하고 텔레그램 채널 `@oru_live_news_2612`로 속보를 보냅니다.

## 1. GitHub Actions 워크플로 파일 등록 (수동 1회)

Pickle GitHub 연결에는 `.github/workflows/` 파일을 푸시할 `workflows` 권한이 없어
워크플로 파일만 GitHub 웹에서 한 번 등록해야 합니다.

- 파일 내용(raw): https://raw.githubusercontent.com/sjo924237-cpu/daily-play-arcade/main/scripts/news-bot.workflow.yml
- 새 파일 만들기(파일명 자동 입력): https://github.com/sjo924237-cpu/daily-play-arcade/new/main?filename=.github/workflows/news-bot.yml
- 위 raw 내용을 그대로 붙여넣고 **Commit changes** → `main`에 커밋하면 끝.

## 2. Actions Secret 등록 (수동 1회)

- 주소: https://github.com/sjo924237-cpu/daily-play-arcade/settings/secrets/actions
- **New repository secret**
  - Name: `TELEGRAM_NEWS_BOT_TOKEN`
  - Secret: 텔레그램 `@BotFather` → `/mybots` → `@oru_2026_news_bot` → **API Token** 값
    (금고의 `TELEGRAM_NEWS_BOT_TOKEN`과 같은 값)

## 3. 동작 확인

- 수동 실행: `gh workflow run news-bot.yml -R sjo924237-cpu/daily-play-arcade`
- 실행 기록: `gh run list -R sjo924237-cpu/daily-play-arcade --workflow news-bot.yml`
- 스케줄: `cron: '*/30 * * * *'` (30분마다) — 실행 후 `news/data/latest.json`, `data/news_seen.json`을 `main`에 자동 커밋·푸시
- 이용 안내 메시지 재발송(이미 1회 발송됨): `gh workflow run news-bot.yml -R sjo924237-cpu/daily-play-arcade -f welcome=true`

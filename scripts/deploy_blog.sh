#!/usr/bin/env bash
# 사용법: bash scripts/deploy_blog.sh https://xn--9h1bq9kg0b45cb8drua.kr https://blog.xn--9h1bq9kg0b45cb8drua.kr   (NO_PUSH=1 이면 빌드·점검만)
# 서브도메인 블로그(blog.만능설비박사.kr) 빌드 → deploy-blog 브랜치. 글은 content/webblog/*.md (date 가 오늘 이하인 것만 나간다).
# 키워드 페이지·허브·Q&A 는 WEBBLOG=1 빌드에서 1쪽씩만 만들고 webblog_out.py 가 지운다. OPEN_WAVE 는 본 사이트의 오늘 묶음(글 속 키워드 페이지 링크가 열린 것만 걸리게).
# 서버 갱신: cd /var/www/mn_prj_blog && git fetch -q --depth 1 origin deploy-blog && git reset -q --hard origin/deploy-blog
set -euo pipefail
MAIN=${1:?본 도메인 주소}; BLOG=${2:?블로그 주소}
cd "$(dirname "$0")/.."
WAVE=${OPEN_WAVE:-$(python -I scripts/drip/drip_status.py data/drip.json 2>/dev/null | sed -n 's/.*WAVE=\([0-9]*\).*/\1/p')}
WEBBLOG=1 python -I scripts/make_og.py > /dev/null
rm -rf ./out
WEBBLOG=1 OPEN_WAVE=$WAVE SITE_URL=$BLOG npx next build
rm -rf out/blog/_none
python -I scripts/webblog_out.py out "$MAIN" "$BLOG"
python -I scripts/rss_posts.py out
grep -q "$BLOG/blog/" out/sitemap.xml || { echo "sitemap에 블로그 주소가 없음"; exit 1; }
[ "${NO_PUSH:-}" = 1 ] && { echo "NO_PUSH=1 — 올리지 않음"; exit 0; }
REMOTE=$(git remote get-url origin)
cd out
git init -q -b deploy-blog && git add -A
git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "deploy-blog: $(date +%F)"
git push -q -f "$REMOTE" deploy-blog
rm -rf ./.git
echo "deploy-blog 브랜치 갱신 완료: 글 $(ls blog | wc -l)편, 묶음 $WAVE"

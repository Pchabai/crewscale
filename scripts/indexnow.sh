#!/usr/bin/env bash
# Tells Bing and other IndexNow search engines which pages changed. Run after each deploy.
set -e
cd "$(dirname "$0")/.."
KEY=$(node -e "import('./data/content.mjs').then(m=>console.log(m.site.indexNowKey))")
HOST=crewscale.ai
URLS=$(grep -o '<loc>[^<]*' dist/sitemap.xml | sed 's/<loc>//' | awk '{printf "%s\"%s\"", (NR>1?",":""), $0}')
curl -s -o /dev/null -w "IndexNow: HTTP %{http_code}\n" -X POST "https://api.indexnow.org/indexnow" \
  -H "Content-Type: application/json; charset=utf-8" \
  -d "{\"host\":\"$HOST\",\"key\":\"$KEY\",\"keyLocation\":\"https://$HOST/$KEY.txt\",\"urlList\":[$URLS]}"

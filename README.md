# Chimahon Kakuyomu Extension 

A Kakuyomu (`kakuyomu.jp`) novel source extension and live advanced search studio built for [Chimahon](https://github.com/Chimahon/chimahon) (`SimpleLNReaderSource` / `NovelPluginRuntime`).

## Chimahon Repository URLs

Add one of the following repository URLs inside **Chimahon → Browse → Novel Extensions → Extension Repositories**:

- **Live Hosted Repository URL:**
  ```
  https://ais-pre-m2nlvovpxkeztwkauzxxd7-1034847663605.asia-southeast1.run.app/chimahon/plugins.min.json
  ```
- **GitHub Raw Repository URL:**
  ```
  https://raw.githubusercontent.com/Kayden1412/Dokusha/main/plugins.min.json
  ```


## Inline Search Operators

Inside Chimahon's search bar, you can combine keywords with inline advanced search operators:

- `genre:fantasy` — Filter by Kakuyomu genre (`fantasy`, `action`, `sf`, `love_story`, `romance`, `drama`, `horror`, `mystery`, `nonfiction`, `history`, `criticism`, `others`, `maho`, `fan_fiction`)
- `status:completed` — Filter by `completed` or `running`
- `order:popular` — Sort by `weekly_ranking`, `popular`, `last_episode_published_at`, or `published_at`
- `min:100000 max:500000` — Bound total character count
- `stars:1000` — Minimum review star points
- `updated:7days` — Filter by last episode update (`1days`, `7days`, `1months`, `3months`, `1years`)
- `-keyword` — Exclude keywords

## Local Development

```bash
npm install
npm run dev
```

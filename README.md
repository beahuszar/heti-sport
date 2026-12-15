# Heti sport a tévében

A hét magyar tévés sportközvetítései sportág szerint: kézilabda és vízilabda (válogatott, magyar klubok), foci (BL, EL, KL, vb, Eb), tenisz, atlétika, kerékpár, műkorcsolya, úszás, torna (verseny és szerek).

- Adat: a [port.hu](https://port.hu/tv) műsorújság JSON API-ja, csak magyar csatornák. Az ismétlések, magazinok és dokumentumfilmek kiszűrve.
- `scripts/fetch-week.mjs` írja a `site/data/week.json` fájlt. A mai naptól az adott hét vasárnapjáig kér le, vasárnap pedig a következő hetet is. A kézi- és vízilabda-tornák csapat nélküli meccsei (pl. „1. elődöntő”) „csapatok még nem ismertek” címkével látszanak, amíg ki nem derül, van-e bennük magyar csapat.
- Frissítés: a GitHub Actions workflow naponta 03:00 UTC-kor (budapesti idő szerint 04:00, nyáron 05:00) lefut, és kiteszi az oldalt GitHub Pages-re. Kézzel is indítható (Actions → Run workflow).

Helyi futtatás:

```bash
node scripts/fetch-week.mjs
python3 -m http.server 8765 -d site
```

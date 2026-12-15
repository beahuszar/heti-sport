# Heti sport a tévében

A hét magyar tévés sportközvetítései sportág szerint: kézilabda és vízilabda (válogatott, magyar klubok), foci (BL, EL, KL, vb, Eb), tenisz, atlétika, kerékpár, műkorcsolya, szertorna.

- Adat: a [port.hu](https://port.hu/tv) műsorújság JSON API-ja, csak magyar csatornák. Az ismétlések és magazinműsorok kiszűrve.
- `scripts/fetch-week.mjs` írja a `site/data/week.json` fájlt. Vasárnap a következő hetet kéri le, más napon a mai naptól vasárnapig.
- Frissítés: a GitHub Actions workflow minden vasárnap 18:00 UTC-kor lefut, és kiteszi az oldalt GitHub Pages-re. Kézzel is indítható (Actions → Run workflow).

Helyi futtatás:

```bash
node scripts/fetch-week.mjs
python3 -m http.server 8765 -d site
```

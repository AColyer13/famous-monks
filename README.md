# Famous Monks

A zero-dependency static reader for famous monastic lives. The site is generated from the wiki in `research/wiki/`: monk entries, traditions and orders, syntheses, and source notes. Dates, traditions, and historical claims stay as those pages print them, including places where later legend is distinguished from attested history.

Live site: [https://acolyer13.github.io/famous-monks/](https://acolyer13.github.io/famous-monks/)

## Local build

```bash
node scripts/build.js
```

That command parses the wiki markdown, writes an allowlisted `_site/` directory, and fails if entries are empty, required monk fields are missing, or internal wiki links are broken.

Open `_site/index.html` through any static file server. Hash routes such as `#/monk/benedict-of-nursia` work on GitHub Pages without extra rewrite rules.

GitHub Pages for this repository should publish from the `gh-pages` branch, which the Pages workflow updates after a successful build on `main`. Pull requests run the same build without deploying.

## What the reader includes

- Chronological timeline with century, era, and tradition or order filters
- Instant client-side search across names, orders, places, eras, and contributions
- Profile pages with key facts, biographies, notable writings or practices, and sourced historical claims
- Deep links of the form `https://acolyer13.github.io/famous-monks/#/monk/anthony-the-great`

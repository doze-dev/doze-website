# doze-website

The site of doze-dev.com: static Astro, built with bun. Nothing here goes online without the owner's yes.

- `bun run dev` serves it. `bun run data` reads the facts again from the repositories beside this one, and `bun run recipes` copies the recipes from doze-examples (`src/recipes`, never edited here). `bun run build && bun run links` builds it and checks every internal link.
- One design: `src/styles/site.css`. A page is sections, each on one flat colour (`on-amber`, `on-violet`, …). Amber is doze, violet the containers, yellow the broker, blue the AWS APIs, green what it weighs.
- Facts come from the repositories: `scripts/sources.ts` writes `src/data/generated`. `src/data/doze-help.txt` is the output of `doze --help`.
- Pictures are captures of the real app and consoles: `scripts/media.ts FOLDER` turns them into `public/media`.
- A figure shown on a page is also on `/how-we-measure/`, with what was running and the date.
- `site.released` in `src/site.ts` switches the install command on. It stays false until a release can be installed.

Words: plain and short. Explain "stack" or don't say it. Never put another product down. No figure that is only true of one laptop, except on `/how-we-measure/`. No meat in any picture.

# doze-website

The source of [doze-dev.com](https://doze-dev.com): the pages about doze, doze-containers, doze-broker and doze-cloud, and the documentation.

```sh
bun install
bun run dev        # http://localhost:4321
bun run build      # into dist/
bun run links      # every internal link in dist/ lands on a page
```

- `src/pages` holds the pages, `src/docs` the documentation in Markdown (`src/docs/menu.ts` is its menu).
- `src/data/generated` holds facts read from the product repositories: AWS coverage, Kafka coverage and benchmarks, Docker coverage. `bun run data` reads them again from checkouts beside this one; commit what it writes.
- `src/recipes` and `public/media/recipes` are copies of what doze-examples has in `recipes/`, for the recipes that passed their last try. `bun run recipes` copies them from the checkout beside this one; commit what it writes. Change a recipe there, never here. `bun run recipes --check` says whether the copy is behind doze-examples' `main`.
- `brand/` makes the marks in `public/brand`.
- `AGENTS.md` has the rules for words, pictures and figures.

A pull request is built and its links are checked. The site is a Cloudflare Pages project, `doze-website`: static files only, sent there with `bun run deploy`.

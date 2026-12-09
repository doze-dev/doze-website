# Brand

The doze family's icons: a sleeping bat on a tile in each product's colour.

| File                                  | Perch                       | Bat       | Tile      |
| ------------------------------------- | --------------------------- | --------- | --------- |
| `../public/brand/doze.svg`            | a branch, with z's          | `#3A2448` | `#F0A24B` |
| `../public/brand/doze-kafka.svg`      | the branch grown ring nodes | `#16150F` | `#FFD60A` |
| `../public/brand/doze-aws.svg`        | a cloud marked AWS          | `#1F2A44` | `#5BB8E8` |
| `../public/brand/doze-cloud.svg`      | a cloud, no letters         | `#1F2A44` | `#5BB8E8` |
| `../public/brand/doze-broker.svg`     | the branch grown ring nodes | `#16150F` | `#FFD60A` |
| `../public/brand/doze-containers.svg` | a shipping container        | `#12241C` | `#3DD68C` |

`bat-source.svg` is the traced bat they're built from. `bun make.ts`
regenerates the icons (and `doze-bat.svg`, the plain doze mark); `bun gallery.ts`
writes `gallery.html`, which shows them large and at 64, 32 and 16 px on light
and dark.

The "AWS" letters are Poppins Bold (OFL) converted to outlines, so no font is
needed to render them.

doze-containers' green (2026-12-09) is the one hue the family did not use:
amber, sky and yellow are taken, and a rust or orange sat beside doze's amber at
16 px. It is a product colour, never a status colour: on the doze-containers
pages, "works" and "not built" are said in words, not in green.

# Brand

The doze family's icons: a sleeping bat on a tile in each product's colour.

| File                                  | Perch                       | Bat       | Tile      |
| ------------------------------------- | --------------------------- | --------- | --------- |
| `../public/brand/doze.svg`            | a branch, with z's          | `#3A2448` | `#F0A24B` |
| `../public/brand/doze-kafka.svg`      | the branch grown ring nodes | `#16150F` | `#FFD60A` |
| `../public/brand/doze-aws.svg`        | a cloud marked AWS          | `#1F2A44` | `#5BB8E8` |
| `../public/brand/doze-cloud.svg`      | a cloud, no letters         | `#1F2A44` | `#5BB8E8` |
| `../public/brand/doze-broker.svg`     | the branch grown ring nodes | `#16150F` | `#FFD60A` |
| `../public/brand/doze-containers.svg` | a shipping container, 3/4   | `#21113A` | `#A97CF5` |

`bat-source.svg` is the traced bat they're built from. `bun make.ts`
regenerates the icons (and `doze-bat.svg`, the plain doze mark); `bun gallery.ts`
writes `gallery.html`, which shows them large and at 64, 32 and 16 px on light
and dark.

The "AWS" letters are Poppins Bold (OFL) converted to outlines, so no font is
needed to render them.

doze-containers' violet (2026-12-09, the owner's pick after a round of six shapes and six
colours) is a bright blue-violet tile with a near-black violet bat (contrast 5.7:1). It stays apart from doze's
amber, broker's yellow and cloud's sky at 16 px, and from the site's plum night (6.3:1). The container is drawn in
three-quarter view (corrugated side, door end, roof) because it reads as a container where a flat side view read as
a box or a barcode. Rejected neighbours: #A87BF0 (no visible gain over the round-2 #9A6BE0 step at 16 px) and
#B084FF (pastel lavender, flat beside cloud's sky).

// doze's tools measured beside others, on one Mac. A figure stands here once, for the home page and /alternatives/.
export interface Pair { what: string; ours: number; theirs: number; oursSaid: string; theirsSaid: string; /** Further tools, in the order of their names. */ more?: { n: number; said: string }[] }

/** 9 December 2026, engine 0.1.2 and Colima 0.10.3. Of two runs, each pair is Colima's best and our worst. doze-containers, docs/compare/colima.md. */
export const colima: Pair[] = [
  { what: "Memory with the engine up, before any container", ours: 114, theirs: 997, oursSaid: "114 MB", theirsSaid: "997 MB" },
  { what: "Memory with Postgres, Redis and nginx awake", ours: 289, theirs: 1177, oursSaid: "289 MB", theirsSaid: "1,177 MB" },
  { what: "The same three, unused for ten minutes", ours: 145, theirs: 1185, oursSaid: "145 MB, asleep", theirsSaid: "1,185 MB" },
  { what: "From a stopped engine to a container’s first line", ours: 0.35, theirs: 10.2, oursSaid: "0.35 s", theirsSaid: "10.2 s" },
  { what: "First answer from nginx after a quiet spell", ours: 28, theirs: 1.2, oursSaid: "28 ms, waking up", theirsSaid: "1.2 ms" },
  { what: "Disk, with the same three images", ours: 619, theirs: 1798, oursSaid: "619 MB", theirsSaid: "1,798 MB, Ubuntu included" },
];
/** doze-broker 0.2.5 and Apache Kafka 4.4.0 with its quickstart settings: docs/kafka/benchmarks.md. */
export const kafka: Pair[] = [
  { what: "Memory while idle", ours: 4.3, theirs: 89.8, oursSaid: "4.3 MB", theirsSaid: "89.8 MB" },
  { what: "From start to ready", ours: 46, theirs: 1440, oursSaid: "46 ms", theirsSaid: "1,440 ms" },
  { what: "The download", ours: 2.6, theirs: 135, oursSaid: "2.6 MB", theirsSaid: "135 MB" },
  { what: "A write, slowest 1 in 100", ours: 85, theirs: 530, oursSaid: "85 µs", theirsSaid: "530 µs" },
  { what: "Reading 1 KB records, time per million", ours: 0.52, theirs: 0.97, oursSaid: "0.52 s", theirsSaid: "0.97 s" },
  { what: "Creating 3,000 partitions", ours: 232, theirs: 80, oursSaid: "232 ms", theirsSaid: "80 ms" },
];
/** 27 December 2026: doze-cloud, Floci 2.7.0 and AWS Emulator 1.0.1401, each alone in a Linux container, the middle of five rounds. The work: about 16,000 small calls and 20 files of 5 MB on S3, SQS and DynamoDB. */
export const aws: Pair[] = [
  { what: "Memory while idle", ours: 13, theirs: 199, oursSaid: "13 MB", theirsSaid: "199 MB", more: [{ n: 505, said: "505 MB" }] },
  { what: "Memory after the same work", ours: 21, theirs: 487, oursSaid: "21 MB", theirsSaid: "487 MB", more: [{ n: 860, said: "860 MB" }] },
];

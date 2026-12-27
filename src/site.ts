// The words and links every page shares.
export const site = {
  url: "https://doze-dev.com",
  title: "doze: build locally, live lightly",
  description:
    "A fast, light home for local development. doze runs your code with a Docker-compatible container engine, a Kafka broker and the AWS APIs, and lets whatever you aren’t using sleep. Free, open source and written in Rust.",
  github: "https://github.com/doze-dev",
  install: "brew install --cask doze-dev/tap/doze",
  /** Where the first release has the Mac app. */
  app: "https://github.com/doze-dev/doze/releases/latest",
  /** Whether a release is there to download. Until it is, no page offers a command that would fail. */
  released: false,
};

export const nav = [
  { label: "The platform", href: "/platform/" },
  { label: "Containers", href: "/containers/" },
  { label: "Kafka", href: "/broker/" },
  { label: "AWS", href: "/cloud/" },
  { label: "Recipes", href: "/recipes/" },
  { label: "Registry", href: "/registry/" },
  { label: "Docs", href: "/docs/" },
];

export const footer = [
  { label: "One Tuesday, twice", href: "/tuesday/" },
  { label: "Alternatives", href: "/alternatives/" },
  { label: "How we measure", href: "/how-we-measure/" },
  { label: "AWS coverage", href: "/cloud/aws/" },
  { label: "Kafka coverage", href: "/broker/compatibility/" },
  { label: "Docker coverage", href: "/containers/compatibility/" },
  { label: "Security", href: "/security/" },
  { label: "Changelog", href: "/changelog/" },
  { label: "Brand", href: "/brand/" },
  { label: "GitHub", href: site.github },
];

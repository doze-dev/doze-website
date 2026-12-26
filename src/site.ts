// The words and links every page shares.
export const site = {
  url: "https://doze-dev.com",
  title: "doze: run your whole project on your laptop",
  description:
    "A Docker-compatible container engine, a Kafka broker and the AWS APIs in one light app. It runs them with your own code, and lets whatever you aren’t using sleep.",
  github: "https://github.com/doze-dev",
  install: "brew install --cask doze-dev/tap/doze",
  /** Whether a release is there to download. Until it is, no page offers a command that would fail. */
  released: false,
};

export const nav = [
  { label: "The platform", href: "/platform/" },
  { label: "Containers", href: "/containers/" },
  { label: "Kafka", href: "/broker/" },
  { label: "AWS", href: "/cloud/" },
  { label: "Registry", href: "/registry/" },
  { label: "Docs", href: "/docs/" },
];

export const footer = [
  { label: "How we measure", href: "/how-we-measure/" },
  { label: "AWS coverage", href: "/cloud/aws/" },
  { label: "Kafka coverage", href: "/broker/compatibility/" },
  { label: "Docker coverage", href: "/containers/compatibility/" },
  { label: "Security", href: "/security/" },
  { label: "Changelog", href: "/changelog/" },
  { label: "Brand", href: "/brand/" },
  { label: "GitHub", href: site.github },
];

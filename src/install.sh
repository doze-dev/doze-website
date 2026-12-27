#!/bin/sh
# Installs one of doze's command line tools for you alone, without a password:
#   curl -fsSL https://doze-dev.com/install.sh | sh -s -- dzc
#   curl -fsSL https://doze-dev.com/install.sh | sh -s -- doze-broker
#   curl -fsSL https://doze-dev.com/install.sh | sh -s -- doze-cloud
# It downloads the release from GitHub, checks it against the checksum written below, unpacks it to
# ~/.local/lib and links the command in ~/.local/bin. Run it again to update. It starts nothing.
set -eu

say() { printf '%s\n' "$*"; }
fail() { printf 'install.sh: %s\n' "$*" >&2; exit 1; }

# Everything is in a function that the last line calls, so a download cut short runs nothing.
main() {
  case "${1:-}" in
    dzc | doze-containers) tool=doze-containers command=dzc inside=bin/dzc ;;
    doze-broker) tool=doze-broker command=doze-broker inside=doze-broker ;;
    doze-cloud) tool=doze-cloud command=doze-cloud inside=doze-cloud ;;
    *) fail "say what to install: dzc, doze-broker or doze-cloud" ;;
  esac
  [ "$(id -u)" != 0 ] || fail "run it as yourself, without sudo: it installs into your own home folder"
  [ -n "${HOME:-}" ] || fail "HOME is not set"

  case "$(uname -s)" in
    Darwin) system=darwin ;;
    Linux) system=linux ;;
    *) fail "there is no $command for $(uname -s) here yet" ;;
  esac
  case "$(uname -m)" in
    arm64 | aarch64) chip=arm64 ;;
    x86_64 | amd64) chip=x86_64 ;;
    *) fail "there is no $command for a $(uname -m) processor" ;;
  esac
  # A shell running under Rosetta says x86_64 on a Mac with Apple silicon.
  if [ "$system" = darwin ] && [ "$(sysctl -n hw.optional.arm64 2>/dev/null)" = 1 ]; then chip=arm64; fi

  case "$tool-$system-$chip" in
@RELEASES@
    *) fail "there is no $command for this computer ($system, $chip) yet" ;;
  esac

  lib="$HOME/.local/lib/$tool" bin="$HOME/.local/bin"
  # Only what this script installed is replaced.
  if [ -e "$lib" ] && [ ! -f "$lib/.installed-by-doze-dev.com" ]; then
    fail "$lib is there already and is not from this script; move it away first"
  fi
  if [ -e "$bin/$command" ] || [ -L "$bin/$command" ]; then
    [ "$(readlink "$bin/$command" 2>/dev/null)" = "$lib/$inside" ] ||
      fail "$bin/$command is there already and is not from this script; move it away first"
  fi

  mkdir -p "$HOME/.local/lib" "$bin"
  new=$(mktemp -d "$HOME/.local/lib/.$tool.XXXXXX")
  trap 'rm -rf "$new"' EXIT
  trap 'exit 1' HUP INT TERM

  say "Downloading $command $version"
  curl -fL --proto '=https' --retry 2 --progress-bar -o "$new/download" "$url" || fail "the download failed"
  if command -v sha256sum >/dev/null; then got=$(sha256sum "$new/download"); else got=$(shasum -a 256 "$new/download"); fi
  [ "${got%% *}" = "$sha256" ] || fail "the download is not the file that was released (its checksum differs); nothing was installed"
  mkdir "$new/files"
  tar -xzf "$new/download" -C "$new/files" --strip-components 1
  "$new/files/$inside" --version >/dev/null || fail "$command does not run on this computer; nothing was installed"
  # On Linux the engine is set up from the archive itself, so it stays.
  if [ "$command-$system" = dzc-linux ]; then mv "$new/download" "$new/files/${url##*/}"; fi
  : > "$new/files/.installed-by-doze-dev.com"

  if [ -e "$lib" ]; then mv "$lib" "$new/old"; fi
  mv "$new/files" "$lib"
  ln -sf "$lib/$inside" "$bin/$command"
  say "Installed $command $version in $lib"

  start="$command"
  case ":$PATH:" in
    *":$bin:"*) ;;
    *)
      say "$bin is not on your PATH. Add this line to your shell's settings (~/.zshrc or ~/.bashrc):"
      say "  export PATH=\"\$HOME/.local/bin:\$PATH\""
      start="$bin/$command" ;;
  esac
  if [ "$command-$system" = dzc-linux ]; then
    say "Next, to set up the engine (it asks for your password once):"
    say "  $start install --from $lib/${url##*/}"
  elif [ "$command" = doze-cloud ]; then
    say "Next: $start aws"
  else
    say "Next: $start"
  fi
}

main "$@"

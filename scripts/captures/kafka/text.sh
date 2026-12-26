#!/bin/bash
# The standalone broker in a terminal, as text: start it, write three orders with kcat, read them back.
#   text.sh <unpacked doze-broker folder, a throwaway copy> <out file>       127.0.0.1:9092 must be free; kcat, tmux
set -uo pipefail
export KCAT_CONFIG; KCAT_CONFIG=$(mktemp); echo 'enable.metrics.push=false' >"$KCAT_CONFIG" # no telemetry notices
SHELL_LINE="KCAT_CONFIG=$KCAT_CONFIG BASH_SILENCE_DEPRECATION_WARNING=1 PS1='\$ ' bash --norc --noprofile"
t() { tmux -L dzbroker -f /dev/null "$@"; }
trap 't kill-server 2>/dev/null' EXIT
line() { t send-keys -t "$1" -l "$2"; t send-keys -t "$1" Enter; sleep "${3:-1}"; }
plain() { t capture-pane -p -t "$1" | sed -e 's/[[:space:]]*$//' | awk '{a[NR]=$0; if ($0 != "" && $0 != "$") n=NR} END {for (i=1; i<=n; i++) print a[i]}'; }
(cd "$1" && t new-session -d -s broker -x 110 -y 30 "$SHELL_LINE" && t new-session -d -s client -x 110 -y 30 "$SHELL_LINE"); sleep 0.5
line broker './doze-broker' 2
line client "kcat -b 127.0.0.1:9092 -t orders.placed -q -P -K '|' <<'END'" 0.2
line client 'ord-48210|{"customer":"asha","total":8.95,"items":["sourdough","vine tomatoes","basil"]}' 0.2
line client 'ord-48211|{"customer":"mateo","total":12.60,"items":["olive oil","chickpeas","lemons"]}' 0.2
line client 'ord-48212|{"customer":"mei","total":5.35,"items":["oat milk","dark chocolate"]}' 0.2
line client 'END' 1.5
line client "kcat -b 127.0.0.1:9092 -t orders.placed -C -e -q -f 'offset %o  %k  %s\\n'" 2
line client "kcat -b 127.0.0.1:9092 -X auto.offset.reset=earliest -e -q -f '%k is packed\\n' -G warehouse orders.placed" 5
line client "kcat -b 127.0.0.1:9092 -q -L" 2
line broker '' 0.2
t send-keys -t broker C-c; sleep 1.5
{ echo "# one terminal (Ctrl-C at the end)"; plain broker; echo; echo "# another"; plain client; } >"$2"

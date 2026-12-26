#!/bin/bash
# The terminal's real screens as text, 110 columns by 30 lines: `dzc top` with its colours (*.ansi), sessions plain (*.txt).
#   text.sh <folder of the market project> <out folder>
# Only against a throwaway engine: DOCKER_HOST, DOZE_HOME, DOZE_CONTAINERS_RUN and DOZE_CONTAINERS_DATA name it, `dzc`
# is on the PATH, and the images market-web and market-api are built (docker compose build). Start the engine from a
# release's folder:
#   doze-containerd --data $T/data --run $T/run --assets <release>/libexec/doze-containers --log $T/engine.log \
#     --no-names --idle-exit-secs never
# --no-names: an engine without doze has nothing that resolves .doze names, so addresses are localhost and a port.
set -uo pipefail
PROJECT=$(cd "$1" && pwd); mkdir -p "$2"; OUT=$(cd "$2" && pwd); HERE=$(cd "$(dirname "$0")" && pwd)
[[ "$DOCKER_HOST" == "unix://$DOZE_CONTAINERS_RUN/"* && "$(docker version --format '{{.Server.Version}}')" == *-doze* ]] || { echo "not a throwaway doze engine"; exit 1; }
CONF=$(mktemp); printf 'set -g status off\nset -g default-terminal "tmux-256color"\nset -ga terminal-overrides ",*:Tc"\nset -g escape-time 0\n' >"$CONF"
t() { tmux -L dzcaps -f "$CONF" "$@"; }
trap 't kill-server 2>/dev/null' EXIT
open() { t kill-server 2>/dev/null; sleep 0.3; (cd "$PROJECT" && COLORTERM=truecolor PS1='$ ' BASH_SILENCE_DEPRECATION_WARNING=1 t new-session -d -s v -x 110 -y "${1:-30}" 'PS1="$ " bash --norc --noprofile'); sleep 0.5; }
key() { t send-keys -t v "$@"; }
line() { t send-keys -t v -l "$1"; key Enter; sleep "${2:-1}"; }
screen() { t capture-pane -e -p -t v; }
plain() { t capture-pane -p -t v | sed -e 's/[[:space:]]*$//' | awk '{a[NR]=$0; if ($0 != "" && $0 != "$") n=NR} END {for (i=1; i<=n; i++) print a[i]}'; }

(cd "$PROJECT" && docker compose down -v >/dev/null 2>&1)
docker rm -f web adminer handbook ledger-cache ledger-db >/dev/null 2>&1

open
line 'dzc run -d -p 8088:80 --name web nginx:alpine' 3
line 'dzc' 1.5
line 'curl -s localhost:8088 | grep title' 1
line 'dzc sleep web' 2
line 'dzc' 1.5
line "curl -so /dev/null -w 'HTTP %{http_code} in %{time_total} s\\n' localhost:8088" 1.5
plain >"$OUT/run.txt"
docker rm -f web >/dev/null

open 44
line 'docker compose up -d' 12
line "docker compose ps --format 'table {{.Service}}\\t{{.Image}}\\t{{.Status}}'" 2
line 'dzc' 2
plain >"$OUT/compose.txt"

own() { # adminer, handbook, ledger-cache, ledger-db: a sleep time in seconds for each
  docker rm -f adminer handbook ledger-cache ledger-db >/dev/null 2>&1
  docker run -d --name ledger-db -p 5533:5432 -e POSTGRES_PASSWORD=ledger -e POSTGRES_USER=ledger --label dev.doze.sleep="$4" postgres:17-alpine
  sleep 4 # its first start sets the database up
  docker run -d --name ledger-cache -p 6480:6379 --label dev.doze.sleep="$3" valkey/valkey:9-alpine
  docker run -d --name handbook -p 8190:80 --label dev.doze.sleep="$2" caddy:alpine
  docker run -d --name adminer -p 8089:8080 --label dev.doze.sleep="$1" adminer
}
own 15 300 15 15 >/dev/null
for i in 1 2; do # some history of wakes
  sleep 35
  curl -so /dev/null localhost:8089; nc -z localhost 5533
  [ $i = 1 ] && { nc -z localhost 6480; dzc sleep handbook >/dev/null; sleep 1; curl -so /dev/null localhost:8190; }
done
bash "$HERE/traffic.sh" http://localhost:8088 & TRAFFIC=$!
sleep 40
open
line 'clear; dzc top' 8; screen >"$OUT/list.ansi"
key '?'; sleep 1; screen >"$OUT/help.ansi"; key Escape; sleep 0.5
t send-keys -t v -l ':'; sleep 0.3; line disk 2; screen >"$OUT/disk.ansi"; key Escape; sleep 0.5
key l; sleep 9; screen >"$OUT/logs.ansi"; key Escape; sleep 0.5
key d; sleep 70; screen >"$OUT/details.ansi"; key Escape; sleep 0.5
key Up; key Enter; sleep 3; screen >"$OUT/project.ansi"
kill $TRAFFIC

# Falling asleep: adminer after 5 s, handbook 10 s, ledger-cache 15 s, ledger-db 20 s, the shop (one network, so it
# sleeps as one) 25 s; each then dozes, frozen and still in memory, as long again.
export WEB_SLEEP=25 API_SLEEP=25 DB_SLEEP=25 CACHE_SLEEP=25 MAIL_SLEEP=25
(cd "$PROJECT" && docker compose up -d --wait >/dev/null 2>&1)
own 5 10 15 20 >/dev/null
docker restart ledger-db >/dev/null; curl -so /dev/null localhost:8088/api/products
open
START=$SECONDS; : >"$OUT/sleep.txt"
line 'clear; dzc top' 2
for at in 2 12 24 34 44 58; do
  while [ $((SECONDS - START)) -lt $at ]; do sleep 0.2; done
  { echo "=== $at s"; plain; echo; } >>"$OUT/sleep.txt"; screen >"$OUT/sleep-$at.ansi"
done
curl -so /dev/null -w "=== $((SECONDS - START)) s: curl localhost:8088 -> HTTP %{http_code} in %{time_total} s\n\n" localhost:8088 >>"$OUT/sleep.txt"
sleep 2.5
{ echo "=== $((SECONDS - START)) s"; plain; } >>"$OUT/sleep.txt"; screen >"$OUT/sleep-woken.ansi"

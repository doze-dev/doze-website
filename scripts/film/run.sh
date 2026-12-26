#!/bin/sh
# run.sh SCRIPT [shot args…]: plays SCRIPT over the live home's market, looking only; the log is SCRIPT.log.
s=$1; shift; DOZE_APP_SCRIPT_LOG="$s.log" "$(dirname "$0")/../../../.target/film/release/doze-app" shot --home "$HOME/.doze" --stack market --mode dark --size 1440x900 --screen map "$@" --script "$s"

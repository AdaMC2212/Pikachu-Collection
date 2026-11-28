#!/bin/sh
# Usage: echo "<signed url>" | sh scripts/fetch-model.sh <slug>   -> work/glb-raw/<slug>.glb
# The signed URL is read from stdin so it never lands in a process listing.
set -e
read -r url
printf 'url = "%s"\n' "$url" | curl --disable --http2 --fail --silent --show-error --output "work/glb-raw/$1.glb" --config -
[ "$(head -c 4 "work/glb-raw/$1.glb")" = "glTF" ] && echo "$1: $(stat -f%z "work/glb-raw/$1.glb") bytes, valid GLB"

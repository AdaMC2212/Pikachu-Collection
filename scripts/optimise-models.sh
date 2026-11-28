#!/bin/sh
# Shrinks every raw model in work/glb-raw into a web-ready one in public/models.
# Raw Tripo HD models are about a million triangles; this keeps roughly 6% of the vertices.
set -e
mkdir -p public/models
for f in work/glb-raw/*.glb; do
  [ -e "$f" ] || { echo "no raw models in work/glb-raw"; exit 0; }
  npx gltf-transform optimize "$f" "public/models/$(basename "$f")" \
    --simplify true --simplify-ratio 0.06 --simplify-error 0.002 \
    --compress meshopt --texture-compress webp --texture-size 1024
done
du -sh public/models

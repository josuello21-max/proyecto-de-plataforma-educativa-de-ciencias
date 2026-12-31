#!/bin/bash
# Genera img/<mundo>.jpg (16:9) para las tarjetas del inicio. Uso: portadas.sh tarea... (ver foto.mjs)
cd "$(dirname "$0")/.."; T=$(mktemp -d); TAM=1600x900 node herramientas/foto.mjs $T "$@"
for f in $T/*.jpg; do n=$(basename $f .jpg); ffmpeg -v error -y -i $f -vf scale=1120:-2 -q:v 4 img/${n%%-*}.jpg; done

#!/usr/bin/env bash
# Sube dist/ a la rama gh-pages, que es la que sirve GitHub Pages. No toca la rama de trabajo ni la carpeta del repo.
#   node tools/build.mjs && bash tools/pages.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f dist/index.html ] || { echo "Falta dist/: corré antes node tools/build.mjs"; exit 1; }
de=$(git rev-parse --short HEAD); tmp=$(mktemp -d); idx=$(mktemp -u)
cp -r dist/. "$tmp/"; rm -rf "$tmp/Magallanes 2100" "$tmp"/*.zip; touch "$tmp/.nojekyll"      # sin Jekyll: los archivos van tal cual
GIT_INDEX_FILE="$idx" git --work-tree="$tmp" add -A
arbol=$(GIT_INDEX_FILE="$idx" git write-tree)
padre=(); if git fetch -q origin gh-pages 2>/dev/null; then padre=(-p FETCH_HEAD); fi           # si ya existe, va encima: no hace falta forzar
commit=$(git commit-tree "$arbol" "${padre[@]}" -m "Magallanes 2100: juego armado para GitHub Pages (desde $de)" ${PIE:+-m "$PIE"})
rm -rf "$tmp" "$idx"
for i in 1 2 3 4; do git push origin "$commit:refs/heads/gh-pages" && { echo "listo $commit"; exit 0; }; sleep $((i * 4)); done
echo "No se pudo subir"; exit 1

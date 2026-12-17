#!/bin/bash
# Kopiuje wskazaną rewizję (domyślnie katalog roboczy) do katalogu testowego z lokalnym Three.js (CDN bywa zablokowany).
# Użycie: tools/localsite.sh <katalog_docelowy> [rewizja_git]
set -e
DEST="$1"; REV="$2"; ROOT="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$DEST/site"; mkdir -p "$DEST/site"
if [ -n "$REV" ]; then git -C "$ROOT" archive "$REV" | tar -x -C "$DEST/site"; else tar -c --exclude=.git --exclude=shots -C "$ROOT" . | tar -x -C "$DEST/site"; fi
[ -e "$DEST/node_modules" ] || ln -s /tmp/t3/node_modules "$DEST/node_modules"
python3 - "$DEST/site/index.html" <<'PY'
import re,sys
p=sys.argv[1]; s=open(p).read()
s=re.sub(r'"three":\s*"[^"]+"','"three":"../node_modules/three/build/three.module.js"',s)
s=re.sub(r'"three/addons/":\s*"[^"]+"','"three/addons/":"../node_modules/three/examples/jsm/"',s)
open(p,'w').write(s)
PY

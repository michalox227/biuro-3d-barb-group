#!/bin/bash
# Mac: kliknij dwukrotnie, aby uruchomić model 3D w przeglądarce.
cd "$(dirname "$0")"
PORT=8000
( sleep 1; open "http://localhost:$PORT" ) &
echo "Model 3D biura: http://localhost:$PORT  (zamknij to okno, aby zatrzymać)"
python3 -m http.server $PORT

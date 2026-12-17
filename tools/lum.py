#!/usr/bin/env python3
"""Średnia luminancja (0–255) i średni kolor zrzutów: python3 tools/lum.py <katalog>"""
import sys, glob, os
from PIL import Image, ImageStat
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    im = Image.open(f).convert('RGB'); st = ImageStat.Stat(im); r, g, b = st.mean
    print(f"{os.path.basename(f)[:-4]:28s} lum={0.2126*r+0.7152*g+0.0722*b:6.1f}  rgb=({r:.0f},{g:.0f},{b:.0f})  R/B={r/max(b,1):.2f}")

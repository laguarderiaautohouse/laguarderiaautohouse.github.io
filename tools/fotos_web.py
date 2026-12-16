#!/usr/bin/env python3
"""Exporta fotos de un auto para autohouse.com.ar en buena calidad (Julián, 16/12/2026).
Uso: python3 tools/fotos_web.py <N° de orden> <foto1> <foto2> ...
- La primera foto es la portada: va a agencia/img/<N>.jpg (lado mayor 1200 px).
- Todas van a agencia/fotos/<N>/01.jpg, 02.jpg... (lado mayor 1600 px).
- JPG calidad 85, progresivo, sin recortar y sin agrandar: si el original es más chico, queda de su tamaño.
- Nunca usar como fuente una foto ya achicada de la web o del tablero: siempre la original más grande que haya.
"""
import sys, os
from PIL import Image, ImageOps
def out(src, dst, lado):
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    im.thumbnail((lado, lado), Image.LANCZOS)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, "JPEG", quality=85, progressive=True, optimize=True, subsampling=0)
    print(dst, im.size, os.path.getsize(dst)//1024, "KB")
n, fs = sys.argv[1], sys.argv[2:]
base = os.path.join(os.path.dirname(__file__), "..", "agencia")
out(fs[0], f"{base}/img/{n}.jpg", 1200)
for i, f in enumerate(fs, 1):
    out(f, f"{base}/fotos/{n}/{i:02d}.jpg", 1600)
if min(Image.open(f).size[0] for f in fs) < 1000:
    print("OJO: hay originales de menos de 1000 px: van a verse borrosas. Pedir las originales.")

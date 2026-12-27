"""FORJA · relieve (mm) y brillo leídos de una textura pintada: los pliegues oscuros se hunden y las crestas claras salen; bolsillos, tapeta y botones van con su forma."""
import numpy as np
from scipy.ndimage import gaussian_filter as G, sobel
from PIL import Image, ImageDraw
def luz(im): a = np.asarray(im.convert('RGB')).astype(np.float32) / 255; return a @ np.array([.3, .59, .11], np.float32), a
def forma(tam, pol, alto, borde): m = Image.new('L', (tam, tam)); ImageDraw.Draw(m).polygon([tuple(p) for p in pol], fill=255); return G(np.asarray(m).astype(np.float32) / 255, borde) * alto
def banda(L, a, b): return G(L, a) - G(L, b)
def normal(H, mm_px, fuerza=1.):   # H en mm; mm_px: cuánto mide un punto de la textura sobre el cuerpo
    dx = sobel(H, 1) / 8 / mm_px * fuerza; dy = sobel(H, 0) / 8 / mm_px * fuerza; n = np.stack([-dx, dy, np.ones_like(H)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); return Image.fromarray(((n * .5 + .5) * 255 + .5).astype(np.uint8))

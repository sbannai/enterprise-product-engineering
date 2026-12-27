#!/usr/bin/env python3
"""Render committed F-014 SVG assets to PNG and PDF. Requires cairosvg."""
from pathlib import Path
import cairosvg
ROOT = Path(__file__).resolve().parent
for svg in ROOT.glob("*.svg"):
    cairosvg.svg2png(url=str(svg), write_to=str(svg.with_suffix(".png")), output_width=2400)
    cairosvg.svg2pdf(url=str(svg), write_to=str(svg.with_suffix(".pdf")))
print("Rendered F-014 SVG assets to PNG and PDF.")

# Image preprocessing — the unglamorous lever that actually moved accuracy

When prompt iteration plateaued, the bigger wins came from **input quality**.
Every model benefits from a cleaner image, so this was a fairer place to spend
effort than a 600-line prompt.

Two details worth calling out before the code:

- **Magic-byte sniffing over file extensions.** Some receipts download as `.bin`
  but are really PDFs (content-type sniff failed at download time). Extensions
  lie; the first few bytes don't.
- **The unsharp-mask tuning.** A *tight* radius keeps halos sub-pixel on printed
  text, while a high percent and low threshold recover faded ink on older
  handwritten receipts — one filter that helps both styles.

```python
def _sniff_kind(path: Path) -> str:
    """Identify file type by magic bytes, falling back to extension."""
    with open(path, "rb") as fh:
        head = fh.read(8)
    if head[:4] == b"%PDF":
        return "pdf"
    if head[:3] == b"\xff\xd8\xff" or head[:8] == b"\x89PNG\r\n\x1a\n":
        return "image"
    # extension only as a last resort
    ...

def _autocrop(img):
    """Crop to the receipt bounding box, discarding blank desk/hand margins.
    Skip if any side has <5% margin (already full-bleed; bbox unreliable).
    Pad 2% so edge characters aren't clipped."""
    w, h = img.size
    mask = img.convert("L").point(lambda p: 255 if p < 240 else 0)
    bbox = mask.getbbox()
    if bbox is None:
        return img
    x0, y0, x1, y1 = bbox
    margins = (x0 / w, (w - x1) / w, y0 / h, (h - y1) / h)
    if any(m < 0.05 for m in margins):
        return img
    pad_x, pad_y = int(w * 0.02), int(h * 0.02)
    return img.crop((max(0, x0 - pad_x), max(0, y0 - pad_y),
                     min(w, x1 + pad_x), min(h, y1 + pad_y)))

def preprocess(path: Path) -> tuple[bytes, str]:
    """Return (jpeg_bytes, sha256_hex). PDFs -> first page. Raises on decode failure."""
    if _sniff_kind(path) == "pdf":
        img = _load_pdf_first_page(path)        # render @ 300 DPI via pypdfium2
    else:
        img = ImageOps.exif_transpose(Image.open(path))

    img = _resize_if_needed(img)                # longest side <= 2048 (configurable)
    img = _autocrop(img)
    img = ImageOps.autocontrast(img, cutoff=2)
    # tight radius keeps halos sub-pixel on print; high percent / low threshold
    # recover faded ink on older handwritten receipts
    img = img.filter(ImageFilter.UnsharpMask(radius=1.0, percent=200, threshold=2))
    data = _encode_under_limit(img)             # progressive JPEG q 92->87->80, <= 4 MB
    return data, hashlib.sha256(data).hexdigest()
```

> **The lesson:** before reaching for a bigger model or a cleverer prompt, fix
> the pixels. PDF rendering via `pypdfium2` (not shelling out to a macOS quicklook
> tool — a deterministic, cross-platform choice), magic-byte detection, autocrop,
> and a tuned sharpen did more for legibility than any single prompt rule.

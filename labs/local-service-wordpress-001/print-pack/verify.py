"""Independently rasterize and decode a generated six-card sheet."""
import argparse

import pymupdf
from PIL import Image
import zxingcpp


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("pdf")
    p.add_argument("--url", required=True, help="Exact intended destination")
    p.add_argument("--demo", action="store_true", help="Require all six demo labels")
    args = p.parse_args()
    with pymupdf.open(args.pdf) as doc:
        if len(doc) != 1 or tuple(doc[0].rect)[2:] != (612, 792):
            p.exit(1, "Expected one US Letter page.\n")
        page = doc[0]
        links = [link.get("uri") for link in page.get_links()]
        if links != [args.url] * 6:
            p.exit(1, "Expected six click targets matching the exact URL.\n")
        labels = page.get_text().count("DEMO / DO NOT DISTRIBUTE")
        if labels != (6 if args.demo else 0):
            p.exit(1, "Unexpected demo labels.\n")
        for dpi in (150, 300):
            pix = page.get_pixmap(dpi=dpi, alpha=False)
            image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
            codes = zxingcpp.read_barcodes(image, formats=zxingcpp.BarcodeFormat.QRCode)
            if [code.text for code in codes] != [args.url] * 6:
                p.exit(1, f"Expected six matching QR codes at {dpi} dpi, found {len(codes)}.\n")
            print(f"PASS {dpi} dpi: all six QR codes match exactly")
    print("PASS one US Letter page, six PDF links, expected demo markings")


if __name__ == "__main__":
    main()

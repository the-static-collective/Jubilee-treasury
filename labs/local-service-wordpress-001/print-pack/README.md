# Six-card print pack

One US Letter PDF with six cut-out cards. Adapted from the [HUMKIN six-up relay](https://github.com/the-static-collective/HUMKIN/blob/4b632cc3cd7f612a846e29c73bbc37cea6685028/relay.html): two columns, three rows, cut guides and a local QR. Unlike HUMKIN's fixed song link, this builder encodes the exact owner-supplied HTTPS address. It doesn't contact that address, use a QR service or URL shortener, add tracking, or publish anything. It runs separately from WordPress and does not modify the theme ZIP.

## Make a proof

From this directory, install the Python dependency with `python3 -m pip install -r requirements.txt`, preferably in a virtual environment. Then run:

```sh
python3 build.py juniper-demo.pdf --demo \
  --name 'Juniper Motor & Tire' \
  --line 'Hours, services & directions' \
  --url 'https://juniper-motor.example/services/'
```

Every demo card is visibly labeled **DEMO / DO NOT DISTRIBUTE** and uses a reserved, nonworking address. For a real card, omit `--demo` and substitute the owner's approved, already-live URL, business name, and short line. Use a plain, short public HTTPS URL without query strings or fragments. The builder refuses to overwrite an existing PDF.

## Check before printing in bulk

1. Open the exact URL unauthenticated on a phone and confirm the intended business page, not a preview, redirect to an unrelated site, or login. Confirm the business name and the line on the card with the owner.
2. Print one page at **Actual size / 100%**, US Letter, single-sided. The card is designed to work in grayscale. Check the cut guides and that the white margin around every code survives cutting.
3. Scan codes with the phones a customer would use, including a card from the bottom of the printed sheet. Confirm the exact destination and the visible fallback address. Only then print or place more cards.

## Verify the digital proof

Install `pymupdf`, `Pillow`, and `zxing-cpp` in the verification environment (separate from the builder). Run:

```sh
python3 verify.py juniper-demo.pdf --demo --url 'https://juniper-motor.example/services/'
```

Verification checks page size, six direct PDF links, the demo labels, and independent decoding of all six rasterized QR codes at 150 and 300 dpi. This does not test a physical printer or phone.

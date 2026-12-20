"""Render a local, single-page, six-up QR code sheet for US Letter."""
import argparse
from io import BytesIO
from pathlib import Path
import re
from urllib.parse import urlsplit

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor, black, white
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen.canvas import Canvas


def destination(value, demo):
    if not value.startswith("https://") or len(value) > 96 or not value.isascii():
        raise ValueError("Use a short HTTPS URL (96 ASCII characters or fewer).")
    if any(ord(c) <= 32 for c in value) or any(c in value for c in "?#[\\]"):
        raise ValueError("Use a direct URL with no whitespace, query, or fragment.")
    parts = urlsplit(value)
    host = parts.hostname or ""
    labels = host.split(".")
    if (parts.netloc.lower() != host or len(labels) < 2
        or not all(re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label) for label in labels)
        or not re.fullmatch(r"[a-z]{2,63}", labels[-1])):
        raise ValueError("Use a domain name without a port or credentials.")
    if labels[-1] in {"local", "localhost", "internal", "invalid", "test", "onion"}:
        raise ValueError("Use the owner's public domain.")
    if (labels[-1] == "example") != demo:
        raise ValueError("Demo sheets require --demo and a reserved .example domain.")
    if not re.fullmatch(r"(?:/[A-Za-z0-9._~/-]*)?", parts.path):
        raise ValueError("Use a short, plain public page path.")
    if any(part in {".", ".."} for part in parts.path.split("/")) or "//" in parts.path:
        raise ValueError("Use a canonical path without dot segments or repeated slashes.")
    return value


def printable(value, label, limit):
    value = value.strip()
    if not 1 <= len(value) <= limit or any(not c.isprintable() for c in value):
        raise ValueError(f"{label} must be 1 to {limit} printable characters.")
    try:
        value.encode("cp1252")
    except UnicodeEncodeError as e:
        raise ValueError(f"{label} has a character unavailable in the print font.") from e
    return value


def fitted(canvas, text, x, y, width, size, font="Helvetica-Bold"):
    size = min(size, size * width / stringWidth(text, font, size))
    canvas.setFont(font, size)
    canvas.drawString(x, y, text)


def segments(text, font, size, width):
    result, line = [], ""
    for ch in text:
        if line and stringWidth(line + ch, font, size) > width:
            result.append(line)
            line = ""
        line += ch
    if line:
        result.append(line)
    return result


def qr_drawing(url, size):
    qr = QrCodeWidget(url, barWidth=size, barHeight=size, barBorder=4, barLevel="M")
    drawing = Drawing(size, size)
    drawing.add(qr)
    return drawing


def sheet(name, line, url, demo):
    buffer = BytesIO()
    pdf = Canvas(buffer, pagesize=letter, invariant=1)
    pdf.setTitle(f"{name} - six printable website cards")
    pdf.setAuthor("Jubilee Local Service Sites")
    pw, ph = letter
    margin, gutter, qr_size = 27, 9, 101
    w, h = (pw - 2 * margin - gutter) / 2, (ph - 2 * margin - 2 * gutter) / 3
    code = qr_drawing(url, qr_size)
    green, ink = HexColor("#205a47"), HexColor("#15231e")
    for index in range(6):
        col, row = index % 2, index // 2
        x = margin + col * (w + gutter)
        top = ph - margin - row * (h + gutter)
        y = top - h
        pdf.setStrokeColor(HexColor("#7b8580"))
        pdf.setLineWidth(.6)
        pdf.setDash(3, 3)
        pdf.rect(x, y, w, h)
        pdf.setDash()
        pdf.setFillColor(green)
        pdf.rect(x + 16, top - 20, 24, 2, stroke=0, fill=1)
        pdf.setFillColor(ink)
        fitted(pdf, name, x + 16, top - 47, w - 32, 23)
        fitted(pdf, line, x + 16, top - 69, w - 32, 12, "Helvetica")
        pdf.setFillColor(white)
        pdf.rect(x + 16, y + 50, qr_size, qr_size, stroke=0, fill=1)
        renderPDF.draw(code, pdf, x + 16, y + 50)
        pdf.linkURL(url, (x + 16, y + 50, x + 16 + qr_size, y + 50 + qr_size), relative=0)
        pdf.setFillColor(black)
        pdf.setFont("Helvetica-Bold", 11)
        pdf.drawString(x + 129, y + 118, "Scan to visit")
        pdf.setFont("Helvetica", 9)
        pdf.drawString(x + 129, y + 101, "Or type the address below.")
        if demo:
            pdf.setFillColor(green)
            pdf.setFont("Helvetica-Bold", 9)
            pdf.drawString(x + 129, y + 78, "DEMO / DO NOT DISTRIBUTE")
        pdf.setFillColor(ink)
        pdf.setFont("Helvetica", 8)
        for offset, text in enumerate(segments(url, "Helvetica", 8, w - 34)):
            pdf.drawString(x + 16, y + 31 - 10 * offset, text)
    pdf.showPage()
    pdf.save()
    return buffer.getvalue()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("output", type=Path)
    p.add_argument("--name", required=True)
    p.add_argument("--line", default="Services, hours & directions")
    p.add_argument("--url", required=True)
    p.add_argument("--demo", action="store_true")
    args = p.parse_args()
    try:
        url = destination(args.url, args.demo)
        name = printable(args.name, "Business name", 64)
        line = printable(args.line, "Short line", 60)
        if args.output.suffix.lower() != ".pdf":
            raise ValueError("Output filename must end in .pdf.")
        data = sheet(name, line, url, args.demo)
        with args.output.open("xb") as out:
            out.write(data)
    except (ValueError, OSError) as e:
        p.exit(1, f"{e}\n")


if __name__ == "__main__":
    main()

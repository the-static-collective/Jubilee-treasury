"""Behavior tests for the separate, offline print pack builder."""
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "print-pack/build.py"

class PrintPack(unittest.TestCase):
    def run_builder(self, file, url, *args):
        return subprocess.run([sys.executable, str(SCRIPT), str(file),
            "--name", "Juniper Motor & Tire", "--line", "Hours, services & directions",
            "--url", url, *args], capture_output=True, text=True)

    def test_writes_repeatable_pdf_without_overwriting_existing_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            first, second = [Path(tmp) / f"{name}.pdf" for name in ("first", "second")]
            url = "https://juniper-motor.example/services/"
            for target in (first, second):
                result = self.run_builder(target, url, "--demo")
                self.assertEqual(result.returncode, 0, result.stderr)
            self.assertTrue(first.read_bytes().startswith(b"%PDF-"))
            self.assertEqual(first.read_bytes(), second.read_bytes())
            before = first.read_bytes()
            self.assertNotEqual(self.run_builder(first, url, "--demo").returncode, 0)
            self.assertEqual(first.read_bytes(), before)

    def test_rejects_ambiguous_or_nonpublic_destinations(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "sheet.pdf"
            for url, args in [
                ("http://junipermotor.com/", []),
                ("https://junipermotor.com/?utm_source=card", []),
                ("https://junipermotor.com/#hours", []),
                ("https://user@junipermotor.com/", []),
                ("https://127.0.0.1/", []),
                ("https://juniper.example/", []),
                ("https://junipermotor.com/", ["--demo"]),
            ]:
                with self.subTest(url=url):
                    self.assertNotEqual(self.run_builder(dest, url, *args).returncode, 0)
                    self.assertFalse(dest.exists())

if __name__ == "__main__":
    unittest.main()

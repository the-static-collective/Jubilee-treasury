import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "package_theme.py"
SLUG = "jubilee-local-service"

class ThemePackage(unittest.TestCase):
    def run_builder(self, source, destination):
        return subprocess.run([sys.executable, str(SCRIPT), str(destination),
                               "--source", str(source)], capture_output=True, text=True)

    def test_zip_is_installable_and_repeatable(self):
        with tempfile.TemporaryDirectory() as tmp:
            one, two = [Path(tmp) / name for name in ("one.zip", "two.zip")]
            for target in (one, two):
                result = self.run_builder(ROOT / SLUG, target)
                self.assertEqual(result.returncode, 0, result.stderr)
            with zipfile.ZipFile(one) as archive:
                names = set(archive.namelist())
                self.assertIn(f"{SLUG}/style.css", names)
                self.assertIn(f"{SLUG}/templates/index.html", names)
                self.assertIn(f"{SLUG}/patterns/one-open-invitation.php", names)
                self.assertEqual(len([n for n in names if "/patterns/" in n]), 4)
                self.assertIsNone(archive.testzip())
            self.assertEqual(hashlib.sha256(one.read_bytes()).digest(),
                             hashlib.sha256(two.read_bytes()).digest())

    def test_package_rejects_unexpected_files_before_writing(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / SLUG
            shutil.copytree(ROOT / SLUG, source)
            (source / "customer-notes.txt").write_text("synthetic sentinel")
            dest = Path(tmp) / "theme.zip"
            result = self.run_builder(source, dest)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("Unexpected theme path", result.stderr)
            self.assertFalse(dest.exists())

if __name__ == "__main__":
    unittest.main()

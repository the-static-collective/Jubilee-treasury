"""Disposable WordPress Playground integration test. No public hosting."""
import argparse
import json
import re
from pathlib import Path
import subprocess
import tempfile
import time
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]

def get(url):
    with urlopen(url, timeout=10) as response:
        return response.read().decode()

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cli", default="wp-playground-cli")
    p.add_argument("--wp", default="6.6")
    p.add_argument("--port", type=int, default=19466)
    p.add_argument("--phone", action="store_true", help="Run mobile Chromium checks too")
    p.add_argument("--chromium", help="Optional path to an installed Chromium browser")
    args = p.parse_args()
    base = f"http://127.0.0.1:{args.port}"
    with tempfile.TemporaryDirectory(prefix="jubilee-wp-smoke-") as tmp:
        t = Path(tmp)
        theme = "jubilee-local-service.zip"
        subprocess.run(["python3", str(ROOT / "package_theme.py"), str(t / theme)], check=True)
        fixture = json.loads((ROOT / "tests/invitation-fixture.json").read_text())
        invitation_url = fixture["url"]
        if not re.fullmatch(r"https://abundent\.org/invites/#i=[A-Za-z0-9_-]+", invitation_url):
            raise ValueError("Expected official, fragment-only invitation fixture")
        seed = (ROOT / "tests/seed-playground.php").read_text().replace(
            "<?php", f"<?php\n$jubilee_invitation_url = '{invitation_url}';", 1)
        blueprint = {"steps": [
            {"step": "installTheme", "themeData": {"resource": "bundled", "path": theme},
             "options": {"activate": True}},
            {"step": "runPHP", "code": seed},
        ]}
        (t / "blueprint.json").write_text(json.dumps(blueprint))
        with (t / "server.log").open("w+") as log:
            proc = subprocess.Popen([args.cli, "server", "--port", str(args.port), "--site-url", base,
                "--wp", args.wp, "--php", "8.3", "--workers", "1", "--blueprint", str(t / "blueprint.json"),
                "--blueprint-may-read-adjacent-files"], stdout=log, stderr=log)
            try:
                for _ in range(150):
                    if proc.poll() is not None:
                        raise RuntimeError("Playground exited before the site was ready")
                    try:
                        result = json.loads(get(base + "/jubilee-smoke-result.json"))
                        break
                    except (OSError, ValueError):
                        time.sleep(0.7)
                else:
                    raise RuntimeError("Playground startup timed out")
                for slug, heading, phone, hours, action in [
                    ("auto-repair", "Straightforward auto care", "2025550101", "8 a.m.", "Call to schedule service (demo)"),
                    ("appliance-repair", "Get the everyday essentials", "2025550102", "9 a.m.", "Call with your appliance model (demo)"),
                    ("septic-service", "Know who to call", "2025550103", "8 a.m.", "Call to check availability (demo)"),
                ]:
                    url = base + ("/" if slug == "auto-repair" else f"/?page_id={result['ids'][slug]}")
                    html = get(url)
                    for needle in ("<main", "Fictional demo", heading, f"tel:+1{phone}", hours, action):
                        if needle not in html:
                            raise AssertionError(f"{slug}: rendered output missing {needle!r}")
                    if html.count("<h1") != 1:
                        raise AssertionError(f"{slug}: expected exactly one H1")
                    print(f"PASS {slug}: rendered demo and contact")
                for slug in ("invitation-draft", "invitation-linked"):
                    html = get(base + f"/?page_id={result['ids'][slug]}")
                    links = re.findall(r'<a\b([^>]*)>Open the invitation</a>', html)
                    if len(links) != 1:
                        raise AssertionError(f"{slug}: expected one rendered Invitation Chain button")
                    href = re.search(r'\bhref="([^"]*)"', links[0])
                    seen = href[1] if href else None
                    expected = None if slug.endswith("draft") else invitation_url
                    if seen != expected or "<iframe" in html or "<form" in html:
                        raise AssertionError(f"{slug}: wrong link or unexpected embedded interaction")
                    print(f"PASS {slug}: exactly the intended link state")
                print(f"PASS WordPress {result['version']}: ZIP activation and owner content edit")
                if args.phone:
                    from phone import check_phone
                    check_phone(base, result["ids"], executable=args.chromium)
            except Exception:
                log.seek(0)
                print(log.read())
                raise
            finally:
                if proc.poll() is None:
                    proc.terminate()
                    try:
                        proc.wait(timeout=5)
                    except subprocess.TimeoutExpired:
                        proc.kill()
                        proc.wait()

if __name__ == "__main__":
    main()

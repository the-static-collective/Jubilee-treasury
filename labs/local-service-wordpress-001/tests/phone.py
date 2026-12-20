"""Browser checks against the disposable WordPress site in smoke.py."""
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def check_phone(base, ids, executable=None):
    origin = urlsplit(base).netloc
    cases = (
        ("auto-repair", "Call to schedule service (demo)", "2025550101", "year, make, and model"),
        ("appliance-repair", "Call with your appliance model (demo)", "2025550102", "model number"),
        ("septic-service", "Call to check availability (demo)", "2025550103", "property ZIP code"),
    )
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=executable)
        try:
            for width, height in ((320, 740), (390, 844)):
                for slug, label, phone, preparation in cases:
                    context = browser.new_context(
                        viewport={"width": width, "height": height},
                        is_mobile=True, has_touch=True, service_workers="block",
                    )
                    try:
                        page = context.new_page()
                        external, errors = [], []

                        def local_only(route):
                            if urlsplit(route.request.url).netloc == origin:
                                route.continue_()
                            else:
                                external.append(route.request.url)
                                route.abort()

                        context.route("**/*", local_only)
                        page.on("pageerror", lambda e: errors.append(str(e)))
                        path = "/" if slug == "auto-repair" else f"/?page_id={ids[slug]}"
                        response = page.goto(base + path, wait_until="load")
                        assert response and response.ok, (slug, width, "page failed to load")
                        expect(page.locator("main h1")).to_have_count(1)
                        assert page.evaluate(
                            "document.documentElement.scrollWidth <= innerWidth + 1"
                        ), (slug, width, "page scrolls horizontally")
                        cta = page.locator("main").get_by_role("link", name=label, exact=True)
                        expect(cta).to_be_visible(timeout=1500)
                        expect(cta).to_have_attribute("href", "tel:+1" + phone)
                        assert preparation in page.locator("main").inner_text(), (slug, "missing caller prep")
                        box = cta.bounding_box()
                        assert box and box["height"] >= 44, (slug, width, "call target under 44 px")
                        assert box["y"] >= 0 and box["y"] + box["height"] <= height, (
                            slug, width, "call action is below the initial viewport", box
                        )
                        assert not external, (slug, width, external)
                        assert not errors, (slug, width, errors)
                        print(f"PASS phone {width}px {slug}: first action, tap target, no overflow or third-party requests")
                    finally:
                        context.close()
        finally:
            browser.close()

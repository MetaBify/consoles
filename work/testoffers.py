"""Test the Get Password offer gate (feed.php list + check2.php lead unlock).

Run from the project root:
    python work/testoffers.py
Uses the real offer feed; check2.php is answered by a local route so the
"offer completed" path can be exercised without actually completing an offer.
"""
import json
import os
import sys
import urllib.parse
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pin import pin_code

PIN = pin_code()  # decrypted from the AES-GCM blob in work/react/components.jsx
ROOT = Path(__file__).resolve().parent.parent
URL = os.environ.get("OFFERS_TEST_URL", (ROOT / "outputs/index.html").as_uri())
ICON = "https://cdn.affise.com/affise-media-service-prod/offers/962/104788/1136540402.200x200.png"
MOCK_OFFERS = [
    {"id": f"offer-{i}", "anchor": f"Mock offer {i} — earn a bonus", "conversion": "Complete the survey" if i % 2 else "Install and open the app",
     "network_icon": "https://example.invalid/missing.png" if i == 10 else ICON,
     "url": f"https://example.com/offer/{i}"}
    for i in range(1, 11)
]
leads = {"value": []}


def handle_feed(route, use_mock):
    if not use_mock:
        route.continue_()
        return
    req = route.request
    q = urllib.parse.parse_qs(urllib.parse.urlparse(req.url).query)
    cb = q.get("callback", [None])[0]
    body = json.dumps(MOCK_OFFERS)
    if cb:
        route.fulfill(status=200, content_type="application/javascript", body=f"{cb}({body})")
    else:
        route.fulfill(status=200, content_type="application/json", body=body, headers={"Access-Control-Allow-Origin": "*"})


def handle_leads(route):
    q = urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query)
    cb = q.get("callback", ["cb"])[0]
    route.fulfill(status=200, content_type="application/javascript",
                  body=f"{cb}({json.dumps(leads['value'])})")


def open_game_pin(p):
    p.goto(URL)
    p.wait_for_timeout(700)
    p.keyboard.press("Enter")          # choose PS5 in console picker
    p.wait_for_timeout(350)
    p.keyboard.press("Enter")          # skip startup
    p.wait_for_function("home && !booting", timeout=8000)
    p.wait_for_timeout(500)
    p.keyboard.press("Enter")          # Play Game -> password dialog
    p.wait_for_selector(".unlock", timeout=5000)


def open_offers(p):
    p.get_by_text("Get Password", exact=True).click()
    p.wait_for_selector(".unlock.offers .offerList", timeout=8000)


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge")
        ctx = browser.new_context(viewport={"width": 1280, "height": 720})
        p = ctx.new_page()
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        # the mocked broken icon (example.invalid) intentionally logs a network error
        p.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" and "ERR_NAME_NOT_RESOLVED" not in m.text else None)

        # ---------- 1. live feed, mocked lead check ----------
        use_mock = {"on": False}
        p.route("**/offers/feed.php*", lambda r: handle_feed(r, use_mock["on"]))
        p.route("**/external/check2.php*", handle_leads)
        open_game_pin(p)
        assert p.locator(".unlock input[type=password]").count() == 1
        assert "Enter password" in p.inner_text(".unlock")
        p.screenshot(path=str(ROOT / "work/offers-pin.png"))

        open_offers(p)
        p.wait_for_selector(".unlock.offers .offer", timeout=15000)
        live = p.locator(".unlock.offers .offer")
        n = live.count()
        print("live offers:", n)
        for i in range(n):
            print("  -", " | ".join(live.nth(i).inner_text().splitlines()))
        assert 1 <= n <= 10, n
        body = p.inner_text(".unlock.offers")
        assert "complete any one of the offers below" in body.replace("\n", " ").lower()
        assert PIN not in body
        assert p.locator(".lockedpass input").get_attribute("type") == "password"
        blur = p.eval_on_selector(".lockedpass input", "e => getComputedStyle(e).filter")
        assert "blur" in blur, blur
        assert p.locator(".lockedpass svg").count() == 1
        # every offer is a link with an anchor + conversion, max 10, first is selected
        first = live.first
        assert first.get_attribute("href").startswith("http")
        assert "sel" in (first.get_attribute("class") or "")
        assert first.locator("b").inner_text().strip() and first.locator("small").inner_text().strip()
        # each offer shows its network_icon image (falls back to a number if it can't load)
        p.wait_for_function("document.querySelectorAll('.unlock.offers .offerIcon img').length > 0 && [...document.querySelectorAll('.unlock.offers .offerIcon img')].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
        imgs = p.locator(".unlock.offers .offerIcon img")
        assert imgs.count() == n, (imgs.count(), n)
        assert imgs.first.get_attribute("src").startswith("https://")
        box_img = p.eval_on_selector(".unlock.offers .offerIcon img", "e => { const r = e.getBoundingClientRect(); return [r.width, r.height] }")
        assert box_img[0] >= 30 and box_img[1] >= 30, box_img
        p.wait_for_timeout(300)
        p.screenshot(path=str(ROOT / "work/offers-desktop.png"))

        # mobile layout screenshot
        p.set_viewport_size({"width": 390, "height": 844})
        p.wait_for_timeout(350)
        p.screenshot(path=str(ROOT / "work/offers-mobile.png"))
        box = p.eval_on_selector(".unlock.offers", "e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom, innerWidth, innerHeight] }")
        assert box[0] >= -1 and box[1] <= box[4] + 1 and box[2] >= -1 and box[3] <= box[5] + 1, box
        p.set_viewport_size({"width": 1280, "height": 720})

        # ---------- 2. mocked 10-offer feed + keyboard open + lead unlock ----------
        # (reload so the gate fetches the mocked feed; offers are cached per dialog)
        p.keyboard.press("Escape")     # back to PIN view, then Esc closes the dialog
        p.wait_for_selector(".pinpad", timeout=3000)
        assert p.locator(".lockedpass").count() == 0
        p.keyboard.press("Escape")
        p.wait_for_function("panel === ''", timeout=3000)
        leads["value"] = []
        use_mock["on"] = True
        open_game_pin(p)
        p.get_by_text("Get Password", exact=True).click()
        p.wait_for_selector(".unlock.offers .offer", timeout=8000)
        p.wait_for_function("document.querySelectorAll('.unlock.offers .offer').length === 10")
        assert p.locator(".unlock.offers .offer").count() == 10
        # 9 good icons render as <img>, the broken one falls back to its number
        p.wait_for_function("document.querySelectorAll('.unlock.offers .offerIcon img').length === 9 && document.querySelectorAll('.unlock.offers .offerIcon i').length === 1", timeout=15000)
        assert p.locator(".unlock.offers .offer").nth(9).locator(".offerIcon i").inner_text() == "10"
        # keyboard: down twice, Enter -> opens selected offer in a new tab
        with ctx.expect_page(timeout=6000) as pop:
            p.keyboard.press("ArrowDown")
            p.wait_for_timeout(120)
            p.keyboard.press("ArrowDown")
            p.wait_for_timeout(120)
            p.keyboard.press("Enter")
        popup = pop.value
        popup.wait_for_url("**/offer/3*", timeout=10000)
        print("popup url:", popup.url)
        assert "example.com/offer/3" in popup.url, popup.url
        popup.close()
        p.wait_for_timeout(250)
        assert p.locator(".unlock.offers .offer").nth(2).locator("small").inner_text().startswith("Opened")
        # lead arrives on the next check -> password revealed + Continue unlocks the game
        leads["value"] = [{"offer_id": "offer-3", "points": "12"}]
        p.get_by_text("I completed an offer — Check now", exact=False).click()
        p.wait_for_selector(".unlock.unlocked", timeout=8000)
        unlocked_body = p.inner_text(".unlock.unlocked")
        assert PIN in unlocked_body
        assert p.locator(".lockedpass.revealed input").input_value() == PIN
        assert p.eval_on_selector(".lockedpass.revealed input", "e => getComputedStyle(e).filter") == "none"
        p.wait_for_timeout(250)
        p.screenshot(path=str(ROOT / "work/offers-unlocked.png"))
        p.get_by_text("Continue", exact=True).click()
        p.wait_for_function("unlocked === true && panel === 'Launch'", timeout=5000)
        print("unlocked via offer -> panel:", p.evaluate("panel"))
        p.keyboard.press("Escape")
        p.wait_for_function("panel === ''")

        # ---------- 3. regression: PIN entry still works, wrong PIN then the real PIN ----------
        p.reload()
        p.wait_for_timeout(600)
        p.keyboard.press("Enter")
        p.wait_for_timeout(350)
        p.keyboard.press("Enter")
        p.wait_for_function("home && !booting", timeout=8000)
        p.wait_for_timeout(450)
        p.keyboard.press("Enter")
        p.wait_for_selector(".unlock", timeout=5000)
        wrong = "9876" if PIN != "9876" else "1234"
        p.keyboard.type(wrong)
        p.keyboard.press("Enter")
        p.wait_for_function("document.querySelector('.unlock [role=status]')?.textContent.includes('Incorrect')", timeout=4000)
        p.wait_for_timeout(200)
        p.keyboard.type(PIN)
        p.keyboard.press("Enter")
        p.wait_for_function("unlocked === true && panel === 'Launch'", timeout=5000)
        print("unlocked via PIN -> panel:", p.evaluate("panel"))

        print("errors:", errors)
        assert not errors, errors
        browser.close()
    print("PASS")


if __name__ == "__main__":
    main()

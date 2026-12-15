"""Log into the running app and take full-page screenshots of the key screens.

Usage: python tools/shots.py BASE_URL OUT_DIR studio_email studio_pass client_email client_pass
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base, out = sys.argv[1].rstrip("/"), Path(sys.argv[2])
studio, client = (sys.argv[3], sys.argv[4]), (sys.argv[5], sys.argv[6])
out.mkdir(parents=True, exist_ok=True)

def login(page, email, password):
    page.goto(f"{base}/login")
    page.wait_for_load_state("networkidle")
    page.fill("input[type=email], input[name=email]", email)
    page.fill("input[type=password], input[name=password]", password)
    page.keyboard.press("Enter")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(800)

def crawl(page, prefix, limit=8):
    seen, queue = set(), [page.url]
    while queue and len(seen) < limit:
        url = queue.pop(0)
        if url in seen or not url.startswith(base):
            continue
        seen.add(url)
        page.goto(url); page.wait_for_load_state("networkidle"); page.wait_for_timeout(500)
        name = prefix + "-" + (url[len(base):].strip("/").replace("/", "_") or "home")
        page.screenshot(path=str(out / f"{name[:80]}.png"), full_page=True)
        for href in page.eval_on_selector_all("a[href^='/']", "els => els.map(e => e.href)"):
            if href not in seen and "logout" not in href and "signout" not in href:
                queue.append(href)
    return seen

with sync_playwright() as p:
    b = p.chromium.launch()
    for who, creds in (("studio", studio), ("client", client)):
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        if who == "studio":
            page.goto(f"{base}/login"); page.wait_for_load_state("networkidle")
            page.screenshot(path=str(out / "00-login.png"), full_page=True)
        login(page, *creds)
        print(who, sorted(crawl(page, who)))
        ctx.close()
    b.close()

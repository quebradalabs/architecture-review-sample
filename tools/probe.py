"""Reproduce review findings against a running Marlow instance (mutates data: reset afterwards).

Usage: python tools/probe.py BASE_URL OUT_DIR
"""
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base, out = sys.argv[1].rstrip("/"), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
log = []

def note(key, value):
    log.append(f"{key}: {value}")
    print(f"{key}: {value}")

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_context(viewport={"width": 1440, "height": 900}).new_page()
    page.goto(f"{base}/login")
    page.fill("input[name=email]", "ilse@ilsemoreau.studio")
    page.fill("input[name=password]", "marlow-demo")
    page.keyboard.press("Enter"); page.wait_for_url(re.compile(r"/studio"))

    # F: European amount format on invoices
    page.goto(f"{base}/studio/projects"); page.wait_for_load_state("networkidle")
    href = page.locator("a[href^='/studio/projects/c']").first.get_attribute("href")
    project_url = base + href.split("#")[0]
    for typed in ("4.250,00", "12.500", "1 250,50"):
        page.goto(project_url + "#invoices"); page.wait_for_load_state("networkidle")
        page.fill("input[name=description]", f"Probe invoice typed as {typed}")
        page.fill("input[name=amount]", typed)
        page.locator("input[name=amount]").evaluate("e => e.form.requestSubmit()")
        page.wait_for_load_state("networkidle"); page.wait_for_timeout(600)
        row = page.locator("tr", has_text=f"Probe invoice typed as {typed}").first
        note(f"invoice typed {typed!r} stored as", row.inner_text().replace("\n", " | "))
    row.scroll_into_view_if_needed()
    page.screenshot(path=str(out / "invoice-amounts.png"), full_page=False)

    # F: project status accepts inherited object keys
    page.goto(project_url); page.wait_for_load_state("networkidle")
    sel = page.locator("select[name=status]")
    sel.evaluate("s => { const o = document.createElement('option'); o.value = 'toString'; o.text = 'x'; s.add(o); s.value = 'toString'; s.form.requestSubmit(); }")
    page.wait_for_timeout(1500); page.reload(); page.wait_for_load_state("networkidle")
    note("status select after posting 'toString'", page.locator("select[name=status]").evaluate("s => s.value"))

    # F: hard-coded studio prefix on new projects
    page.goto(f"{base}/studio/projects/new"); page.wait_for_load_state("networkidle")
    page.fill("input[name=name]", "Probe project")
    page.locator("select[name=clientId]").select_option(index=1)
    page.locator("input[name=name]").evaluate("e => e.form.requestSubmit()")
    page.wait_for_url(re.compile(r"/studio/projects/c")); page.wait_for_load_state("networkidle")
    note("new project reference", re.search(r"[A-Z]{2}-\d{4}", page.content()).group(0))

    # F: invite link built from the Host header
    ctx2 = b.new_context(viewport={"width": 1440, "height": 900})
    p2 = ctx2.new_page()
    p2.goto(f"{base}/login"); p2.fill("input[name=email]", "ilse@ilsemoreau.studio"); p2.fill("input[name=password]", "marlow-demo")
    p2.keyboard.press("Enter"); p2.wait_for_url(re.compile(r"/studio"))
    p2.goto(f"{base}/studio/clients"); p2.wait_for_load_state("networkidle")
    p2.fill("input[name=name]", "Probe Client"); p2.fill("input[name=email]", "probe@example.org")
    p2.locator("input[name=email]").evaluate("e => e.form.requestSubmit()")
    p2.wait_for_url(re.compile(r"invited=")); invited_url = p2.url
    ctx2.set_extra_http_headers({"X-Forwarded-Host": "marlow-login.example.net"})
    p2.goto(invited_url); p2.wait_for_load_state("networkidle")
    link = p2.locator("input[readonly]").first.input_value()
    ctx2.set_extra_http_headers({})
    note("invite link with forwarded host", link)

    # F: login timing (user enumeration) and no throttling
    import time
    anon = b.new_context()
    def attempt(email):
        p3 = anon.new_page(); p3.goto(f"{base}/login")
        p3.fill("input[name=email]", email); p3.fill("input[name=password]", "wrong-password")
        t = time.perf_counter(); p3.keyboard.press("Enter")
        p3.wait_for_selector("text=don’t match"); dt = time.perf_counter() - t; p3.close(); return dt
    known = sorted(attempt("ilse@ilsemoreau.studio") for _ in range(7))[3]
    unknown = sorted(attempt("nobody@example.org") for _ in range(7))[3]
    note("median wrong-password time, existing vs unknown email (ms)", f"{known*1000:.0f} vs {unknown*1000:.0f}")
    t = time.perf_counter(); n = sum(1 for _ in range(30) if attempt("ilse@ilsemoreau.studio")); dt = time.perf_counter() - t
    note("wrong-password attempts accepted without throttling", f"{n} in {dt:.1f}s")
    b.close()

(out / "probe-log.txt").write_text("\n".join(log) + "\n")

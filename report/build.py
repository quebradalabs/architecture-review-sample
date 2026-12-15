"""Build the review report: report.md -> report.html -> report.pdf.

Usage (from the repo root):
    uv run --no-project --with markdown --with playwright python report/build.py

The Markdown file starts with a front matter block (--- key: value ---) used by the cover.
Custom blocks:
  :::finding ID | Severity | Effort | Area | Title      opens a finding card, closed by :::
  :::callout                                            a highlighted note, closed by :::
  {{sev:Critical}}                                      an inline severity chip
"""

import html
import re
import sys
from pathlib import Path

import markdown

HERE = Path(__file__).resolve().parent
SEVERITIES = ("Critical", "High", "Medium", "Low")


def chip(sev: str) -> str:
    sev = sev.strip()
    if sev not in SEVERITIES:
        raise SystemExit(f"unknown severity {sev!r}")
    return f'<span class="chip chip-{sev.lower()}">{sev}</span>'


def inline_code(text: str) -> str:
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", text)


def front_matter(text: str) -> tuple[dict, str]:
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        raise SystemExit("report.md needs a front matter block")
    meta = dict(line.split(": ", 1) for line in m.group(1).splitlines() if line.strip())
    return meta, text[m.end():]


def md(text: str) -> str:
    return markdown.markdown(
        text, extensions=["tables", "fenced_code", "attr_list", "md_in_html", "sane_lists"]
    )


def blocks(body: str) -> str:
    out, pos = [], 0
    pattern = re.compile(r"^:::(finding|callout|page)(.*?)\n(.*?)^:::\s*$", re.S | re.M)
    for m in pattern.finditer(body):
        out.append(md(body[pos:m.start()]))
        kind, args, inner = m.group(1), m.group(2).strip(), m.group(3)
        if kind == "finding":
            fid, sev, effort, area, title = (a.strip() for a in args.split("|"))
            out.append(
                f'<section class="finding" id="{fid.lower()}">'
                f'<header><span class="fid">{fid}</span>{chip(sev)}'
                f'<span class="meta">{html.escape(area)} &middot; Effort {html.escape(effort)}</span></header>'
                f"<h3>{inline_code(html.escape(title))}</h3>{md(inner)}</section>"
            )
        elif kind == "callout":
            out.append(f'<aside class="callout">{md(inner)}</aside>')
        else:
            out.append('<div class="page-break"></div>')
        pos = m.end()
    out.append(md(body[pos:]))
    result = "".join(out)
    result = re.sub(
        r"(?:<p>)?\{\{include:([\w./-]+)\}\}(?:</p>)?",
        lambda m: (HERE / m.group(1)).read_text(encoding="utf-8"),
        result,
    )
    return re.sub(r"\{\{sev:(\w+)\}\}", lambda m: chip(m.group(1)), result)


def build(src: Path) -> Path:
    meta, body = front_matter(src.read_text(encoding="utf-8"))
    template = (HERE / "template.html").read_text(encoding="utf-8")
    page = template.replace("{{body}}", blocks(body))
    for key, value in meta.items():
        page = page.replace("{{" + key + "}}", html.escape(value))
    left = re.findall(r"\{\{\w+\}\}", page)
    if left:
        raise SystemExit(f"unfilled placeholders: {left}")
    out = src.with_suffix(".html")
    out.write_text(page, encoding="utf-8")
    return out


def pdf(html_path: Path) -> Path:
    from playwright.sync_api import sync_playwright

    out = html_path.with_suffix(".pdf")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto(html_path.as_uri())
        page.wait_for_load_state("networkidle")
        page.evaluate("document.fonts.ready")
        page.pdf(path=str(out), prefer_css_page_size=True, print_background=True)
        browser.close()
    return out


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    src = Path(args[0]).resolve() if args else HERE / "report.md"
    h = build(src)
    print("html:", h)
    if "--html-only" not in sys.argv:
        print("pdf: ", pdf(h))

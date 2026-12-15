"""Two tabs answer the same pending proposal at the same moment (mutates data: reset afterwards).

Usage: python tools/probe_race.py BASE_URL [rounds]
"""
import asyncio
import re
import sqlite3
import sys
from playwright.async_api import async_playwright

base = sys.argv[1].rstrip("/")
rounds = int(sys.argv[2]) if len(sys.argv) > 2 else 5
DB = "app/prisma/dev.db"


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context()
        page = await ctx.new_page()
        await page.goto(f"{base}/login")
        await page.fill("input[name=email]", "clara@vidal-family.pt")
        await page.fill("input[name=password]", "marlow-demo")
        await page.keyboard.press("Enter")
        await page.wait_for_url(re.compile(r"/portal"))
        both = 0
        for i in range(rounds):
            con = sqlite3.connect(DB)
            pid, proj = con.execute(
                "select p.id, p.projectId from Proposal p join Project j on j.id = p.projectId "
                "join Client c on c.id = j.clientId where c.email = 'clara@vidal-family.pt' limit 1").fetchone()
            con.execute("update Proposal set status='PENDING', respondedAt=null, responseNote=null where id=?", (pid,))
            con.commit()
            url = f"{base}/portal/projects/{proj}/proposals/{pid}"
            a, c = await ctx.new_page(), await ctx.new_page()
            await asyncio.gather(a.goto(url), c.goto(url))
            await c.fill("textarea[name=note]", f"Please change the stone (round {i})")
            await asyncio.gather(
                a.click("button[value=APPROVED]"),
                c.click("button[value=CHANGES_REQUESTED]"),
            )
            await asyncio.gather(a.wait_for_load_state("networkidle"), c.wait_for_load_state("networkidle"))
            sa = await a.locator("body").inner_text()
            sc = await c.locator("body").inner_text()
            ok_a = "responded=1" in a.url
            ok_c = "responded=1" in c.url
            final = con.execute("select status, responseNote from Proposal where id=?", (pid,)).fetchone()
            print(f"round {i}: tab A confirmed={ok_a} tab B confirmed={ok_c} stored={final}")
            both += ok_a and ok_c
            await a.close(); await c.close(); con.close()
        print(f"both tabs shown a confirmation in {both}/{rounds} rounds")
        await b.close()

asyncio.run(main())

// End-to-end smoke test: drives the real server through its HTML forms
// (as a browser without JavaScript would), following redirects and cookies.
// Usage: start the app (`pnpm dev`), then `pnpm test:e2e [baseUrl]`.
// It creates a project, a client, etc. Run `pnpm db:reset` afterwards for clean demo data.
const BASE = process.argv[2] ?? "http://localhost:3000";

class Agent {
  cookies = new Map();
  cookieHeader() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  store(res) {
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      const k = pair.slice(0, i);
      const v = pair.slice(i + 1);
      if (!v || /expires=Thu, 01 Jan 1970/i.test(c)) this.cookies.delete(k);
      else this.cookies.set(k, v);
    }
  }
  async req(path, init = {}) {
    let url = new URL(path, BASE).toString();
    for (let hop = 0; hop < 6; hop++) {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(15000), redirect: "manual", headers: { ...(init.headers ?? {}), cookie: this.cookieHeader(), origin: new URL(BASE).origin } });
      this.store(res);
      const loc = res.headers.get("location") ?? res.headers.get("x-action-redirect");
      if ([301, 302, 303, 307, 308].includes(res.status) && loc) {
        url = new URL(loc.split(";")[0], url).toString();
        init = {};
        continue;
      }
      return { res, url, html: await res.text() };
    }
    throw new Error("too many redirects");
  }
}

function forms(html) {
  return [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)].map((m) => m[0]);
}
function inputs(formHtml) {
  const out = [];
  for (const m of formHtml.matchAll(/<input\b[^>]*>/g)) {
    const tag = m[0];
    const name = tag.match(/\bname="([^"]*)"/)?.[1];
    const type = tag.match(/\btype="([^"]*)"/)?.[1] ?? "text";
    const value = (tag.match(/\bvalue="([^"]*)"/)?.[1] ?? "").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    if (name) out.push({ name: name.replace(/&amp;/g, "&"), type, value });
  }
  return out;
}

async function submit(agent, page, formIndexOrMatch, fields = {}, files = {}) {
  const list = forms(page.html);
  const form =
    typeof formIndexOrMatch === "number" ? list[formIndexOrMatch] : list.find((f) => f.includes(formIndexOrMatch));
  if (!form) throw new Error(`form not found: ${formIndexOrMatch} on ${page.url}`);
  const fd = new FormData();
  for (const i of inputs(form)) if (i.type === "hidden") fd.append(i.name, i.value);
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  for (const [k, arr] of Object.entries(files)) for (const f of arr) fd.append(k, f);
  return agent.req(page.url, { method: "POST", body: fd });
}

let failures = 0;
function check(label, cond, extra = "") {
  console.log(`${cond ? "  ✓" : "  ✗"} ${label}${cond ? "" : "  " + extra}`);
  if (!cond) failures++;
}
const text = (html) => html.replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;|&rsquo;|’/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

// ── Unauthenticated ──────────────────────────────────────────────────
console.log("Public");
const anon = new Agent();
let p = await anon.req("/");
check("root redirects to /login", p.url.endsWith("/login"));
p = await anon.req("/studio");
check("studio requires login", p.url.endsWith("/login"));

let bad = await submit(anon, p, 0, { email: "ilse@ilsemoreau.studio", password: "wrong" });
check("wrong password rejected", text(bad.html).includes("don't match"), bad.url);

// ── Studio ───────────────────────────────────────────────────────────
console.log("Studio");
const studio = new Agent();
p = await studio.req("/login");
p = await submit(studio, p, 0, { email: "ilse@ilsemoreau.studio", password: "marlow-demo" });
check("studio login lands on /studio", p.url.endsWith("/studio"), p.url);
check("dashboard greets Ilse", /Good (morning|afternoon|evening), Ilse/.test(text(p.html)));
check("dashboard lists pending proposal", text(p.html).includes("Kitchen and dining layout, option B"));
check("dashboard shows unpaid invoice", text(p.html).includes("IM-2452-01"));

for (const path of ["/studio/projects", "/studio/clients", "/studio/invoices", "/studio/projects/new"]) {
  const r = await studio.req(path);
  check(`GET ${path} 200`, r.res.status === 200, String(r.res.status));
}

// Create a project for Clara
p = await studio.req("/studio/projects/new");
const claraId = p.html.match(/<option value="([^"]+)"[^>]*>Clara Vidal/)?.[1];
check("new project form lists Clara", !!claraId);
p = await submit(studio, p, "Create project", {
  name: "Garden Studio",
  clientId: claraId,
  phase: "Brief",
  location: "Comporta, Portugal",
  typology: "Outbuilding",
  summary: "A small painting studio at the end of the garden.",
});
const projectUrl = p.url;
check("project created and opened", /\/studio\/projects\/[a-z0-9]+$/.test(new URL(projectUrl).pathname), projectUrl);
check("new project shows empty proposals state", text(p.html).includes("No proposals yet."));

// Upload a file
p = await submit(studio, p, "Share with client", { category: "Document" }, {
  files: [new File([Buffer.from("%PDF-1.4\n%%EOF\n")], "Garden brief.pdf", { type: "application/pdf" })],
});
check("file uploaded", text(p.html).includes("Garden brief.pdf") && text(p.html).includes("File uploaded"));

// Issue an invoice
p = await submit(studio, p, "Issue an invoice", { description: "Stage 1 — Brief", amount: "4,250.00", terms: "30" });
check("invoice issued", text(p.html).includes("Invoice issued") && text(p.html).includes("4,250.00"));

// Send a proposal with an image
p = await studio.req(projectUrl + "/proposals/new");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>`;
p = await submit(studio, p, "Send to", { title: "Studio massing", description: "A single room under a pitched roof.\n\nNorth light from a long rooflight." }, {
  files: [new File([svg], "massing.svg", { type: "image/svg+xml" })],
});
check("proposal sent", text(p.html).includes("Proposal sent") && text(p.html).includes("Studio massing"), p.url);
const imgId = p.html.match(/<img[^>]+src="\/files\/([a-z0-9]+)"/)?.[1];
check("proposal image rendered", !!imgId);
const proposalPath = new URL(p.url).pathname;

// Invite a client
p = await studio.req("/studio/clients");
const stamp = Date.now();
p = await submit(studio, p, "Create invitation", { name: "Maya Lindqvist", email: `maya+${stamp}@example.com`, company: "Lindqvist House" });
const inviteUrl = p.html.match(/value="(http[^"]*\/invite\/[^"]+)"/)?.[1];
check("invite link shown", !!inviteUrl, p.url);

// ── Client: Clara ────────────────────────────────────────────────────
console.log("Client (Clara)");
const clara = new Agent();
p = await clara.req("/login");
p = await submit(clara, p, 0, { email: "clara@vidal-family.pt", password: "marlow-demo" });
check("client login lands on /portal", p.url.endsWith("/portal"), p.url);
check("sees own projects", text(p.html).includes("Casa Vidal") && text(p.html).includes("Garden Studio"));
check("does NOT see Tomás's project", !text(p.html).includes("Sal Restaurant"));

const studioPage = await clara.req("/studio");
check("client bounced from /studio", studioPage.url.endsWith("/portal"));

// Access control: another client's project & files
const tomas = new Agent();
p = await tomas.req("/login");
await submit(tomas, p, 0, { email: "tomas@salhospitality.com", password: "marlow-demo" });
const pathProject = new URL(projectUrl).pathname.split("/").pop();
const leak = await tomas.req(`/portal/projects/${pathProject}`);
check("Tomás cannot open Clara's project (404)", leak.res.status === 404, String(leak.res.status));
const leakFile = await tomas.req(`/files/${imgId}`);
check("Tomás cannot download Clara's file (404)", leakFile.res.status === 404, String(leakFile.res.status));
const anonFile = await anon.req(`/files/${imgId}`);
check("anonymous cannot download files (404)", anonFile.res.status === 404);
const ownFile = await clara.req(`/files/${imgId}`);
check("Clara can view her file", ownFile.res.status === 200 && ownFile.res.headers.get("content-type") === "image/svg+xml");

// Approve the new proposal
const portalProposal = proposalPath.replace("/studio/", "/portal/");
p = await clara.req(portalProposal);
check("proposal shows decision form", text(p.html).includes("How would you like to proceed?"));
const noNote = await submit(clara, p, "Approve proposal", { decision: "CHANGES_REQUESTED", note: "" });
check("changes require a comment", text(noNote.html).includes("Please add a comment"));
p = await clara.req(portalProposal);
p = await submit(clara, p, "Approve proposal", { decision: "APPROVED", note: "Lovely — go ahead." });
check("proposal approved", text(p.html).includes("Thank you") && text(p.html).includes("Lovely — go ahead."));

// Tomás cannot respond to Clara's proposal via a crafted request
// (covered by findFirst scoping in respondToProposal; GET check here)
const leakProposal = await tomas.req(portalProposal);
check("Tomás cannot open Clara's proposal (404)", leakProposal.res.status === 404);

// Pay the new invoice
p = await clara.req("/portal/invoices");
const before = (p.html.match(/>Pay now</g) ?? []).length;
p = await submit(clara, p, "Pay now");
check("invoice paid", text(p.html).includes("Payment received"));
const after = (p.html.match(/>Pay now</g) ?? []).length;
check("one fewer Pay now button", after === before - 1, `${before} -> ${after}`);

// Studio sees the approval
p = await studio.req("/studio");
check("studio sees Clara's approval", text(p.html).includes("Lovely — go ahead."));

// ── Invite acceptance ────────────────────────────────────────────────
console.log("Invite");
const maya = new Agent();
p = await maya.req(new URL(inviteUrl).pathname);
check("invite page greets Maya", text(p.html).includes("Welcome, Maya."));
const mismatch = await submit(maya, p, 0, { password: "longpassword", confirm: "different" });
check("password mismatch rejected", text(mismatch.html).includes("don't match"));
p = await maya.req(new URL(inviteUrl).pathname);
p = await submit(maya, p, 0, { password: "longpassword", confirm: "longpassword" });
check("invite accepted → portal", p.url.includes("/portal") && text(p.html).includes("Hello, Maya."), p.url);
check("empty state for new client", text(p.html).includes("Your project is being prepared."));
const reused = await new Agent().req(new URL(inviteUrl).pathname);
check("invite link single-use", text(reused.html).includes("no longer active"));

// Sign out
p = await maya.req("/portal");
p = await submit(maya, p, "Sign out");
check("sign out returns to login", p.url.endsWith("/login"));

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);

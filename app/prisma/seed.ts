// Demo data for Marlow: Ilse & Moreau Architects, their clients, projects,
// proposals (with generated drawings and PDFs) and invoices.
// Dates are relative to "now" so the demo always looks current.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { elevationSvg, makePdf, materialsSvg, planSvg } from "./seed-assets";

const db = new PrismaClient();
const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");
const DEMO_PASSWORD = "marlow-demo";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number, hour = 10) => {
  const d = new Date(Date.now() - n * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
};
const daysFromNow = (n: number) => daysAgo(-n);

async function storeFile(
  projectId: string,
  name: string,
  data: Buffer | string,
  opts: { category: string; proposalId?: string; uploadedAt: Date },
) {
  const buf = typeof data === "string" ? Buffer.from(data, "utf8") : data;
  const storageKey = `${projectId}/${randomBytes(6).toString("hex")}-${name.replace(/[^a-zA-Z0-9._-]+/g, "-")}`;
  const full = path.join(UPLOAD_DIR, storageKey);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buf);
  const mimeType = name.endsWith(".pdf") ? "application/pdf" : "image/svg+xml";
  return db.file.create({
    data: {
      projectId,
      proposalId: opts.proposalId,
      name,
      mimeType,
      size: buf.length,
      storageKey,
      category: opts.category,
      uploadedAt: opts.uploadedAt,
    },
  });
}

type ProposalSeed = {
  title: string;
  description: string;
  status: "PENDING" | "APPROVED" | "CHANGES_REQUESTED";
  sentDaysAgo: number;
  respondedDaysAgo?: number;
  responseNote?: string;
  files: { name: string; make: () => Buffer | string; category: string }[];
};

async function addProposals(projectId: string, respondedBy: string, proposals: ProposalSeed[]) {
  for (const p of proposals) {
    const proposal = await db.proposal.create({
      data: {
        projectId,
        title: p.title,
        description: p.description,
        status: p.status,
        sentAt: daysAgo(p.sentDaysAgo, 9),
        respondedAt: p.respondedDaysAgo !== undefined ? daysAgo(p.respondedDaysAgo, 17) : null,
        responseNote: p.responseNote ?? null,
        respondedBy: p.status === "PENDING" ? null : respondedBy,
      },
    });
    for (const f of p.files) {
      await storeFile(projectId, f.name, f.make(), {
        category: f.category,
        proposalId: proposal.id,
        uploadedAt: daysAgo(p.sentDaysAgo, 9),
      });
    }
  }
}

async function main() {
  console.log("Seeding Marlow demo data…");

  await rm(UPLOAD_DIR, { recursive: true, force: true });
  await db.session.deleteMany();
  await db.invoice.deleteMany();
  await db.file.deleteMany();
  await db.proposal.deleteMany();
  await db.project.deleteMany();
  await db.invite.deleteMany();
  await db.user.deleteMany();
  await db.client.deleteMany();
  await db.studio.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const studio = await db.studio.create({
    data: { name: "Ilse & Moreau Architects", city: "Lisbon" },
  });

  await db.user.createMany({
    data: [
      {
        email: "ilse@ilsemoreau.studio",
        name: "Ilse Verbeke",
        title: "Founding Principal",
        role: "STUDIO",
        passwordHash,
        studioId: studio.id,
      },
      {
        email: "julien@ilsemoreau.studio",
        name: "Julien Moreau",
        title: "Principal, Interiors",
        role: "STUDIO",
        passwordHash,
        studioId: studio.id,
      },
    ],
  });

  // ── Clients ──────────────────────────────────────────────────────────
  const clara = await db.client.create({
    data: {
      studioId: studio.id,
      name: "Clara Vidal",
      company: "Vidal Residence",
      email: "clara@vidal-family.pt",
      phone: "+351 912 448 210",
      createdAt: daysAgo(160),
    },
  });
  const tomas = await db.client.create({
    data: {
      studioId: studio.id,
      name: "Tomás Herrera",
      company: "Sal Hospitality Group",
      email: "tomas@salhospitality.com",
      phone: "+351 936 102 775",
      createdAt: daysAgo(240),
    },
  });
  const anouk = await db.client.create({
    data: {
      studioId: studio.id,
      name: "Anouk de Wit",
      company: "De Wit Family",
      email: "anouk@dewit.nl",
      createdAt: daysAgo(3),
    },
  });

  await db.user.create({
    data: {
      email: clara.email,
      name: clara.name,
      role: "CLIENT",
      passwordHash,
      studioId: studio.id,
      clientId: clara.id,
    },
  });
  await db.user.create({
    data: {
      email: tomas.email,
      name: tomas.name,
      role: "CLIENT",
      passwordHash,
      studioId: studio.id,
      clientId: tomas.id,
    },
  });
  await db.invite.createMany({
    data: [
      { token: randomBytes(16).toString("base64url"), clientId: clara.id, createdAt: daysAgo(158), acceptedAt: daysAgo(157) },
      { token: randomBytes(16).toString("base64url"), clientId: tomas.id, createdAt: daysAgo(238), acceptedAt: daysAgo(238) },
      // A pending invite, so the invite flow can be demoed end to end.
      { token: "demo-invite-anouk", clientId: anouk.id, createdAt: daysAgo(2) },
    ],
  });

  // ── Casa Vidal, Comporta ─────────────────────────────────────────────
  const casa = await db.project.create({
    data: {
      studioId: studio.id,
      clientId: clara.id,
      name: "Casa Vidal",
      reference: "IM-2417",
      location: "Comporta, Portugal",
      typology: "New-build residence",
      phase: "Developed design",
      status: "ACTIVE",
      coverStyle: 0,
      summary:
        "A single-storey house arranged around a walled courtyard among the umbrella pines. Lime-rendered walls, a timber roof and a long shaded loggia facing the rice fields.",
      startedAt: daysAgo(150),
      createdAt: daysAgo(150),
    },
  });

  await addProposals(casa.id, clara.name, [
    {
      title: "Concept massing — courtyard scheme",
      description:
        "We have developed the courtyard option discussed on site. The house is organised as three low volumes around a protected outdoor room, keeping the tallest pines and opening the living spaces west towards the rice fields.\n\nThis proposal fixes the footprint and the general arrangement so we can begin developed design.",
      status: "APPROVED",
      sentDaysAgo: 118,
      respondedDaysAgo: 114,
      responseNote: "We love the courtyard. Approved — please keep the pines at the entrance.",
      files: [
        { name: "IM-2417 Ground floor plan, courtyard scheme.svg", category: "Drawing", make: () => planSvg("Ground floor plan — courtyard scheme", "A-101", 0) },
        { name: "IM-2417 Concept report.pdf", category: "Document", make: () => makePdf("Concept report", "Casa Vidal, Comporta — Stage 2", ["Site and orientation", "The plot slopes gently towards the rice fields to the west.", "", "Arrangement", "Three volumes: living, sleeping and guest, joined by a covered loggia.", "", "Next steps", "Developed design of plan, elevations and material palette."]) },
      ],
    },
    {
      title: "Material palette",
      description:
        "A restrained palette that weathers well in the coastal climate: hand-applied lime render in a warm white, stained maritime pine for ceilings and shutters, honed travertine floors running from inside to the courtyard, and dark bronze ironmongery.",
      status: "APPROVED",
      sentDaysAgo: 64,
      respondedDaysAgo: 60,
      responseNote: "Beautiful. Could we see the travertine samples in person before ordering?",
      files: [
        {
          name: "IM-2417 Material board.svg",
          category: "Drawing",
          make: () =>
            materialsSvg("Material palette", "M-001", [
              { name: "Lime render", color: "#EDE6D8", note: "Warm white, hand-trowelled" },
              { name: "Maritime pine", color: "#B98E5F", note: "Stained, ceilings & shutters" },
              { name: "Travertine", color: "#D9CBB0", note: "Honed, 600 × 400" },
              { name: "Bronze", color: "#5A4A3A", note: "Ironmongery, patinated" },
            ]),
        },
      ],
    },
    {
      title: "Pool house elevation",
      description:
        "The pool house closes the southern edge of the garden. We propose a series of arched openings that echo the main loggia, with a flat roof planted with native grasses.",
      status: "CHANGES_REQUESTED",
      sentDaysAgo: 21,
      respondedDaysAgo: 18,
      responseNote:
        "The arches feel a little formal next to the house. Could we try simpler square openings, and a slightly lower roof so it disappears from the terrace?",
      files: [
        { name: "IM-2417 Pool house, south elevation.svg", category: "Drawing", make: () => elevationSvg("Pool house — south elevation", "A-305", 0) },
      ],
    },
    {
      title: "Kitchen and dining layout, option B",
      description:
        "Following our conversation, option B moves the kitchen island onto the courtyard axis so you can cook facing the garden. The pantry becomes a walk-in larder behind a pocket door, and the dining table sits under the deepest part of the loggia.\n\nPlease review the plan and the specification note. If approved, we will issue joinery drawings to the workshop.",
      status: "PENDING",
      sentDaysAgo: 3,
      files: [
        { name: "IM-2417 Kitchen plan, option B.svg", category: "Drawing", make: () => planSvg("Kitchen & dining — option B", "A-210", 2) },
        { name: "IM-2417 Kitchen elevation, option B.svg", category: "Drawing", make: () => elevationSvg("Kitchen — courtyard elevation", "A-211", 1) },
        { name: "IM-2417 Kitchen specification note.pdf", category: "Specification", make: () => makePdf("Kitchen specification", "Casa Vidal — option B", ["Island: solid oak frame, travertine top, 3200 × 1100 mm", "Tall units: painted MDF in lime-white, push-to-open", "Larder: oiled pine shelving, pocket door", "Sink: undermounted fireclay, bronze mixer", "", "Lead time: approx. 10 weeks from approval"]) },
      ],
    },
  ]);

  await storeFile(casa.id, "IM-2417 Topographical survey.pdf", makePdf("Topographical survey", "Casa Vidal, Comporta", ["Surveyed by Geoterra Lda.", "Datum: local, ± 0.00 = threshold of existing gate", "", "Includes tree positions with canopy spreads."]), { category: "Document", uploadedAt: daysAgo(148) });
  await storeFile(casa.id, "IM-2417 Client brief, v2.pdf", makePdf("Client brief — version 2", "Casa Vidal, Comporta", ["Four bedrooms, one of them a guest suite with separate access.", "A kitchen that is the heart of the house.", "Outdoor shower and a pool sheltered from the north wind.", "A studio for painting with north light."]), { category: "Document", uploadedAt: daysAgo(140) });
  await storeFile(casa.id, "IM-2417 Planning pre-application.pdf", makePdf("Planning pre-application", "Municipality of Alcácer do Sal", ["Summary of pre-application meeting.", "", "Height limit: single storey, 4.5 m to ridge.", "Footprint within the permitted 12% of plot area."]), { category: "Document", uploadedAt: daysAgo(96) });

  await db.invoice.createMany({
    data: [
      { projectId: casa.id, number: "IM-2417-01", description: "Stage 1 — Brief and feasibility", amountCents: 960000, issuedAt: daysAgo(146), dueAt: daysAgo(116), status: "PAID", paidAt: daysAgo(120) },
      { projectId: casa.id, number: "IM-2417-02", description: "Stage 2 — Concept design", amountCents: 1840000, issuedAt: daysAgo(112), dueAt: daysAgo(82), status: "PAID", paidAt: daysAgo(88) },
      { projectId: casa.id, number: "IM-2417-03", description: "Stage 3 — Developed design, first instalment", amountCents: 2175000, issuedAt: daysAgo(6), dueAt: daysFromNow(24), status: "UNPAID" },
    ],
  });

  // ── Príncipe Real apartment ─────────────────────────────────────────
  const apt = await db.project.create({
    data: {
      studioId: studio.id,
      clientId: clara.id,
      name: "Apartment on Rua da Escola Politécnica",
      reference: "IM-2452",
      location: "Príncipe Real, Lisbon",
      typology: "Interior renovation",
      phase: "Concept design",
      status: "ACTIVE",
      coverStyle: 3,
      summary:
        "Renovation of a third-floor apartment in an 1880s building: restoring the stucco ceilings and pine floors, and reworking the plan to bring light deep into the flat.",
      startedAt: daysAgo(40),
      createdAt: daysAgo(40),
    },
  });
  await addProposals(apt.id, clara.name, [
    {
      title: "Spatial strategy and enfilade",
      description:
        "We propose reopening the original enfilade along the street front, so the three main rooms read as one sequence again. The kitchen moves to the rear, where a new glazed screen borrows light from the stair.",
      status: "PENDING",
      sentDaysAgo: 8,
      files: [
        { name: "IM-2452 Proposed plan.svg", category: "Drawing", make: () => planSvg("Proposed plan — third floor", "A-100", 1) },
        { name: "IM-2452 Existing condition survey.pdf", category: "Document", make: () => makePdf("Existing condition survey", "Rua da Escola Politécnica, 3rd floor", ["Stucco ceilings in front rooms: good, localised cracking.", "Pine floors: original, sanding and repair recommended.", "Windows: original sashes, to be restored with slim double glazing."]) },
      ],
    },
  ]);
  await db.invoice.create({
    data: { projectId: apt.id, number: "IM-2452-01", description: "Measured survey and concept design", amountCents: 980000, issuedAt: daysAgo(38), dueAt: daysAgo(8), status: "UNPAID" },
  });

  // ── Sal, Cais do Sodré (Tomás) ──────────────────────────────────────
  const sal = await db.project.create({
    data: {
      studioId: studio.id,
      clientId: tomas.id,
      name: "Sal Restaurant",
      reference: "IM-2391",
      location: "Cais do Sodré, Lisbon",
      typology: "Restaurant interior",
      phase: "Construction documents",
      status: "ACTIVE",
      coverStyle: 2,
      summary:
        "A seventy-cover seafood restaurant in a former ship chandlery. A long zinc bar, a raw-brick dining hall and a private room under the vaulted cellar.",
      startedAt: daysAgo(220),
      createdAt: daysAgo(220),
    },
  });
  await addProposals(sal.id, tomas.name, [
    {
      title: "Lighting scheme",
      description:
        "Low, warm and concentrated on the tables. Linen pendants over the banquettes, a continuous concealed strip under the bar top, and candle-height wall lights in the cellar room.",
      status: "APPROVED",
      sentDaysAgo: 75,
      respondedDaysAgo: 73,
      responseNote: "Approved. Exactly the mood we want.",
      files: [
        { name: "IM-2391 Reflected ceiling plan.svg", category: "Drawing", make: () => planSvg("Reflected ceiling plan", "L-201", 3) },
        { name: "IM-2391 Lighting schedule.pdf", category: "Specification", make: () => makePdf("Lighting schedule", "Sal Restaurant — rev. C", ["L01  Linen pendant, 2700K, dimmable  × 14", "L02  Concealed LED strip under bar, 2400K  × 18 m", "L03  Wall light, aged brass, candle height  × 8", "", "All circuits on a single scene-setting controller."]) },
      ],
    },
    {
      title: "Banquette upholstery",
      description:
        "Two options for the long banquette: a deep oxblood leather, or a hard-wearing wool bouclé in sand. Both are rated for commercial use.",
      status: "CHANGES_REQUESTED",
      sentDaysAgo: 30,
      respondedDaysAgo: 26,
      responseNote: "Neither feels quite right with the brick. Can we see a darker green or a tobacco tone?",
      files: [
        {
          name: "IM-2391 Upholstery options.svg",
          category: "Drawing",
          make: () =>
            materialsSvg("Banquette upholstery", "M-014", [
              { name: "Oxblood leather", color: "#5E2A24", note: "Option A, semi-aniline" },
              { name: "Wool bouclé", color: "#CDBEA4", note: "Option B, 80,000 rubs" },
              { name: "Brick (existing)", color: "#9A5B43", note: "Reference" },
              { name: "Zinc", color: "#8E918F", note: "Bar top, reference" },
            ]),
        },
      ],
    },
    {
      title: "Bar counter detail",
      description:
        "Construction detail for the zinc bar: a folded zinc top over a solid oak carcass, with a brass foot rail and a concealed drip channel. We need your approval before the metalworker begins fabrication.",
      status: "PENDING",
      sentDaysAgo: 1,
      files: [
        { name: "IM-2391 Bar counter, section.svg", category: "Drawing", make: () => elevationSvg("Bar counter — section and elevation", "D-512", 1) },
        { name: "IM-2391 Bar counter specification.pdf", category: "Specification", make: () => makePdf("Bar counter specification", "Sal Restaurant", ["Top: 1.0 mm zinc, folded edge, natural patina", "Carcass: solid European oak, oiled", "Foot rail: 50 mm brass tube on cast brackets", "Length: 11.4 m in three sections"]) },
      ],
    },
  ]);
  await storeFile(sal.id, "IM-2391 General arrangement plan.pdf", makePdf("General arrangement", "Sal Restaurant — rev. F", ["Seventy covers: 48 dining hall, 14 bar, 8 private room.", "Kitchen pass on the main axis."]), { category: "Drawing", uploadedAt: daysAgo(90) });
  await storeFile(sal.id, "IM-2391 Fire strategy.pdf", makePdf("Fire strategy", "Sal Restaurant", ["Two escape routes from the dining hall.", "Cellar room: maximum 12 occupants."]), { category: "Document", uploadedAt: daysAgo(55) });

  await db.invoice.createMany({
    data: [
      { projectId: sal.id, number: "IM-2391-04", description: "Stage 4 — Technical design", amountCents: 2240000, issuedAt: daysAgo(70), dueAt: daysAgo(40), status: "PAID", paidAt: daysAgo(44) },
      { projectId: sal.id, number: "IM-2391-05", description: "Stage 5 — Construction documents, instalment 1 of 2", amountCents: 1615000, issuedAt: daysAgo(12), dueAt: daysFromNow(18), status: "UNPAID" },
    ],
  });

  // ── Hotel Lumen lobby (completed, Tomás) ────────────────────────────
  const lumen = await db.project.create({
    data: {
      studioId: studio.id,
      clientId: tomas.id,
      name: "Hotel Lumen, Lobby & Bar",
      reference: "IM-2203",
      location: "Chiado, Lisbon",
      typology: "Hospitality interior",
      phase: "Handover",
      status: "COMPLETED",
      coverStyle: 4,
      summary: "Lobby, reception and cocktail bar for a 42-room boutique hotel. Completed in spring.",
      startedAt: daysAgo(520),
      createdAt: daysAgo(520),
    },
  });
  await storeFile(lumen.id, "IM-2203 As-built drawings.pdf", makePdf("As-built drawings", "Hotel Lumen — Lobby & Bar", ["Final record set issued at handover."]), { category: "Drawing", uploadedAt: daysAgo(210) });
  await storeFile(lumen.id, "IM-2203 Maintenance manual.pdf", makePdf("Maintenance manual", "Hotel Lumen — Lobby & Bar", ["Care of the terrazzo floor.", "Re-oiling schedule for oak joinery.", "Lamp replacement schedule."]), { category: "Document", uploadedAt: daysAgo(208) });
  await db.invoice.create({
    data: { projectId: lumen.id, number: "IM-2203-07", description: "Final account", amountCents: 1280000, issuedAt: daysAgo(205), dueAt: daysAgo(175), status: "PAID", paidAt: daysAgo(180) },
  });

  // ── Dune Pavilion (Anouk, invite pending) ───────────────────────────
  await db.project.create({
    data: {
      studioId: studio.id,
      clientId: anouk.id,
      name: "Dune Pavilion",
      reference: "IM-2468",
      location: "Melides, Portugal",
      typology: "Guest house",
      phase: "Brief",
      status: "ACTIVE",
      coverStyle: 1,
      summary: "A small guest pavilion in the dunes, built in timber on light foundations.",
      startedAt: daysAgo(3),
      createdAt: daysAgo(3),
    },
  });

  console.log("Done. Demo password for every account:", DEMO_PASSWORD);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

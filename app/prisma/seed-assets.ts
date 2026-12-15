// Generates believable demo documents without shipping binary assets:
// architectural line drawings as SVG and simple single-page PDFs.

const INK = "#1B1916";
const PAPER = "#F7F4EE";
const ACCENT = "#9A4A2F";

function svgWrap(title: string, sheet: string, body: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000" font-family="Helvetica, Arial, sans-serif">
  <rect width="1600" height="1000" fill="${PAPER}"/>
  <g fill="none" stroke="${INK}" stroke-width="2">${body}</g>
  <g fill="${INK}">
    <line x1="60" y1="920" x2="1540" y2="920" stroke="${INK}" stroke-width="1"/>
    <text x="60" y="955" font-size="18" letter-spacing="3">ILSE &amp; MOREAU ARCHITECTS</text>
    <text x="800" y="955" font-size="18" text-anchor="middle" letter-spacing="1">${escapeXml(title)}</text>
    <text x="1540" y="955" font-size="18" text-anchor="end" letter-spacing="3">${escapeXml(sheet)}</text>
  </g>
</svg>`;
}

function escapeXml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** A floor plan: walls, door swings, a hatched courtyard. */
export function planSvg(title: string, sheet: string, variant = 0) {
  const w = 1100;
  const h = 640;
  const x0 = 250;
  const y0 = 140;
  const split = 420 + variant * 60;
  const hatch = Array.from({ length: 22 }, (_, i) => {
    const x = x0 + split + 20 + i * 14;
    return `<line x1="${x}" y1="${y0 + 20}" x2="${x - 60}" y2="${y0 + 240}" stroke-width="0.8" stroke="${ACCENT}"/>`;
  }).join("");
  return svgWrap(
    title,
    sheet,
    `
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" stroke-width="10"/>
    <line x1="${x0 + split}" y1="${y0}" x2="${x0 + split}" y2="${y0 + h}" stroke-width="6"/>
    <line x1="${x0}" y1="${y0 + 300}" x2="${x0 + split}" y2="${y0 + 300}" stroke-width="6"/>
    <line x1="${x0 + split}" y1="${y0 + 260}" x2="${x0 + w}" y2="${y0 + 260}" stroke-width="6"/>
    <line x1="${x0 + split + 360}" y1="${y0 + 260}" x2="${x0 + split + 360}" y2="${y0 + h}" stroke-width="6"/>
    <clipPath id="c"><rect x="${x0 + split + 10}" y="${y0 + 10}" width="${w - split - 20}" height="240"/></clipPath>
    <g clip-path="url(#c)">${hatch}</g>
    <path d="M ${x0 + 160} ${y0 + 300} a 90 90 0 0 1 90 -90" stroke-width="1.2"/>
    <line x1="${x0 + 160}" y1="${y0 + 300}" x2="${x0 + 160}" y2="${y0 + 210}" stroke-width="1.2"/>
    <path d="M ${x0 + split} ${y0 + 420} a 80 80 0 0 0 80 80" stroke-width="1.2"/>
    <rect x="${x0 + 60}" y="${y0 + 380}" width="220" height="110" stroke-width="1.2"/>
    <circle cx="${x0 + split + 180}" cy="${y0 + 450}" r="70" stroke-width="1.2"/>
    <line x1="${x0 + w + 60}" y1="${y0}" x2="${x0 + w + 60}" y2="${y0 + h}" stroke-width="1"/>
    <line x1="${x0}" y1="${y0 + h + 50}" x2="${x0 + w}" y2="${y0 + h + 50}" stroke-width="1"/>
    <g stroke="none" fill="${INK}" font-size="16" letter-spacing="2">
      <text x="${x0 + 40}" y="${y0 + 60}">LIVING</text>
      <text x="${x0 + 40}" y="${y0 + 350}">KITCHEN</text>
      <text x="${x0 + split + 40}" y="${y0 + 310}">DINING</text>
      <text x="${x0 + split + 400}" y="${y0 + 310}">STUDY</text>
      <text x="${x0 + split + 40}" y="${y0 + 60}" fill="${ACCENT}">COURTYARD</text>
      <text x="${x0 + w / 2}" y="${y0 + h + 80}" text-anchor="middle">${(w / 100).toFixed(2)} m</text>
    </g>
    <g transform="translate(120 200)">
      <circle r="40" stroke-width="1"/>
      <path d="M 0 -40 L 10 0 L 0 -8 L -10 0 Z" fill="${INK}" stroke="none"/>
      <text y="70" text-anchor="middle" font-size="16" fill="${INK}" stroke="none">N</text>
    </g>`,
  );
}

/** A street or garden elevation with openings and a roof line. */
export function elevationSvg(title: string, sheet: string, variant = 0) {
  const base = 760;
  const openings = Array.from({ length: 4 + (variant % 2) }, (_, i) => {
    const x = 340 + i * 220;
    const arch = variant % 2 === 0;
    return arch
      ? `<path d="M ${x} ${base} L ${x} ${base - 200} a 60 60 0 0 1 120 0 L ${x + 120} ${base}"/>`
      : `<rect x="${x}" y="${base - 260}" width="120" height="260"/>`;
  }).join("");
  return svgWrap(
    title,
    sheet,
    `
    <line x1="120" y1="${base}" x2="1480" y2="${base}" stroke-width="6"/>
    <rect x="260" y="${base - 420}" width="${variant % 2 ? 1160 : 1000}" height="420" stroke-width="3"/>
    <line x1="240" y1="${base - 420}" x2="${variant % 2 ? 1440 : 1280}" y2="${base - 420}" stroke-width="8"/>
    ${openings}
    <circle cx="1360" cy="${base - 560}" r="50" stroke="${ACCENT}" stroke-width="1.5"/>
    <g stroke-width="0.8">${Array.from({ length: 30 }, (_, i) => `<line x1="${140 + i * 46}" y1="${base + 8}" x2="${120 + i * 46}" y2="${base + 30}"/>`).join("")}</g>
    <g stroke="none" fill="${INK}" font-size="16" letter-spacing="2">
      <text x="140" y="${base - 425}">+ 6.40</text>
      <text x="140" y="${base - 5}">± 0.00</text>
    </g>`,
  );
}

/** A material board: swatches with specification labels. */
export function materialsSvg(title: string, sheet: string, swatches: { name: string; color: string; note: string }[]) {
  const body = swatches
    .map((s, i) => {
      const x = 120 + i * 350;
      return `
      <rect x="${x}" y="180" width="300" height="420" fill="${s.color}" stroke="none"/>
      <rect x="${x}" y="180" width="300" height="420" stroke-width="1"/>
      <g stroke="none" fill="${INK}">
        <text x="${x}" y="650" font-size="22" letter-spacing="1">${escapeXml(s.name)}</text>
        <text x="${x}" y="685" font-size="16" fill="#6b645a">${escapeXml(s.note)}</text>
        <text x="${x}" y="150" font-size="14" letter-spacing="3">M${String(i + 1).padStart(2, "0")}</text>
      </g>`;
    })
    .join("");
  return svgWrap(title, sheet, body);
}

/** Minimal valid single-page PDF with a title and body lines (Helvetica, WinAnsi). */
export function makePdf(title: string, subtitle: string, lines: string[]) {
  // Escape PDF string syntax and map typographic punctuation to WinAnsi bytes.
  const esc = (s: string) =>
    s
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)")
      .replace(/—/g, "\x97")
      .replace(/–/g, "\x96")
      .replace(/’/g, "\x92");
  let y = 720;
  const ops: string[] = [
    "0.106 0.098 0.086 rg",
    `BT /F1 9 Tf 1 0 0 1 72 790 Tm (${esc("ILSE & MOREAU ARCHITECTS")}) Tj ET`,
    `BT /F2 26 Tf 1 0 0 1 72 ${y} Tm (${esc(title)}) Tj ET`,
  ];
  y -= 28;
  ops.push(`BT /F1 11 Tf 1 0 0 1 72 ${y} Tm (${esc(subtitle)}) Tj ET`);
  y -= 22;
  ops.push(`0.6 w 72 ${y} m 523 ${y} l S`);
  y -= 30;
  for (const line of lines) {
    if (line === "") {
      y -= 10;
      continue;
    }
    ops.push(`BT /F1 10.5 Tf 1 0 0 1 72 ${y} Tm (${esc(line)}) Tj ET`);
    y -= 16;
  }
  ops.push(`0.6 w 72 60 m 523 60 l S`);
  ops.push(`BT /F1 8 Tf 1 0 0 1 72 46 Tm (${esc("Issued via Marlow · Confidential to the client")}) Tj ET`);
  const content = ops.join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>",
    `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
  ];

  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

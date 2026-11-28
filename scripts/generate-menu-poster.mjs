import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDirectory = resolve(projectRoot, "public");
const menuData = JSON.parse(await readFile(resolve(projectRoot, "menu-data.json"), "utf8"));
const logoData = await readFile(resolve(projectRoot, "assets", "pika-piko-logo.webp"));
const logoHref = `data:image/webp;base64,${logoData.toString("base64")}`;
const menuUrl = new URL(
  process.env.MENU_URL || "https://pikapiko-cafe.my.id/menu.html"
);

if (menuUrl.protocol !== "https:") {
  throw new Error("The public menu QR URL must use HTTPS.");
}

await mkdir(publicDirectory, { recursive: true });

const qrSvg = await QRCode.toString(menuUrl.href, {
  type: "svg",
  errorCorrectionLevel: "H",
  margin: 4,
  color: {
    dark: "#30221d",
    light: "#fffaf3"
  }
});

await writeFile(resolve(publicDirectory, "menu-qr.svg"), qrSvg, "utf8");

function createMenuQrPdf(svg) {
  const pathData = svg.match(/<path stroke="#30221d" d="([^"]+)"/)?.[1];
  if (!pathData) {
    throw new Error("Could not read the generated menu QR path for the PDF.");
  }

  const tokens = pathData.match(/[MmHh]|-?(?:\d+(?:\.\d*)?|\.\d+)/g) || [];
  const segments = [];
  let x = 0;
  let y = 0;
  let command = "";
  const nextNumber = (index) => {
    const value = Number(tokens[index]);
    if (!Number.isFinite(value)) throw new Error("Invalid coordinate in menu QR path.");
    return value;
  };

  for (let index = 0; index < tokens.length;) {
    if (/^[MmHh]$/.test(tokens[index])) command = tokens[index++];
    if (command === "M") {
      x = nextNumber(index++);
      y = nextNumber(index++);
    } else if (command === "m") {
      x += nextNumber(index++);
      y += nextNumber(index++);
    } else if (command === "h") {
      const nextX = x + nextNumber(index++);
      segments.push([x, y, nextX, y]);
      x = nextX;
    } else {
      throw new Error(`Unsupported command in menu QR path: ${command}`);
    }
  }

  const pageWidth = 595.276;
  const pageHeight = 841.89;
  const panelSize = 342;
  const panelX = (pageWidth - panelSize) / 2;
  const panelY = 315;
  const qrSize = 330;
  const qrX = (pageWidth - qrSize) / 2;
  const qrY = panelY + (panelSize - qrSize) / 2;
  const unit = qrSize / 45;
  const commands = [
    "q",
    "0.957 0.933 0.894 rg",
    `0 0 ${pageWidth} ${pageHeight} re f`,
    "0.22 0.16 0.13 rg",
    "BT /F2 11 Tf 64 773 Td (PIKA PIKO CAFE) Tj ET",
    "BT /F2 32 Tf 64 720 Td (Our Menu) Tj ET",
    "0.43 0.36 0.30 rg",
    "BT /F1 12 Tf 64 692 Td (Coffee, food & drinks | Kopi, makanan & minuman) Tj ET",
    "1 1 1 rg",
    `${panelX} ${panelY} ${panelSize} ${panelSize} re f`,
    "0.84 0.78 0.69 RG 0.8 w",
    `${panelX} ${panelY} ${panelSize} ${panelSize} re S`,
    "0.188 0.133 0.114 RG",
    `${unit.toFixed(4)} w`,
    "0 J 0 j"
  ];

  for (const [startX, startY, endX, endY] of segments) {
    const pdfStartX = qrX + startX * unit;
    const pdfStartY = qrY + (45 - startY) * unit;
    const pdfEndX = qrX + endX * unit;
    const pdfEndY = qrY + (45 - endY) * unit;
    commands.push(`${pdfStartX.toFixed(4)} ${pdfStartY.toFixed(4)} m ${pdfEndX.toFixed(4)} ${pdfEndY.toFixed(4)} l`);
  }

  commands.push(
    "S",
    "0.22 0.16 0.13 rg",
    "BT /F2 13 Tf 165 285 Td (Scan the QR | Pindai untuk melihat menu) Tj ET",
    "0.43 0.36 0.30 rg",
    "BT /F1 10 Tf 223 264 Td (pikapiko-cafe.my.id/menu.html) Tj ET",
    "Q"
  );

  const content = `${commands.join("\n")}\n`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${Buffer.byteLength(content, "ascii")} >>\nstream\n${content}endstream`
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "ascii"));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, "ascii");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "ascii");
}

await writeFile(resolve(publicDirectory, "menu-qr.pdf"), createMenuQrPdf(qrSvg));

const escapeXml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&apos;");

function wrapText(text, maxCharacters = 65) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxCharacters && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }

  if (line) {
    lines.push(line);
  }

  return lines;
}

function formatPrice(price) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(price)}`;
}

function temperaturesLabel(temperatures = []) {
  return temperatures
    .map((temperature) => temperature === "hot" ? "Panas · Hot" : "Dingin · Cold")
    .join(" / ");
}

function renderCategory(category, x, y, width, index) {
  const headerHeight = 36;
  const itemRows = category.items.map((item) => {
    const nameLines = wrapText(item.name, 30);
    const hasTemperatures = Boolean(item.temperatures && item.temperatures.length);
    const height = nameLines.length > 1
      ? (hasTemperatures ? 34 : 25)
      : (hasTemperatures ? 23 : 17);
    return { item, nameLines, hasTemperatures, height };
  });
  const noteLines = (category.notes || []).flatMap((note) => wrapText(`${note.id} · ${note.en}`));
  const itemsHeight = itemRows.reduce((total, row) => total + row.height, 0);
  const notesHeight = noteLines.length ? 8 + noteLines.length * 9.5 : 0;
  const height = headerHeight + itemsHeight + notesHeight + 8;
  const parts = [
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="9" fill="#fffaf3" stroke="#ded4c6"/>`,
    `<rect x="${x}" y="${y}" width="${width}" height="${headerHeight}" rx="9" fill="#30221d"/>`,
    `<path d="M${x} ${y + headerHeight - 8}h${width}v8H${x}z" fill="#30221d"/>`,
    `<text x="${x + 12}" y="${y + 17}" fill="#fffaf3" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700">${String(index).padStart(2, "0")} · ${escapeXml(category.title.id.toUpperCase())}</text>`,
    ...(category.title.en.trim().toLocaleLowerCase() !== category.title.id.trim().toLocaleLowerCase()
      ? [`<text x="${x + 12}" y="${y + 30}" fill="#d7ad88" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing=".7">${escapeXml(category.title.en.toUpperCase())}</text>`]
      : [])
  ];

  let itemY = y + headerHeight;
  for (const { item, nameLines, hasTemperatures, height: rowHeight } of itemRows) {
    const nameY = itemY + (hasTemperatures ? 10 : 12);
    nameLines.forEach((line, lineIndex) => {
      parts.push(
        `<text x="${x + 12}" y="${nameY + lineIndex * 10}" fill="#30221d" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="600">${escapeXml(line)}</text>`
      );
    });

    parts.push(
      `<text x="${x + width - 12}" y="${nameY}" fill="#69452f" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="700" text-anchor="end">${formatPrice(item.price)}</text>`
    );

    if (hasTemperatures) {
      parts.push(
        `<text x="${x + 12}" y="${itemY + (nameLines.length > 1 ? 30 : 20)}" fill="#8d7a68" font-family="Arial, Helvetica, sans-serif" font-size="7">${escapeXml(temperaturesLabel(item.temperatures))}</text>`
      );
    }

    parts.push(
      `<path d="M${x + 12} ${itemY + rowHeight}h${width - 24}" stroke="#e9e0d6" stroke-width=".7"/>`
    );
    itemY += rowHeight;
  }

  if (noteLines.length) {
    let noteY = itemY + 5;
    noteLines.forEach((line) => {
      parts.push(
        `<text x="${x + 12}" y="${noteY + 8}" fill="#765e4c" font-family="Arial, Helvetica, sans-serif" font-size="7.2">${escapeXml(line)}</text>`
      );
      noteY += 9.5;
    });
  }

  return { markup: parts.join(""), height };
}

const categoryById = new Map(menuData.categories.map((category) => [category.id, category]));
const posterColumns = [
  ["coffee", "tea"],
  ["bowls", "mocktail", "light-meal", "main-course"],
  ["snacks", "milky", "herbal"]
];
const columnX = [36, 392, 748];
const columnWidth = 340;
const columnGap = 10;
const posterParts = [];

for (let columnIndex = 0; columnIndex < posterColumns.length; columnIndex += 1) {
  let y = 172;
  for (let categoryIndex = 0; categoryIndex < posterColumns[columnIndex].length; categoryIndex += 1) {
    const categoryId = posterColumns[columnIndex][categoryIndex];
    const category = categoryById.get(categoryId);
    if (!category) {
      throw new Error(`Missing menu poster category: ${categoryId}`);
    }
    const rendered = renderCategory(
      category,
      columnX[columnIndex],
      y,
      columnWidth,
      menuData.categories.findIndex((entry) => entry.id === categoryId) + 1
    );
    posterParts.push(rendered.markup);
    y += rendered.height + columnGap;
  }
}

const qrData = `data:image/svg+xml;base64,${Buffer.from(qrSvg).toString("base64")}`;
const posterSvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="297mm" height="210mm" viewBox="0 0 1123 794" role="img" aria-labelledby="poster-title poster-description">
  <title id="poster-title">Menu Pika Piko Cafe · A4 landscape</title>
  <desc id="poster-description">Menu bilingual dengan QR code menuju ${escapeXml(menuUrl.href)}.</desc>
  <defs>
    <clipPath id="pika-piko-logo-crop" clipPathUnits="objectBoundingBox">
      <ellipse cx=".5104" cy=".4846" rx=".46875" ry=".4255"/>
    </clipPath>
  </defs>
  <rect width="1123" height="794" fill="#f4eee4"/>
  <rect x="964" y="13" width="132" height="132" rx="14" fill="#fffaf3" stroke="#d5c1aa" stroke-width="1.2"/>
  <image x="36" y="20" width="72" height="80" href="${logoHref}" xlink:href="${logoHref}" preserveAspectRatio="none" clip-path="url(#pika-piko-logo-crop)"/>
  <text x="126" y="48" fill="#30221d" font-family="Georgia, serif" font-size="26" font-weight="600">pika piko</text>
  <text x="128" y="64" fill="#765e4c" font-family="Arial, Helvetica, sans-serif" font-size="7" letter-spacing="3.1">CAFE</text>
  <text x="38" y="132" fill="#30221d" font-family="Georgia, serif" font-size="30">Our Menu</text>
  <text x="40" y="151" fill="#765e4c" font-family="Arial, Helvetica, sans-serif" font-size="9.5">Coffee, food &amp; drinks · Kopi, makanan &amp; minuman</text>
  <image x="970" y="19" width="120" height="120" href="${qrData}" xlink:href="${qrData}" preserveAspectRatio="xMidYMid meet"/>
  <text x="1030" y="155" fill="#30221d" font-family="Arial, Helvetica, sans-serif" font-size="6.5" font-weight="700" letter-spacing=".5" text-anchor="middle">SCAN MENU · PINDAI MENU</text>
  <path d="M36 158h1051" stroke="#c99a70" stroke-width="1.4"/>
  ${posterParts.join("\n  ")}
  <path d="M36 764h1051" stroke="#cdbca9" stroke-width="1"/>
  <text x="38" y="780" fill="#765e4c" font-family="Arial, Helvetica, sans-serif" font-size="7.5">Pindai QR untuk menu digital · Scan the QR for the digital menu</text>
  <text x="1086" y="780" fill="#765e4c" font-family="Arial, Helvetica, sans-serif" font-size="7.5" text-anchor="end">${escapeXml(menuUrl.host + menuUrl.pathname)}</text>
</svg>`;

await writeFile(resolve(publicDirectory, "menu-poster.svg"), posterSvg, "utf8");
console.log(`Generated bilingual A4 menu poster and QR for ${menuUrl.href}`);

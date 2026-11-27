/**
 * Badge de la Conférence des Leaders, dessiné dans le navigateur :
 * nom, titre, provenance, QR code d'accès et numéro d'inscription.
 * Exportable en PNG ou en PDF (une page, sans librairie).
 */

export interface LeadersBadgeData {
  firstName: string;
  lastName: string;
  title?: string;
  city?: string;
  country?: string;
  registrationNumber: string;
  /** QR code renvoyé par l'API (data URL PNG). */
  qrCode: string;
}

export interface LeadersBadgeEvent {
  organizer: string;
  name: string;
  theme: string;
  headerDate: string;
  venue: string;
  city: string;
  scheduleLine: string;
  speaker: string;
}

/** Dimensions logiques du badge ; le canvas est rendu en x2 pour l'impression. */
const W = 900;
const H = 1400;
const SCALE = 2;

// Couleurs de l'affiche : ciel orange, rouge braise, brun foncé, titres crème.
const CREAM = "#fbefd5";
const GOLD = "#f8b43c";
const GOLD_LIGHT = "#fcd27d";
const RED = "#d7261e";
const WHITE = "#ffffff";
const MUTED = "#f3cfb4";
const FONT = "system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Texte centré avec espacement des lettres (indépendant du support de ctx.letterSpacing). */
function spacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  spacing: number,
) {
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y);
    x += widths[i] + spacing;
  });
  ctx.textAlign = "center";
}

/** Coupe le texte en lignes de largeur max (mots entiers). */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Écrit le nom en gros : on réduit la police jusqu'à tenir sur 2 lignes max.
 * Renvoie la position verticale sous le bloc.
 */
function drawName(ctx: CanvasRenderingContext2D, name: string, y: number): number {
  const maxWidth = W - 100;
  let size = 68;
  let lines: string[] = [];
  for (; size >= 36; size -= 2) {
    ctx.font = `800 ${size}px ${FONT}`;
    lines = wrap(ctx, name, maxWidth);
    if (lines.length <= 2 && lines.every((l) => ctx.measureText(l).width <= maxWidth)) {
      break;
    }
  }
  ctx.fillStyle = WHITE;
  const lineHeight = size * 1.15;
  lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, W / 2, y + i * lineHeight));
  return y + (Math.min(lines.length, 2) - 1) * lineHeight;
}

export function formatProvenance(country?: string, city?: string): string {
  return [country, city]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join(" - ")
    .toUpperCase();
}

export async function renderLeadersBadge(
  data: LeadersBadgeData,
  event: LeadersBadgeEvent,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible");
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  // Fond : dégradé de l'affiche (orange en haut, brun foncé en bas)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#e8721c");
  bg.addColorStop(0.28, "#b8321a");
  bg.addColorStop(0.6, "#6e1712");
  bg.addColorStop(1, "#2a0705");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // Halo lumineux en haut, comme le soleil de l'affiche
  const glow = ctx.createRadialGradient(W * 0.7, 60, 10, W * 0.7, 60, 520);
  glow.addColorStop(0, "rgba(255,214,120,0.55)");
  glow.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // En-tête
  ctx.fillStyle = CREAM;
  ctx.font = `600 22px ${FONT}`;
  spacedText(ctx, event.organizer.toUpperCase(), W / 2, 100, 5);

  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(event.name, W / 2, 182);

  ctx.font = `600 22px ${FONT}`;
  spacedText(ctx, event.headerDate.toUpperCase(), W / 2, 236, 7);

  // Thème dans un bandeau rouge, comme sur l'affiche
  ctx.font = `800 24px ${FONT}`;
  const themeText = event.theme.toUpperCase();
  const bandW = Math.min(W - 80, ctx.measureText(themeText).width + 70);
  ctx.fillStyle = RED;
  ctx.fillRect((W - bandW) / 2, 258, bandW, 50);
  ctx.fillStyle = WHITE;
  ctx.fillText(themeText, W / 2, 292);

  // Participant
  ctx.fillStyle = GOLD_LIGHT;
  ctx.font = `600 22px ${FONT}`;
  spacedText(ctx, "PARTICIPANT", W / 2, 370, 7);

  const fullName = `${data.lastName} ${data.firstName}`.trim().toUpperCase();
  let y = drawName(ctx, fullName, 455);

  if (data.title) {
    y += 70;
    ctx.fillStyle = CREAM;
    ctx.font = `400 34px ${FONT}`;
    ctx.fillText(data.title, W / 2, y);
  }

  const provenance = formatProvenance(data.country, data.city);
  if (provenance) {
    y += 52;
    ctx.fillStyle = MUTED;
    ctx.font = `400 28px ${FONT}`;
    ctx.fillText(provenance, W / 2, y);
  }

  // QR code sur fond blanc
  const qrBox = 380;
  const qrX = (W - qrBox) / 2;
  const qrY = Math.max(y + 50, 640);
  ctx.fillStyle = WHITE;
  ctx.fillRect(qrX, qrY, qrBox, qrBox);
  const qr = await loadImage(data.qrCode);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, qrX + 16, qrY + 16, qrBox - 32, qrBox - 32);
  ctx.imageSmoothingEnabled = true;

  ctx.fillStyle = GOLD_LIGHT;
  ctx.font = `500 28px ${FONT}`;
  spacedText(ctx, data.registrationNumber, W / 2, qrY + qrBox + 60, 5);

  // Pied : lieu et horaire
  const footerY = Math.max(qrY + qrBox + 110, 1140);
  ctx.strokeStyle = "rgba(251,239,213,0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, footerY);
  ctx.lineTo(W, footerY);
  ctx.stroke();

  ctx.fillStyle = GOLD;
  ctx.font = `700 28px ${FONT}`;
  spacedText(ctx, event.venue, W / 2, footerY + 62, 2);

  ctx.fillStyle = MUTED;
  ctx.font = `400 25px ${FONT}`;
  ctx.fillText(event.city, W / 2, footerY + 104);
  ctx.fillText(event.scheduleLine, W / 2, footerY + 146);
  ctx.font = `italic 400 23px ${FONT}`;
  ctx.fillText(`Orateur : ${event.speaker}`, W / 2, footerY + 188);

  return canvas;
}

function base64ToBytes(base64: string): Uint8Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/** PDF d'une page contenant le badge en image JPEG, au format 11,4 × 17,8 cm. */
export function badgeCanvasToPdf(canvas: HTMLCanvasElement): Blob {
  const jpeg = base64ToBytes(canvas.toDataURL("image/jpeg", 0.95).split(",")[1]);
  const pageW = 324; // points (1 pt = 1/72 po)
  const pageH = Math.round((pageW * canvas.height) / canvas.width);

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? enc.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: string) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${body}\nendobj\n`);
  };

  const content = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;

  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  );
  offsets[4] = length;
  push(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  push(jpeg);
  push("\nendstream\nendobj\n");
  object(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);

  const xrefStart = length;
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  for (let id = 1; id <= 5; id++) {
    xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  push(xref);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

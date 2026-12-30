// Builds one PDF out of a list of row attachments (PDFs and images), in the browser.
// Page 1+ is an Arabic index (rendered on a canvas, since pdf-lib cannot shape Arabic text);
// then every attachment in order, each page placed on A4 under a small numbered banner.
import { PDFDocument, degrees } from "pdf-lib";
import { getSignedUrls } from "./attachments";
import { createClient } from "./supabase/client";

const A4 = [595.28, 841.89];
const MARGIN = 24;
const BANNER = 26; // pt
const ROWS_PER_INDEX_PAGE = 22;

function pageFont() {
  // The page's own (Arabic-capable) font, resolved from the self-hosted fonts.
  const fam = getComputedStyle(document.body).fontFamily || "sans-serif";
  return fam;
}

async function canvasToPng(canvas) {
  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

// A strip of RTL text as a PNG, used as the banner on top of each attachment page.
async function bannerPng(text, widthPt) {
  const scale = 3;
  const c = document.createElement("canvas");
  c.width = Math.round(widthPt * scale);
  c.height = Math.round(BANNER * scale);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#24272d";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#e99631";
  ctx.fillRect(c.width - 6 * scale, 0, 6 * scale, c.height);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${11 * scale}px ${pageFont()}`;
  ctx.fillText(text, c.width - 14 * scale, c.height / 2 + scale);
  return canvasToPng(c);
}

// One index page (A4) listing rows [{ n, cells:[...], page }].
async function indexPagePng({ title, subtitle, columns, rows, pageNo, pageCount }) {
  const scale = 2.5;
  const W = A4[0] * scale, H = A4[1] * scale;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const font = pageFont();
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
  ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
  const px = (pt) => pt * scale;
  const right = W - px(40);
  let y = px(60);
  ctx.fillStyle = "#24272d"; ctx.font = `800 ${px(18)}px ${font}`;
  ctx.fillText("شركة قمة الحضارة للمقاولات", right, y);
  y += px(24);
  ctx.font = `700 ${px(14)}px ${font}`;
  ctx.fillText(title, right, y);
  y += px(18);
  ctx.fillStyle = "#757b83"; ctx.font = `400 ${px(10)}px ${font}`;
  ctx.fillText(subtitle, right, y);
  y += px(10);
  ctx.fillStyle = "#24272d"; ctx.fillRect(px(40), y, W - px(80), px(2));
  y += px(26);

  // columns: [{ label, width (fraction) }], drawn right-to-left
  const tableW = W - px(80);
  const xs = [];
  const ws = [];
  let x = right;
  for (const col of columns) { xs.push(x); ws.push(col.width * tableW - px(10)); x -= col.width * tableW; }
  ctx.fillStyle = "#f4f5f6"; ctx.fillRect(px(40), y - px(14), tableW, px(20));
  ctx.fillStyle = "#565c63"; ctx.font = `700 ${px(9.5)}px ${font}`;
  columns.forEach((col, i) => ctx.fillText(col.label, xs[i] - px(6), y));
  y += px(8);
  ctx.font = `400 ${px(10)}px ${font}`;
  for (const r of rows) {
    y += px(24);
    ctx.fillStyle = "#d9dce0"; ctx.fillRect(px(40), y + px(8), tableW, px(0.8));
    r.cells.forEach((cell, i) => {
      ctx.fillStyle = i === 0 ? "#24272d" : r.missing && i === r.cells.length - 1 ? "#9ca1a8" : "#2b2e33";
      ctx.font = `${i === 0 || i === r.cells.length - 1 ? 700 : 400} ${px(10)}px ${font}`;
      ctx.fillText(String(cell), xs[i] - px(6), y, ws[i]);
    });
  }
  ctx.fillStyle = "#9ca1a8"; ctx.font = `400 ${px(9)}px ${font}`;
  ctx.textAlign = "center";
  ctx.fillText(`صفحة الفهرس ${pageNo} من ${pageCount}`, W / 2, H - px(30));
  return canvasToPng(c);
}

// Message page for an attachment that could not be merged (protected PDF, Excel, HEIC…).
async function notePagePng(lines) {
  const scale = 2;
  const W = A4[0] * scale, H = A4[1] * scale;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
  ctx.direction = "rtl"; ctx.textAlign = "center";
  ctx.fillStyle = "#565c63";
  lines.forEach((l, i) => {
    ctx.font = `${i === 0 ? 700 : 400} ${(i === 0 ? 16 : 12) * scale}px ${pageFont()}`;
    ctx.fillText(l, W / 2, H / 2 - 30 * scale + i * 26 * scale);
  });
  return canvasToPng(c);
}

// Any browser-readable image → JPEG/PNG bytes pdf-lib can embed (HEIC etc. will throw).
async function imageToEmbeddable(bytes, mime) {
  if (mime === "image/jpeg" || mime === "image/png") return { bytes, kind: mime === "image/png" ? "png" : "jpg" };
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: "jpg" };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function sniff(bytes, path) {
  const b = bytes;
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "application/pdf";
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50) return "image/png";
  const ext = (path.split(".").pop() || "").toLowerCase();
  return { gif: "image/gif", webp: "image/webp", bmp: "image/bmp", heic: "image/heic", heif: "image/heif" }[ext] || "application/octet-stream";
}

// items: [{ label: "ملف 3", cells: [...index cells after the number], path }]
export async function buildMergedPdf({ title, subtitle, columns, items, onProgress }) {
  // Make sure the Arabic font is loaded before drawing text on canvases.
  try { await Promise.all(["400", "700", "800"].map((w) => document.fonts.load(`${w} 12px ${pageFont()}`, "عربي"))); } catch { /* fall back to system font */ }
  const withFile = items.filter((i) => i.path);
  const urls = await getSignedUrls(createClient(), withFile.map((i) => i.path));

  // 1) Load every attachment first, so the index can show where each one starts.
  const parts = [];
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    onProgress?.(k + 1, items.length);
    if (!it.path) { parts.push({ it, kind: "none" }); continue; }
    try {
      const res = await fetch(urls[it.path]);
      if (!res.ok) throw new Error(String(res.status));
      const bytes = new Uint8Array(await res.arrayBuffer());
      const mime = sniff(bytes, it.path);
      if (mime === "application/pdf") {
        const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
        parts.push({ it, kind: "pdf", src, pages: src.getPageCount() });
      } else if (mime.startsWith("image/")) {
        parts.push({ it, kind: "img", img: await imageToEmbeddable(bytes, mime), pages: 1 });
      } else {
        parts.push({ it, kind: "note", pages: 1, why: "نوع الملف لا يمكن دمجه (مثل Excel أو أوتوكاد)" });
      }
    } catch {
      parts.push({ it, kind: "note", pages: 1, why: "تعذّر فتح الملف (قد يكون محميًا بكلمة مرور أو تالفًا)" });
    }
  }

  const indexPages = Math.max(1, Math.ceil(items.length / ROWS_PER_INDEX_PAGE));
  let next = indexPages + 1;
  const rows = parts.map((p, k) => {
    const start = p.kind === "none" ? null : next;
    if (p.kind !== "none") next += p.pages;
    return { cells: [k + 1, ...p.it.cells, start ? String(start) : "بدون مرفق"], missing: !start };
  });

  // 2) Assemble.
  const out = await PDFDocument.create();
  out.setTitle(title);
  out.setCreator("بوابة قمة الحضارة");
  for (let pg = 0; pg < indexPages; pg++) {
    const png = await out.embedPng(await indexPagePng({
      title, subtitle, columns, rows: rows.slice(pg * ROWS_PER_INDEX_PAGE, (pg + 1) * ROWS_PER_INDEX_PAGE), pageNo: pg + 1, pageCount: indexPages,
    }));
    out.addPage(A4).drawImage(png, { x: 0, y: 0, width: A4[0], height: A4[1] });
  }

  const total = parts.filter((p) => p.kind !== "none").length;
  for (let k = 0; k < parts.length; k++) {
    const p = parts[k];
    if (p.kind === "none") continue;
    const bannerText = `مرفق ${k + 1} من ${items.length} — ${p.it.label}`;
    const banner = await out.embedPng(await bannerPng(bannerText, A4[0] - 2 * MARGIN));
    const frame = { x: MARGIN, y: MARGIN, w: A4[0] - 2 * MARGIN, h: A4[1] - 2 * MARGIN - BANNER - 6 };
    const newPage = () => {
      const page = out.addPage(A4);
      page.drawImage(banner, { x: MARGIN, y: A4[1] - MARGIN - BANNER, width: A4[0] - 2 * MARGIN, height: BANNER });
      return page;
    };
    const fit = (w, h) => {
      const s = Math.min(frame.w / w, frame.h / h, 1.5);
      return { width: w * s, height: h * s, x: frame.x + (frame.w - w * s) / 2, y: frame.y + (frame.h - h * s) / 2 };
    };

    if (p.kind === "pdf") {
      const embedded = await out.embedPdf(p.src, p.src.getPageIndices());
      p.src.getPages().forEach((srcPage, i) => {
        const ep = embedded[i];
        const rot = ((srcPage.getRotation().angle % 360) + 360) % 360;
        const sideways = rot === 90 || rot === 270;
        const box = fit(sideways ? ep.height : ep.width, sideways ? ep.width : ep.height);
        const page = newPage();
        if (!rot) page.drawPage(ep, box);
        else {
          // honour the source page's /Rotate by rotating the drawn page around the box
          const map = {
            90: { x: box.x, y: box.y + box.height, rotate: degrees(-90) },
            180: { x: box.x + box.width, y: box.y + box.height, rotate: degrees(180) },
            270: { x: box.x + box.width, y: box.y, rotate: degrees(90) },
          }[rot];
          page.drawPage(ep, { ...map, width: sideways ? box.height : box.width, height: sideways ? box.width : box.height });
        }
      });
    } else if (p.kind === "img") {
      const img = p.img.kind === "png" ? await out.embedPng(p.img.bytes) : await out.embedJpg(p.img.bytes);
      newPage().drawImage(img, fit(img.width, img.height));
    } else {
      const note = await out.embedPng(await notePagePng([`المرفق رقم ${k + 1}: ${p.it.label}`, p.why, "نزّل الملف ده لوحده من الجدول."]));
      newPage().drawImage(note, { x: frame.x, y: frame.y, width: frame.w, height: frame.h });
    }
  }

  return { bytes: await out.save(), attached: total, missing: items.length - total };
}

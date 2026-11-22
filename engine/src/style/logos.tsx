// v7 BRAND LOGO SYSTEM: crisp vector company logos (Canvas 2D paths + live Inter text, never raster downloads)
// and 3D brand props (LogoBanner, NameCard, LogoHardHat, LogoBadge, LogoScreen, BrandTicker).
// Registry rule (rules/CASTING.md): a company mentioned in a script that is missing from BRANDS gets added here
// (vector geometry + official colours + aliases), committed and pushed, so every future video can reuse it.
// Logos render into cached offscreen bitmaps (key = brand|variant|tone|size|font epoch), so puppets can wear them
// every frame for free. Wrap any composition that shows logos in <BrandFonts> so the typefaces are loaded first.
// Self-contained on purpose (only ./toon at runtime): puppet.ts imports drawLogo from here without an import cycle.
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { delayRender, continueRender } from "remotion";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Box, Cyl, CanvasPlane, INK } from "./toon";
import type { Look } from "./puppet";

type V3 = [number, number, number];
type Ctx = CanvasRenderingContext2D;
export type LogoVariant = "full" | "mark" | "word";
// color = official colours for light backgrounds · colorDark = official colours for dark backgrounds · white / black = mono
export type LogoTone = "color" | "colorDark" | "white" | "black";
type Part = { w: number; draw: (c: Ctx) => void }; // drawn in a box w x 100 units, origin top-left
export type Brand = {
  id: string; name: string; aliases: string[]; ticker?: string;
  primary: string; light: string; dark: string; // signature colour · light background · dark background
  hat: { color: string; tone: LogoTone; variant: LogoVariant }; // how the logo sits on a wearable hard hat / cap
  parts: (c: Ctx, v: LogoVariant, tone: LogoTone) => Part;
  verified: string; // what the geometry/colours were checked against
};

/* ------------------------------------------------------------------ drawing helpers ------------------------------------------------------------------ */
const ink = (tone: LogoTone, onLight: string, onDark: string) => (tone === "white" ? "#ffffff" : tone === "black" ? "#000000" : tone === "colorDark" ? onDark : onLight);
const col = (tone: LogoTone, c: string) => (tone === "white" ? "#ffffff" : tone === "black" ? "#000000" : c);
const font = (wt: number, size: number) => `${wt} ${size}px Inter, Arial, sans-serif`;
const CAP = 0.727; // Inter cap height / em
type TextOpt = { wt: number; size?: number; sp?: number; sx?: number; color: string | string[]; dy?: number };
// text in a 100-unit box with the caps vertically centred; one colour (kerned, letterSpacing) or one colour per letter
function text(c: Ctx, s: string, o: TextOpt): Part {
  const size = o.size ?? 100, sp = o.sp ?? 0, sx = o.sx ?? 1, multi = Array.isArray(o.color);
  c.save(); c.font = font(o.wt, size);
  const ws = [...s].map((ch) => c.measureText(ch).width), whole = c.measureText(s).width;
  c.restore();
  const w = ((multi ? ws.reduce((a, b) => a + b, 0) : whole) + sp * (s.length - 1)) * sx;
  return { w, draw: (g) => {
    g.save(); g.font = font(o.wt, size); g.textBaseline = "alphabetic"; g.textAlign = "left"; g.scale(sx, 1);
    const base = 50 + (CAP * size) / 2 + (o.dy ?? 0);
    if (!multi) { g.fillStyle = o.color as string; if (sp) { let x = 0; [...s].forEach((ch, i) => { g.fillText(ch, x, base); x += ws[i] + sp; }); } else g.fillText(s, 0, base); }
    else { let x = 0; [...s].forEach((ch, i) => { g.fillStyle = (o.color as string[])[i % (o.color as string[]).length]; g.fillText(ch, x, base); x += ws[i] + sp; }); }
    g.restore();
  } };
}
const shape = (w: number, draw: (g: Ctx) => void): Part => ({ w, draw });
const row = (parts: Part[], gap: number): Part => ({ w: parts.reduce((a, p) => a + p.w, 0) + gap * (parts.length - 1), draw: (g) => { g.save(); for (const p of parts) { p.draw(g); g.translate(p.w + gap, 0); } g.restore(); } });
const scale = (p: Part, k: number, dy = 0): Part => ({ w: p.w * k, draw: (g) => { g.save(); g.translate(0, 50 - 50 * k + dy); g.scale(k, k); p.draw(g); g.restore(); } });
const poly = (g: Ctx, pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const cut = (g: Ctx, fn: () => void) => { g.save(); g.globalCompositeOperation = "destination-out"; fn(); g.restore(); };
const pick = (v: LogoVariant, full: () => Part, mark: () => Part, word: () => Part) => (v === "mark" ? mark() : v === "word" ? word() : full());

/* ------------------------------------------------------------------ the brands ------------------------------------------------------------------ */
// NVIDIA: green box with the eye (the eye is negative space inside the box, green outside it) + extended bold caps.
const nvEye = (tone: LogoTone) => shape(150, (g) => {
  const G = col(tone, "#76B900");
  const lens = () => { g.beginPath(); g.moveTo(2, 52); g.bezierCurveTo(30, 6, 96, 4, 128, 46); g.bezierCurveTo(96, 96, 30, 98, 2, 52); g.closePath(); };
  const spiral = () => { g.beginPath(); for (let i = 0; i <= 90; i++) { const u = i / 90, th = -0.5 + u * Math.PI * 2.4, r = 38 - u * 30; const x = 68 + Math.cos(th) * r * 1.08, y = 52 + Math.sin(th) * r * 0.86; i ? g.lineTo(x, y) : g.moveTo(x, y); } };
  const inBox = () => { g.beginPath(); g.rect(46, 0, 104, 100); g.clip(); }, outBox = () => { g.beginPath(); g.rect(0, 0, 46, 100); g.clip(); };
  g.save();
  g.fillStyle = G; g.fillRect(46, 0, 104, 100);
  g.save(); inBox(); cut(g, () => { lens(); g.fill(); }); g.restore();
  g.save(); outBox(); g.fillStyle = G; lens(); g.fill(); g.restore();
  g.save(); lens(); g.clip(); g.lineWidth = 10; g.lineCap = "round";
  g.save(); inBox(); g.strokeStyle = G; spiral(); g.stroke(); g.fillStyle = G; g.beginPath(); g.arc(71, 50, 9, 0, Math.PI * 2); g.fill(); g.restore();
  g.save(); outBox(); cut(g, () => { spiral(); g.stroke(); }); g.restore();
  g.restore(); g.restore();
});
const NVIDIA: Brand = {
  id: "nvidia", name: "NVIDIA", aliases: ["nvidia", "nvda", "geforce"], ticker: "NVDA", primary: "#76B900", light: "#ffffff", dark: "#0b0d0a",
  hat: { color: "#121316", tone: "colorDark", variant: "full" },
  parts: (c, v, tone) => { const word = () => text(c, "NVIDIA", { wt: 800, sp: 5, sx: 1.12, color: ink(tone, "#000000", "#ffffff") }); return pick(v, () => row([nvEye(tone), scale(word(), 0.62)], 20), () => nvEye(tone), word); },
  verified: "NVIDIA green #76B900, eye-in-box mark left of the caps wordmark (brand guidelines, from knowledge 2026)",
};

// Anthropic: "ANTHROP\C" wordmark (the I is a backslash), near-black on ivory; mark = "A\" monogram.
const anthWord = (c: Ctx, tone: LogoTone, left: string, right: string) => {
  const color = ink(tone, "#141413", "#F0EEE6"), sp = 9;
  const L = text(c, left, { wt: 500, sp, color }), R = right ? text(c, right, { wt: 500, sp, color }) : null;
  const top = 50 - (CAP * 100) / 2, bot = 50 + (CAP * 100) / 2;
  return shape(L.w + sp + 34 + (R ? sp + R.w : 0), (g) => {
    L.draw(g); g.save(); g.translate(L.w + sp, 0); g.fillStyle = color; poly(g, [[0, top], [11.5, top], [34, bot], [22.5, bot]]); g.fill(); g.restore();
    if (R) { g.save(); g.translate(L.w + sp + 34 + sp, 0); R.draw(g); g.restore(); }
  });
};
const ANTHROPIC: Brand = {
  id: "anthropic", name: "Anthropic", aliases: ["anthropic", "claude"], primary: "#D97757", light: "#F0EEE6", dark: "#141413",
  hat: { color: "#D97757", tone: "black", variant: "word" },
  parts: (c, v, tone) => pick(v, () => anthWord(c, tone, "ANTHROP", "C"), () => anthWord(c, tone, "A", ""), () => anthWord(c, tone, "ANTHROP", "C")),
  verified: "ANTHROP\\C wordmark, #141413 on ivory #F0EEE6, clay accent #D97757 (anthropic.com, from knowledge 2026)",
};

// Meta: blue gradient infinity ribbon + "Meta" wordmark in #1C2B33.
const metaMark = (tone: LogoTone) => shape(164, (g) => {
  const A = 72, B = 84, cx = 82, cy = 50;
  g.save(); g.lineWidth = 17; g.lineJoin = "round";
  if (tone === "color" || tone === "colorDark") { const gr = g.createLinearGradient(0, 100, 164, 0); gr.addColorStop(0, "#0064E0"); gr.addColorStop(0.5, "#0072EC"); gr.addColorStop(1, "#0082FB"); g.strokeStyle = gr; } else g.strokeStyle = col(tone, "#0081FB");
  g.beginPath(); for (let i = 0; i <= 240; i++) { const t = (i / 240) * Math.PI * 2, s = Math.sin(t); const x = cx + A * s * (s > 0 ? 1.06 : 0.94), y = cy - (B / 2) * Math.sin(2 * t) * (1 - 0.12 * Math.cos(t) ** 4); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.stroke(); g.restore();
});
const META: Brand = {
  id: "meta", name: "Meta", aliases: ["meta", "facebook", "instagram", "whatsapp", "meta platforms"], ticker: "META", primary: "#0866FF", light: "#ffffff", dark: "#0a1a33",
  hat: { color: "#0866FF", tone: "white", variant: "full" },
  parts: (c, v, tone) => { const word = () => text(c, "Meta", { wt: 500, color: ink(tone, "#1C2B33", "#ffffff") }); return pick(v, () => row([metaMark(tone), scale(word(), 0.84)], 14), () => metaMark(tone), word); },
  verified: "Meta blue #0064E0 -> #0082FB infinity mark + Meta wordmark #1C2B33 (meta brand page, from knowledge 2026)",
};

// OpenAI: six rounded links woven around a hexagonal hole (the "blossom") + "OpenAI" wordmark.
const oaMark = (tone: LogoTone) => shape(100, (g) => {
  const C = ink(tone, "#000000", "#ffffff"), R = 46, h0 = 0.2 * R, wc = 0.44 * R, lw = 0.115 * R;
  const link = (i: number) => { g.save(); g.translate(50, 50); g.rotate((i * Math.PI) / 3); g.beginPath(); g.roundRect(-0.36 * R, -h0 - wc, 1.22 * R, wc, wc / 2); g.restore(); };
  const lay = (i: number) => { cut(g, () => { g.lineWidth = lw + 0.1 * R; link(i); g.stroke(); }); g.strokeStyle = C; g.lineWidth = lw; link(i); g.stroke(); };
  g.save(); for (let i = 0; i < 6; i++) lay(i);
  // weave the last crossing: put link 0 back over link 5 on one side only
  g.save(); g.translate(50, 50); g.beginPath(); g.rect(-0.45 * R, -R, 0.6 * R, R); g.translate(-50, -50); g.clip(); lay(0); g.restore();
  g.restore();
});
const OPENAI: Brand = {
  id: "openai", name: "OpenAI", aliases: ["openai", "open ai", "chatgpt", "gpt"], primary: "#10A37F", light: "#ffffff", dark: "#0d0d0d",
  hat: { color: "#141519", tone: "white", variant: "full" },
  parts: (c, v, tone) => { const word = () => text(c, "OpenAI", { wt: 600, sp: -1, color: ink(tone, "#000000", "#ffffff") }); return pick(v, () => row([oaMark(tone), scale(word(), 0.8)], 16), () => oaMark(tone), word); },
  verified: "black/white hexagonal blossom mark + OpenAI wordmark (openai.com brand, from knowledge 2026)",
};

// Google: four-colour wordmark; mark = the four-colour G.
const GC = ["#4285F4", "#EA4335", "#FBBC05", "#4285F4", "#34A853", "#EA4335"];
const gMark = (tone: LogoTone) => shape(100, (g) => {
  const mono = tone === "white" || tone === "black", m = col(tone, "#000");
  g.save(); g.lineWidth = 21; g.lineCap = "butt";
  const arc = (a0: number, a1: number, color: string) => { g.strokeStyle = mono ? m : color; g.beginPath(); g.arc(50, 50, 37, (a0 * Math.PI) / 180, (a1 * Math.PI) / 180); g.stroke(); };
  arc(-1, 48, "#4285F4"); arc(48, 140, "#34A853"); arc(140, 214, "#FBBC05"); arc(214, 318, "#EA4335");
  g.fillStyle = mono ? m : "#4285F4"; g.fillRect(51, 40, 46.5, 20.5);
  g.restore();
});
const GOOGLE: Brand = {
  id: "google", name: "Google", aliases: ["google", "alphabet", "gemini", "youtube", "deepmind"], ticker: "GOOGL", primary: "#4285F4", light: "#ffffff", dark: "#202124",
  hat: { color: "#ffffff", tone: "color", variant: "word" },
  parts: (c, v, tone) => { const word = () => text(c, "Google", { wt: 500, sp: -1, color: tone === "white" || tone === "black" ? col(tone, "#000") : GC }); return pick(v, word, () => gMark(tone), word); },
  verified: "Google blue #4285F4 red #EA4335 yellow #FBBC05 green #34A853 letter order G-o-o-g-l-e (brand guidelines, from knowledge 2026)",
};

// Microsoft: 2x2 squares + grey wordmark.
const msMark = (tone: LogoTone) => shape(100, (g) => {
  const q: [number, number, string][] = [[0, 0, "#F25022"], [53, 0, "#7FBA00"], [0, 53, "#00A4EF"], [53, 53, "#FFB900"]];
  for (const [x, y, c] of q) { g.fillStyle = col(tone, c); g.fillRect(x, y, 47, 47); }
});
const MICROSOFT: Brand = {
  id: "microsoft", name: "Microsoft", aliases: ["microsoft", "msft", "azure", "copilot", "windows", "xbox"], ticker: "MSFT", primary: "#00A4EF", light: "#ffffff", dark: "#1b1b1b",
  hat: { color: "#ffffff", tone: "color", variant: "full" },
  parts: (c, v, tone) => { const word = () => text(c, "Microsoft", { wt: 600, sp: -1, color: ink(tone, "#737373", "#ffffff") }); return pick(v, () => row([msMark(tone), scale(word(), 0.86)], 22), () => msMark(tone), word); },
  verified: "Microsoft squares #F25022 #7FBA00 #00A4EF #FFB900, wordmark grey #737373 (brand guidelines, from knowledge 2026)",
};

// AMD: geometric AMD letters (A without crossbar) + the arrow (cut-corner L with a nested square-cut piece).
const amdWord = (tone: LogoTone) => shape(268 * 0.72, (g) => {
  g.save(); g.translate(0, 14); g.scale(0.72, 0.72); g.fillStyle = ink(tone, "#000000", "#ffffff");
  poly(g, [[0, 100], [29, 0], [53, 0], [82, 100], [60, 100], [41, 31], [22, 100]]); g.fill();
  poly(g, [[92, 100], [92, 0], [114, 0], [132, 52], [150, 0], [172, 0], [172, 100], [152, 100], [152, 40], [137, 82], [127, 82], [112, 40], [112, 100]]); g.fill();
  g.beginPath(); g.moveTo(182, 0); g.lineTo(226, 0); g.bezierCurveTo(258, 0, 268, 24, 268, 50); g.bezierCurveTo(268, 76, 258, 100, 226, 100); g.lineTo(182, 100); g.closePath();
  g.moveTo(203, 20); g.lineTo(225, 20); g.bezierCurveTo(240, 20, 246, 33, 246, 50); g.bezierCurveTo(246, 67, 240, 80, 225, 80); g.lineTo(203, 80); g.closePath(); g.fill("evenodd");
  g.restore();
});
const amdArrow = (tone: LogoTone) => shape(100, (g) => {
  g.fillStyle = ink(tone, "#000000", "#ffffff");
  poly(g, [[0, 0], [100, 0], [100, 100], [72, 72], [72, 28], [28, 28]]); g.fill();
  poly(g, [[26, 42], [58, 42], [58, 74], [40, 74], [26, 60]]); g.fill();
});
const AMD: Brand = {
  id: "amd", name: "AMD", aliases: ["amd", "advanced micro devices", "radeon", "ryzen"], ticker: "AMD", primary: "#ED1C24", light: "#ffffff", dark: "#000000",
  hat: { color: "#ED1C24", tone: "white", variant: "full" },
  parts: (_c, v, tone) => pick(v, () => row([amdWord(tone), scale(amdArrow(tone), 0.72)], 20), () => amdArrow(tone), () => amdWord(tone)),
  verified: "black AMD letters + arrow mark, accent red #ED1C24 (amd.com brand, from knowledge 2026)",
};

// X (formerly Twitter): double-struck X glyph; full = black rounded app tile.
const xGlyph = (g: Ctx, color: string, hole: string | null) => {
  g.fillStyle = color; poly(g, [[20, 20], [41, 20], [80, 80], [59, 80]]); g.fill();
  if (hole) { g.fillStyle = hole; poly(g, [[29, 25], [37, 25], [71, 75], [63, 75]]); g.fill(); } else cut(g, () => { poly(g, [[29, 25], [37, 25], [71, 75], [63, 75]]); g.fill(); });
  g.fillStyle = color; poly(g, [[73, 20], [80, 20], [55, 47], [51, 42]]); g.fill(); poly(g, [[46, 55], [50, 60], [27, 80], [20, 80]]); g.fill();
};
const X_BRAND: Brand = {
  id: "x", name: "X", aliases: ["x", "twitter", "x corp", "xAI", "grok"], primary: "#000000", light: "#ffffff", dark: "#000000",
  hat: { color: "#101114", tone: "white", variant: "mark" },
  parts: (_c, v, tone) => pick(v,
    () => shape(100, (g) => { g.fillStyle = tone === "white" ? "#ffffff" : "#000000"; g.beginPath(); g.roundRect(0, 0, 100, 100, 20); g.fill(); xGlyph(g, tone === "white" ? "#000000" : "#ffffff", tone === "white" ? "#ffffff" : "#000000"); }),
    () => shape(100, (g) => xGlyph(g, ink(tone, "#000000", "#ffffff"), null)),
    () => shape(100, (g) => xGlyph(g, ink(tone, "#000000", "#ffffff"), null))),
  verified: "X glyph with hollow descending stroke, black/white only (x.com brand, from knowledge 2026)",
};

// Apple: bitten apple + leaf.
const appleMark = (tone: LogoTone) => shape(84, (g) => {
  g.save(); g.translate(-8, 0); g.fillStyle = ink(tone, "#1d1d1f", "#f5f5f7");
  g.beginPath(); g.moveTo(50, 29);
  g.bezierCurveTo(57, 24, 76, 20, 86, 33); g.bezierCurveTo(92, 41, 93, 60, 87, 74); g.bezierCurveTo(82, 86, 74, 98, 65, 97);
  g.bezierCurveTo(59, 96, 56, 93, 50, 93); g.bezierCurveTo(44, 93, 41, 96, 35, 97); g.bezierCurveTo(26, 98, 17, 86, 12, 74);
  g.bezierCurveTo(6, 60, 7, 41, 14, 33); g.bezierCurveTo(24, 20, 43, 24, 50, 29); g.closePath(); g.fill();
  cut(g, () => { g.beginPath(); g.arc(98, 50, 15, 0, Math.PI * 2); g.fill(); });
  g.beginPath(); g.moveTo(50, 23); g.quadraticCurveTo(49, 5, 67, 2); g.quadraticCurveTo(68, 19, 50, 23); g.closePath(); g.fill();
  g.restore();
});
const APPLE: Brand = {
  id: "apple", name: "Apple", aliases: ["apple", "aapl", "iphone", "macbook"], ticker: "AAPL", primary: "#1d1d1f", light: "#ffffff", dark: "#000000",
  hat: { color: "#f5f5f7", tone: "color", variant: "mark" },
  parts: (c, v, tone) => { const word = () => text(c, "Apple", { wt: 600, color: ink(tone, "#1d1d1f", "#f5f5f7") }); return pick(v, () => appleMark(tone), () => appleMark(tone), word); },
  verified: "monochrome bitten apple with leaf (apple.com, from knowledge 2026)",
};

// Amazon: bold lowercase wordmark + orange smile arrow a -> z.
const amazonWord = (c: Ctx, tone: LogoTone, label = "amazon") => {
  const T = text(c, label, { wt: 800, size: 88, sp: -2, color: ink(tone, "#000000", "#ffffff"), dy: -12 });
  return shape(T.w, (g) => {
    T.draw(g); const W = T.w, a = label.length === 1 ? 0.05 : 0.07, b = label.length === 1 ? 0.95 : 0.7;
    g.save(); g.strokeStyle = col(tone, "#FF9900"); g.fillStyle = col(tone, "#FF9900"); g.lineWidth = 8.5; g.lineCap = "round";
    g.beginPath(); g.moveTo(W * a, 76); g.quadraticCurveTo(W * (a + b) * 0.5, 97, W * b, 78); g.stroke();
    poly(g, [[W * b - 11, 72], [W * b + 7, 71], [W * b + 1, 88]]); g.fill(); g.restore();
  });
};
const AMAZON: Brand = {
  id: "amazon", name: "Amazon", aliases: ["amazon", "amzn", "aws", "amazon web services", "alexa", "prime"], ticker: "AMZN", primary: "#FF9900", light: "#ffffff", dark: "#232F3E",
  hat: { color: "#232F3E", tone: "colorDark", variant: "full" },
  parts: (c, v, tone) => pick(v, () => amazonWord(c, tone), () => amazonWord(c, tone, "a"), () => amazonWord(c, tone)),
  verified: "lowercase amazon wordmark + orange #FF9900 smile arrow from a to z, squid ink #232F3E (brand guidelines, from knowledge 2026)",
};

// Tesla: red T emblem + spaced TESLA caps.
const teslaT = (tone: LogoTone) => shape(80, (g) => {
  g.fillStyle = col(tone, "#E31937");
  g.beginPath(); g.moveTo(2, 9); g.quadraticCurveTo(40, -1, 78, 9); g.lineTo(77, 14); g.quadraticCurveTo(40, 5, 3, 14); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(4, 20); g.quadraticCurveTo(40, 9, 76, 20); g.quadraticCurveTo(61, 22, 51, 31); g.lineTo(43, 99); g.lineTo(37, 99); g.lineTo(29, 31); g.quadraticCurveTo(19, 22, 4, 20); g.closePath(); g.fill();
});
const TESLA: Brand = {
  id: "tesla", name: "Tesla", aliases: ["tesla", "tsla", "cybertruck"], ticker: "TSLA", primary: "#E31937", light: "#ffffff", dark: "#171a20",
  hat: { color: "#ffffff", tone: "color", variant: "mark" },
  parts: (c, v, tone) => { const word = () => text(c, "TESLA", { wt: 600, sp: 26, sx: 1.08, color: ink(tone, "#171a20", "#ffffff") }); return pick(v, () => row([teslaT(tone), scale(word(), 0.6)], 22), () => teslaT(tone), word); },
  verified: "Tesla red #E31937 T emblem + spaced wordmark (tesla.com, from knowledge 2026)",
};

// SpaceX: wide caps S P (Λ-shaped A without a crossbar) C E + the X whose rising stroke becomes the long rocket-trajectory swoosh
// (thick at the launch point bottom-left, tapering to a point high on the right; the "\" stroke is split where the trail crosses it).
const SX_TRAIL = "M24 7.417C8.882 8.287 1.89 14.75.321 16.28L0 16.583h2.797C10.356 9.005 21.222 7.663 24 7.417z";
const SX_ARMS = "M6.954 13.767c-.472.321-.945.68-1.398 1.02l2.457 1.796h2.778zM2.948 10.8H.189l3.25 2.381c.473-.321 1.02-.661 1.512-.945Z";
const sxK = 55 / 5.783; // icon cap height (10.8 -> 16.583) mapped to 55 units: caps sit on y 45..100, the trail climbs to y ~13
const spacexX = (tone: LogoTone, trailOnly = false) => shape(24 * sxK, (g) => {
  g.save(); g.translate(0, 45 - 10.8 * sxK); g.scale(sxK, sxK); g.fillStyle = ink(tone, "#000000", "#ffffff");
  g.fill(new Path2D(SX_TRAIL)); if (!trailOnly) g.fill(new Path2D(SX_ARMS)); g.restore();
});
const spacexA = (tone: LogoTone) => shape(62, (g) => { g.fillStyle = ink(tone, "#000000", "#ffffff"); poly(g, [[0, 100], [24, 45], [38, 45], [62, 100], [49, 100], [31, 57], [13, 100]]); g.fill(); });
const spacexWord = (c: Ctx, tone: LogoTone) => {
  const o = (s: string) => text(c, s, { wt: 700, size: 75.7, dy: 22.5, sx: 1.28, sp: 4, color: ink(tone, "#000000", "#ffffff") });
  return row([o("SP"), spacexA(tone), o("CE"), spacexX(tone)], 7);
};
const SPACEX: Brand = {
  id: "spacex", name: "SpaceX", aliases: ["spacex", "space x", "starship", "falcon 9", "falcon heavy", "starlink", "spacexai"], primary: "#000000", light: "#ffffff", dark: "#000000",
  hat: { color: "#101114", tone: "white", variant: "full" },
  parts: (c, v, tone) => pick(v, () => spacexWord(c, tone), () => spacexX(tone), () => spacexWord(c, tone)),
  verified: "monochrome SPACEX caps with the trajectory-swoosh X (X geometry from the CC0 simple-icons 'spacex' path, Musk: 'like a rocket trajectory'; wordmark letters approximated with wide Inter caps + Λ A). xAI became SpaceXAI, a SpaceX subsidiary (Engadget/Stocktwits, Jul 2026). Checked Nov 2026",
};

// Blue Origin: the blue feather (curved quill, vane split by two notches) + tall, evenly spaced BLUE ORIGIN caps.
const boFeather = (tone: LogoTone) => shape(70, (g) => {
  const B = col(tone, "#1f5ae8");
  g.save(); g.translate(35, 52); g.rotate(0.62); g.fillStyle = B; g.strokeStyle = B;
  g.beginPath(); g.moveTo(0, -50); g.bezierCurveTo(17, -36, 19, 8, 6, 36); g.lineTo(-4, 36); g.bezierCurveTo(-15, 10, -14, -32, 0, -50); g.closePath(); g.fill();
  cut(g, () => { poly(g, [[3, -12], [20, -24], [20, -16], [4, -6]]); g.fill(); poly(g, [[3, 8], [20, -2], [19, 6], [4, 14]]); g.fill(); poly(g, [[-4, -24], [-18, -32], [-18, -26], [-4, -18]]); g.fill(); });
  g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(1, 30); g.lineTo(-1, 50); g.stroke();
  g.restore();
});
const BLUE_ORIGIN: Brand = {
  id: "blueorigin", name: "Blue Origin", aliases: ["blue origin", "new glenn", "new shepard", "blue moon"], primary: "#1f5ae8", light: "#ffffff", dark: "#0b1020",
  hat: { color: "#0f1a33", tone: "white", variant: "mark" },
  parts: (c, v, tone) => { const word = () => text(c, "BLUE ORIGIN", { wt: 600, sx: 0.8, sp: 16, color: ink(tone, "#1f5ae8", "#ffffff") }); return pick(v, () => row([boFeather(tone), scale(word(), 0.62)], 18), () => boFeather(tone), word); },
  verified: "blue feather emblem ('a symbol of the perfection of flight', Bezos) + evenly spaced tall caps, bright blue (logos-world / 1000logos descriptions + knowledge; no official guideline online). Checked Nov 2026",
};

// ADD NEW BRANDS HERE (same shape: vector parts + colours + aliases + hat + verified). Keep ids lowercase.
export const BRANDS: Record<string, Brand> = { nvidia: NVIDIA, anthropic: ANTHROPIC, meta: META, openai: OPENAI, google: GOOGLE, microsoft: MICROSOFT, amd: AMD, x: X_BRAND, apple: APPLE, amazon: AMAZON, tesla: TESLA, spacex: SPACEX, blueorigin: BLUE_ORIGIN };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
export function getBrand(name: string): Brand | undefined {
  const n = norm(name); if (BRANDS[n]) return BRANDS[n];
  return Object.values(BRANDS).find((b) => norm(b.name) === n || b.aliases.some((a) => norm(a) === n) || (b.ticker && norm(b.ticker) === n));
}
const brandOf = (id: string | Brand) => { const b = typeof id === "string" ? getBrand(id) : id; if (!b) throw new Error(`Unknown brand "${id}". Add it to BRANDS in engine/src/style/logos.tsx (rules/CASTING.md).`); return b; };
// name matcher shared with figures.ts and tools/cast_check.py: multi-word names match case-insensitively; one-word aliases
// must be Capitalised or ALL CAPS in the text ("cook dinner" is not Tim Cook); single letters (X) only as a standalone capital.
const esc = (k: string) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function nameRegex(k: string): RegExp {
  if (/\s/.test(k.trim())) return new RegExp(`(?<![A-Za-z0-9])${esc(k.trim()).replace(/\s+/g, "\\s+")}(?![A-Za-z0-9])`, "i");
  if (k.length === 1) return new RegExp(`(?<![A-Za-z0-9'’$])${esc(k.toUpperCase())}(?![A-Za-z0-9'’-])`);
  const alts = new Set([esc(k[0].toUpperCase() + k.slice(1)), esc(k.toUpperCase())]); if (k !== k.toLowerCase()) alts.add(esc(k));
  return new RegExp(`(?<![A-Za-z0-9])(?:${[...alts].join("|")})(?![A-Za-z0-9])`);
}
// every registered brand mentioned in a text (name, aliases, ticker)
export function brandsIn(textIn: string): Brand[] {
  return Object.values(BRANDS).filter((b) => [b.name, ...b.aliases, ...(b.ticker ? [b.ticker] : [])].some((k) => nameRegex(k).test(textIn)));
}

/* ------------------------------------------------------------------ fonts + bitmap cache ------------------------------------------------------------------ */
const FONT_SPECS = [500, 600, 700, 800, 900].map((w) => `${w} 100px Inter`);
let fontsReady = false, fontEpoch = 0, fontsPromise: Promise<void> | null = null;
export function loadBrandFonts(): Promise<void> {
  if (!fontsPromise) fontsPromise = Promise.race([
    Promise.all(FONT_SPECS.map((f) => document.fonts.load(f, "AaGgMmNn"))).then(() => undefined),
    new Promise<void>((r) => setTimeout(r, 7000)),
  ]).catch(() => undefined).then(() => { fontsReady = true; fontEpoch++; });
  return fontsPromise;
}
// Gate: renders children only once the logo typefaces are loaded (Remotion waits via delayRender). Wrap video roots with it.
export const BrandFonts: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(fontsReady);
  const [handle] = useState(() => (fontsReady ? null : delayRender("brand logo fonts")));
  useEffect(() => { if (ready) return; let live = true; loadBrandFonts().then(() => { if (live) setReady(true); if (handle !== null) continueRender(handle); }); return () => { live = false; }; }, []);
  return ready ? <>{children}</> : null;
};

let mctx: Ctx | null = null;
const measure = () => (mctx ??= document.createElement("canvas").getContext("2d")!);
const PAD = 4;
const bmpCache = new Map<string, HTMLCanvasElement>();
export type LogoOpts = { variant?: LogoVariant; tone?: LogoTone };
// width / height of a logo (including its small safety pad)
export function logoAspect(brand: string | Brand, o: LogoOpts = {}) { const b = brandOf(brand); return (b.parts(measure(), o.variant ?? "full", o.tone ?? "color").w + PAD * 2) / (100 + PAD * 2); }
// cached offscreen bitmap of a logo at (at least) hPx pixels tall
export function logoBitmap(brand: string | Brand, o: LogoOpts = {}, hPx = 128): HTMLCanvasElement {
  const b = brandOf(brand), v = o.variant ?? "full", tone = o.tone ?? "color", hq = Math.min(1024, Math.max(48, Math.ceil(hPx / 48) * 48));
  const key = [b.id, v, tone, hq, fontEpoch].join("|"); const hit = bmpCache.get(key); if (hit) return hit;
  const part = b.parts(measure(), v, tone), k = hq / (100 + PAD * 2);
  const cv = document.createElement("canvas"); cv.width = Math.ceil((part.w + PAD * 2) * k); cv.height = hq;
  const g = cv.getContext("2d")!; g.scale(k, k); g.translate(PAD, PAD); part.draw(g);
  bmpCache.set(key, cv); return cv;
}
// drawLogo: fit a logo inside the box (x, y, w, h) of any 2D canvas, keeping its aspect, centred. Returns the drawn rect.
export function drawLogo(ctx: Ctx, brand: string | Brand, x: number, y: number, w: number, h: number, o: LogoOpts & { align?: "center" | "left" | "right"; oversample?: number } = {}) {
  const asp = logoAspect(brand, o), dh = Math.min(h, w / asp), dw = dh * asp;
  const bmp = logoBitmap(brand, o, dh * (o.oversample ?? 1.5));
  const dx = o.align === "left" ? x : o.align === "right" ? x + w - dw : x + (w - dw) / 2;
  ctx.drawImage(bmp, dx, y + (h - dh) / 2, dw, dh); return { x: dx, y: y + (h - dh) / 2, w: dw, h: dh };
}

/* ------------------------------------------------------------------ textures ------------------------------------------------------------------ */
const texCache = new Map<string, THREE.CanvasTexture>();
// static texture drawn once per key (font epoch is part of the key so a texture made before the fonts loaded is redrawn)
export function brandTex(key: string, px: [number, number], draw: (c: Ctx, W: number, H: number) => void) {
  const k = key + "|" + px.join("x") + "|" + fontEpoch; const hit = texCache.get(k); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = Math.max(2, Math.round(px[0])); cv.height = Math.max(2, Math.round(px[1])); draw(cv.getContext("2d")!, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set(k, t); return t;
}
// texture of a logo on an optional background, padded; size in px (H) with W from the plane aspect
export function logoTexture(brand: string, o: LogoOpts & { bg?: string; pad?: number; aspect?: number; px?: number } = {}) {
  const asp = o.aspect ?? logoAspect(brand, o), H = o.px ?? 256, W = Math.round(H * asp), pad = o.pad ?? 0.08;
  return brandTex(["logo", brand, o.variant, o.tone, o.bg, pad, asp.toFixed(3)].join("|"), [W, H], (c, w, h) => { if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, w, h); } drawLogo(c, brand, w * pad, h * pad, w * (1 - 2 * pad), h * (1 - 2 * pad), { ...o, oversample: 1.2 }); });
}
// <LogoTexture>: a flat decal plane showing a logo. Give s, or w (height follows the logo aspect).
export const LogoTexture: React.FC<{ brand: string; p: V3; s?: [number, number]; w?: number; rot?: V3; variant?: LogoVariant; tone?: LogoTone; bg?: string; pad?: number; o?: number; face?: boolean; additive?: boolean; px?: number }> = ({ brand, p, s, w = 1, rot = [0, 0, 0], variant, tone, bg, pad, o = 1, face, additive, px }) => {
  const size: [number, number] = s ?? [w, w / logoAspect(brand, { variant, tone })];
  const tex = logoTexture(brand, { variant, tone, bg, pad: pad ?? (s ? 0.08 : 0), aspect: size[0] / size[1], px: px ?? Math.min(512, Math.round(Math.max(96, size[1] * 260))) });
  const { camera } = useThree(); const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (face && ref.current) ref.current.quaternion.copy(camera.quaternion); });
  return <group ref={ref} position={p} rotation={rot}><mesh><planeGeometry args={size} /><meshBasicMaterial map={tex} transparent opacity={o} alphaTest={additive ? 0 : 0.02} depthWrite={!additive} blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} side={THREE.DoubleSide} /></mesh></group>;
};
// camera-facing additive glow (texture cached per colour)
const Halo: React.FC<{ p: V3; r: number; color: string; o?: number; sx?: number }> = ({ p, r, color, o = 0.5, sx = 1 }) => {
  const tex = brandTex("halo" + color, [128, 128], (c, W, H) => { const g = c.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, W / 2); g.addColorStop(0, color); g.addColorStop(0.35, color + "88"); g.addColorStop(1, color + "00"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
  const { camera } = useThree(); const ref = React.useRef<THREE.Mesh>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.quaternion.copy(camera.quaternion); });
  if (o <= 0.002) return null;
  return <mesh ref={ref} position={p} scale={[sx, 1, 1]}><planeGeometry args={[r * 2, r * 2]} /><meshBasicMaterial map={tex} transparent opacity={Math.min(1, o)} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>;
};
// glow colour for a brand: its primary, or a cool white when the primary is near-black (Apple, X)
export const glowColor = (b: Brand) => { const n = parseInt(b.primary.slice(1), 16), l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l < 0.22 ? "#dfe6ff" : b.primary; };
const hexA = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

/* ------------------------------------------------------------------ 3D brand props ------------------------------------------------------------------ */
// LogoBanner: kind "led" (glowing LED wall in a dark frame), "neon" (glowing logo on a dark plate), "banner" (hanging fabric
// banner on a rod), "wall" (painted decal). Size w x h (h defaults to fit the logo). glow 0..1, t = seconds for a slow pulse.
// layout "stack" puts the mark above the wordmark (best for tall 9:16 walls).
export const LogoBanner: React.FC<{ brand: string; p: V3; w?: number; h?: number; rot?: V3; kind?: "led" | "neon" | "banner" | "wall"; glow?: number; t?: number; variant?: LogoVariant; tone?: LogoTone; bg?: string; tagline?: string; layout?: "row" | "stack" }> = ({ brand, p, w = 6, h, rot = [0, 0, 0], kind = "led", glow = 1, t = 0, variant = "full", tone, bg, tagline, layout = "row" }) => {
  const b = brandOf(brand), dark = kind === "led" || kind === "neon", stack = layout === "stack", gc = glowColor(b);
  const tn: LogoTone = tone ?? (dark ? "colorDark" : "color");
  const asp = logoAspect(b, { variant, tone: tn }), H = h ?? (stack ? w * 0.85 : Math.min(w * 0.6, (w * 0.78) / asp + (tagline ? w * 0.12 : 0) + w * 0.12));
  const pulse = glow * (0.92 + 0.08 * Math.sin(t * 2.2));
  const px: [number, number] = [Math.round(Math.min(1400, w * 170)), Math.round(Math.min(1400, w * 170) * H / w)];
  const tex = brandTex(["banner", b.id, kind, variant, tn, bg, tagline, layout, w.toFixed(2), H.toFixed(2)].join("|"), px, (c, W, HH) => {
    if (kind === "led") {
      const g = c.createRadialGradient(W / 2, HH / 2, 4, W / 2, HH / 2, W * 0.7); g.addColorStop(0, bg ?? "#1a2230"); g.addColorStop(1, "#06080d"); c.fillStyle = g; c.fillRect(0, 0, W, HH);
      c.fillStyle = "rgba(255,255,255,.05)"; const st = Math.max(6, Math.round(W / 140)); for (let y = st / 2; y < HH; y += st) for (let x = st / 2; x < W; x += st) c.fillRect(x, y, 1.6, 1.6);
      const gl = c.createRadialGradient(W / 2, HH / 2, 4, W / 2, HH / 2, W * 0.42); gl.addColorStop(0, hexA(gc, 0.3)); gl.addColorStop(1, hexA(gc, 0)); c.fillStyle = gl; c.fillRect(0, 0, W, HH);
    } else if (kind === "neon") { c.fillStyle = bg ?? "#0d0f15"; c.fillRect(0, 0, W, HH); }
    else if (kind === "banner") {
      c.fillStyle = bg ?? b.light; c.fillRect(0, 0, W, HH);
      for (let i = 0; i < 7; i++) { const gg = c.createLinearGradient(i * W / 7, 0, (i + 1) * W / 7, 0); gg.addColorStop(0, "rgba(0,0,30,.10)"); gg.addColorStop(0.5, "rgba(255,255,255,.08)"); gg.addColorStop(1, "rgba(0,0,30,.06)"); c.fillStyle = gg; c.fillRect(i * W / 7, 0, W / 7 + 1, HH); }
      c.fillStyle = b.primary; c.fillRect(0, HH - HH * 0.06, W, HH * 0.06);
    } else if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, HH); }
    const lw = W * 0.78, lh = (tagline ? HH * 0.62 : HH * 0.8), ly = HH * 0.1;
    const paint = () => { if (stack) { drawLogo(c, b, (W - lw) / 2, HH * 0.08, lw, HH * (tagline ? 0.48 : 0.56), { variant: "mark", tone: tn }); drawLogo(c, b, W * 0.14, HH * (tagline ? 0.6 : 0.69), W * 0.72, HH * 0.17, { variant: "word", tone: tn }); } else drawLogo(c, b, (W - lw) / 2, ly, lw, lh, { variant, tone: tn }); };
    if (dark) { c.save(); c.shadowColor = gc; c.shadowBlur = HH * (kind === "neon" ? 0.12 : 0.05); paint(); c.restore(); }
    paint();
    if (tagline) { const fs = Math.round(Math.min(HH * (stack ? 0.07 : 0.11), W * 0.07)); c.fillStyle = dark ? "rgba(255,255,255,.82)" : "#2b2f3a"; c.font = `700 ${fs}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.letterSpacing = `${Math.round(fs * 0.22)}px`; c.fillText(tagline.toUpperCase(), W / 2, HH * (stack ? 0.88 : 0.84)); }
  });
  return (<group position={p} rotation={rot}>
    {kind === "led" ? <Box p={[0, 0, -0.16]} s={[w + 0.34, H + 0.34, 0.28]} color="#10131b" line={4} /> : null}
    {kind === "neon" ? <Box p={[0, 0, -0.06]} s={[w + 0.12, H + 0.12, 0.1]} color="#0d0f15" line={3} /> : null}
    {kind === "banner" ? <><Cyl p={[0, H / 2 + 0.06, 0.02]} rt={0.06} h={w + 0.5} rot={[0, 0, Math.PI / 2]} color="#c9a25a" line={2} />{[-1, 1].map((s) => <Cyl key={s} p={[s * (w / 2 + 0.25), H / 2 + 0.06, 0.02]} rt={0.1} h={0.12} rot={[0, 0, Math.PI / 2]} color="#e8c56a" line={2} />)}</> : null}
    <mesh><planeGeometry args={[w, H]} /><meshBasicMaterial map={tex} transparent={kind === "wall" && !bg} alphaTest={kind === "wall" && !bg ? 0.02 : 0} toneMapped={false} side={THREE.DoubleSide} /></mesh>
    {dark && glow > 0 ? <>
      <Halo p={[0, 0, 0.25]} r={Math.max(w, H) * 0.62} color={gc} o={0.22 * pulse} sx={1} />
      <Halo p={[0, H / 2 + 0.25, 0.2]} r={w * 0.45} color={gc} o={0.25 * pulse} />
      {kind === "led" ? [-1, 1].map((s) => <mesh key={s} position={[0, s * (H / 2 + 0.2), 0.02]}><planeGeometry args={[w + 0.3, 0.06]} /><meshBasicMaterial color={gc} toneMapped={false} transparent opacity={0.6 + 0.4 * pulse} /></mesh>) : null}
    </> : null}
  </group>);
};

// NameCard: folded tent card standing on a table top at p (p.y = table height), front faces +z (then yaw).
export const NameCard: React.FC<{ p: V3; brand?: string; name?: string; sub?: string; yaw?: number; w?: number; card?: string; textColor?: string; tone?: LogoTone; variant?: LogoVariant }> = ({ p, brand, name, sub, yaw = 0, w = 1.1, card = "#ffffff", textColor = "#141824", tone = "color", variant = "full" }) => {
  const h = w * 0.46, tilt = 0.3, d = Math.sin(tilt) * h;
  const tex = brandTex(["namecard", brand, name, sub, card, textColor, tone, variant, w.toFixed(2)].join("|"), [640, Math.round(640 * h / w)], (c, W, H) => {
    c.fillStyle = card; c.fillRect(0, 0, W, H); c.strokeStyle = brand ? brandOf(brand).primary : "#2b3350"; c.lineWidth = H * 0.035; c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
    const logoH = name ? H * (sub ? 0.4 : 0.46) : H * 0.68;
    if (brand) drawLogo(c, brand, W * 0.08, H * 0.12, W * 0.84, logoH, { variant, tone });
    if (name) { c.fillStyle = textColor; let fs = Math.round(H * (brand ? 0.2 : 0.34)); c.font = `800 ${fs}px Inter, Arial`; while (c.measureText(name).width > W * 0.86 && fs > 10) { fs -= 2; c.font = `800 ${fs}px Inter, Arial`; } c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(name, W / 2, brand ? H * (sub ? 0.66 : 0.74) : H * 0.42); }
    if (sub) { c.fillStyle = "#6a7080"; c.font = `600 ${Math.round(H * 0.11)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(sub.toUpperCase(), W / 2, H * 0.84); }
  });
  return (<group position={p} rotation={[0, yaw, 0]}>
    {[1, -1].map((s) => <group key={s} position={[0, 0, s * d]} rotation={[-s * tilt, s < 0 ? Math.PI : 0, 0]}>
      <Box p={[0, h / 2, 0]} s={[w, h, 0.012]} color={card} line={2} />
      {s > 0 ? <mesh position={[0, h / 2, 0.009]}><planeGeometry args={[w * 0.995, h * 0.99]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh> : null}
    </group>)}
  </group>);
};

// LogoHardHat (3D prop): dome with the logo wrapped on the front, brim + crest. The worn version is puppet Look.hatLogo (see withHardHat).
export const LogoHardHat: React.FC<{ brand: string; p: V3; rot?: V3; s?: number; color?: string; tone?: LogoTone; variant?: LogoVariant }> = ({ brand, p, rot = [0, 0, 0], s = 1, color, tone, variant }) => {
  const b = brandOf(brand), hc = color ?? b.hat.color, tn = tone ?? b.hat.tone, vr = variant ?? b.hat.variant;
  const tex = brandTex(["hathat", b.id, hc, tn, vr].join("|"), [1024, 256], (c, W, H) => {
    c.fillStyle = hc; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(W * 0.12, 0, W * 0.04, H);
    drawLogo(c, b, W * 0.25 - W * 0.09, H * 0.3, W * 0.18, H * 0.42, { variant: vr, tone: tn });
  });
  return (<group position={p} rotation={rot} scale={s}>
    <mesh><sphereGeometry args={[0.5, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshToonMaterial map={tex} /></mesh>
    <mesh><sphereGeometry args={[0.53, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
    <Cyl p={[0, 0.02, 0.05]} rt={0.66} h={0.045} color={hc} line={3} />
    <Box p={[0, 0.47, 0]} s={[0.09, 0.08, 0.7]} color={hc} line={2} />
  </group>);
};

// LogoBadge (3D prop): conference badge card + lanyard loop. The worn version is Look.lanyard (see withLanyard).
export const LogoBadge: React.FC<{ brand: string; p: V3; rot?: V3; s?: number; name?: string; role?: string; strap?: boolean }> = ({ brand, p, rot = [0, 0, 0], s = 1, name, role, strap = true }) => {
  const b = brandOf(brand);
  const tex = brandTex(["badge", b.id, name, role].join("|"), [300, 420], (c, W, H) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.fillStyle = b.primary; c.fillRect(0, 0, W, H * 0.16);
    c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(W * 0.4, H * 0.05, W * 0.2, H * 0.05, H * 0.025); c.fill();
    drawLogo(c, b, W * 0.12, H * 0.24, W * 0.76, H * 0.3, { variant: "full", tone: "color" });
    if (name) { c.fillStyle = "#141824"; c.font = `800 ${Math.round(H * 0.08)}px Inter, Arial`; c.textAlign = "center"; c.fillText(name, W / 2, H * 0.7); }
    c.fillStyle = b.primary; c.fillRect(W * 0.1, H * 0.8, W * 0.8, H * 0.08); c.fillStyle = "#fff"; c.font = `700 ${Math.round(H * 0.05)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText((role ?? "STAFF").toUpperCase(), W / 2, H * 0.84);
  });
  return (<group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[0.3, 0.42, 0.012]} color="#ffffff" line={2} />
    <mesh position={[0, 0, 0.008]}><planeGeometry args={[0.29, 0.41]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    {strap ? [-1, 1].map((sd) => <Box key={sd} p={[sd * 0.09, 0.42, -0.01]} s={[0.035, 0.46, 0.01]} rot={[0, 0, -sd * 0.38]} color={b.primary} line={1} />) : null}
  </group>);
};

// LogoScreen: monitor / TV / news screen showing a logo + optional headline strip (static texture; redraws only when content changes).
export const LogoScreen: React.FC<{ brand: string; p: V3; w?: number; h?: number; rot?: V3; headline?: string; tag?: string; stand?: boolean; bg?: string; variant?: LogoVariant; tone?: LogoTone; glow?: number }> = ({ brand, p, w = 2.4, h, rot = [0, 0, 0], headline, tag = "BREAKING", stand, bg, variant = "full", tone, glow = 0.5 }) => {
  const b = brandOf(brand), H = h ?? w * 0.5625, dark = (bg ?? b.dark).toLowerCase() !== "#ffffff";
  const tn: LogoTone = tone ?? (bg === undefined ? "colorDark" : dark ? "colorDark" : "color");
  const tex = brandTex(["screen", b.id, headline, tag, bg, variant, tn].join("|"), [800, Math.round(800 * H / w)], (c, W, HH) => {
    const g = c.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, bg ?? "#1c2433"); g.addColorStop(1, bg ?? b.dark); c.fillStyle = g; c.fillRect(0, 0, W, HH);
    const gl = c.createRadialGradient(W / 2, HH * 0.4, 4, W / 2, HH * 0.4, W * 0.5); gl.addColorStop(0, hexA(b.primary, 0.3)); gl.addColorStop(1, hexA(b.primary, 0)); c.fillStyle = gl; c.fillRect(0, 0, W, HH);
    drawLogo(c, b, W * 0.12, HH * (headline ? 0.1 : 0.2), W * 0.76, HH * (headline ? 0.5 : 0.6), { variant, tone: tn });
    if (headline) {
      c.fillStyle = "#ffffff"; c.fillRect(0, HH * 0.68, W, HH * 0.32); c.fillStyle = "#e5233a"; c.fillRect(0, HH * 0.68, W * 0.3, HH * 0.32);
      c.fillStyle = "#ffffff"; c.font = `900 ${Math.round(HH * 0.1)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(tag, W * 0.15, HH * 0.84);
      c.fillStyle = "#111522"; let fs = Math.round(HH * 0.13); c.font = `900 ${fs}px Inter, Arial`; while (c.measureText(headline).width > W * 0.66 && fs > 10) { fs -= 2; c.font = `900 ${fs}px Inter, Arial`; } c.textAlign = "left"; c.fillText(headline, W * 0.32, HH * 0.84);
    }
  });
  return (<group position={p} rotation={rot}>
    <Box p={[0, 0, -0.07]} s={[w + 0.16, H + 0.16, 0.12]} color="#1a1d26" line={3} />
    <mesh><planeGeometry args={[w, H]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    {stand ? <><Box p={[0, -H / 2 - 0.35, -0.1]} s={[0.16, 0.6, 0.1]} color="#2b2f3a" line={2} /><Box p={[0, -H / 2 - 0.66, -0.05]} s={[w * 0.4, 0.06, 0.5]} color="#2b2f3a" line={2} /></> : null}
    {glow > 0 ? <Halo p={[0, 0, 0.15]} r={w * 0.55} color={glowColor(b)} o={0.12 * glow} /> : null}
  </group>);
};

// BrandTicker: scrolling LED stock board. items: { brand, chg (percent), value? }. t = seconds, speed = px/s at 1x.
export type TickerItem = { brand: string; chg: number; value?: string; label?: string };
export const BrandTicker: React.FC<{ p: V3; w?: number; h?: number; rot?: V3; items: TickerItem[]; t: number; speed?: number; bg?: string }> = ({ p, w = 6, h = 0.6, rot = [0, 0, 0], items, t, speed = 160, bg = "#06080d" }) => {
  const PXH = 96, PXW = Math.round(PXH * w / h);
  return (<group position={p} rotation={rot}>
    <Box p={[0, 0, -0.08]} s={[w + 0.16, h + 0.16, 0.14]} color="#14171f" line={3} />
    <CanvasPlane p={[0, 0, 0]} s={[w, h]} px={[PXW, PXH]} draw={(c, W, H) => {
      c.fillStyle = bg; c.fillRect(0, 0, W, H); c.font = `800 ${Math.round(H * 0.42)}px Inter, Arial`; c.textBaseline = "middle";
      const segs = items.map((it) => { const b = brandOf(it.brand), sym = it.label ?? b.ticker ?? b.name.toUpperCase(), up = it.chg >= 0; const txt = `${sym}${it.value ? " " + it.value : ""}`, chg = `${up ? "▲" : "▼"} ${Math.abs(it.chg).toFixed(1)}%`; const lw = H * 0.62 * logoAspect(b, { variant: "mark", tone: "colorDark" }); return { b, txt, chg, up, lw, w: lw + H * 0.25 + c.measureText(txt).width + H * 0.2 + c.measureText(chg).width + H * 0.8 }; });
      const total = segs.reduce((a, s) => a + s.w, 0) || 1; let x = -((t * speed) % total);
      for (let rep = 0; rep < 3 && x < W; rep++) for (const s of segs) { if (x > W) break; if (x + s.w > 0) { drawLogo(c, s.b, x, H * 0.19, s.lw, H * 0.62, { variant: "mark", tone: "colorDark" }); let xx = x + s.lw + H * 0.25; c.fillStyle = "#e9edf7"; c.fillText(s.txt, xx, H / 2); xx += c.measureText(s.txt).width + H * 0.2; c.fillStyle = s.up ? "#31d46a" : "#ff3b3b"; c.fillText(s.chg, xx, H / 2); } x += s.w; }
      c.fillStyle = "rgba(0,0,0,.25)"; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.5);
    }} />
  </group>);
};

/* ------------------------------------------------------------------ wearable helpers (2D puppet) ------------------------------------------------------------------ */
// brand hard hat on a puppet (colour + logo tone come from the brand's hat spec unless overridden)
export const withHardHat = (look: Look, brand: string, color?: string): Look => { const b = brandOf(brand); return { ...look, hat: color ?? b.hat.color, hatStyle: "hardhat", hatLogo: b.id }; };
export const withCap = (look: Look, brand: string, color?: string): Look => { const b = brandOf(brand); return { ...look, hat: color ?? b.hat.color, hatStyle: "cap", hatLogo: b.id, hatBand: undefined }; };
export const withLanyard = (look: Look, brand: string): Look => ({ ...look, lanyard: brandOf(brand).id });
export const withChestLogo = (look: Look, brand: string, big = false): Look => ({ ...look, chestLogo: brandOf(brand).id, chestLogoBig: big });

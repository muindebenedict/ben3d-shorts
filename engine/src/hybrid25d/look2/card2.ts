// Look v2 for the flat characters: every option is off unless the Stage passes a Card2 (lookV2), so "You" and everybody else keep the crescent and the even ink line.
// rig2d.ts asks for CARD at a few places; without it nothing is drawn differently. CARD is set only while one figure is drawn (withCard).
import type { P2 } from "../draw";
import { ink, mixHex, poly } from "../draw";
import { step2 } from "./motion2";

export type Card2 = {
  edge?: number;             // cut-out thickness (figure px, 0 = off): the outline grows down and to the shadow side, like thick card
  hairEdge?: number;         // share of it on the hair (default 0.55)
  wall?: number;             // rad, up to 0.2: the card turns a little away from the camera, so its thick side shows
  rim?: number;              // 0..1 cool rim on the shadow side of the head + a thin warm edge on the lit side
  satin?: number;            // 0..1 soft shade on the torso: under the chin, and down the body with a light bounce near the hem
  hairShadow?: number;       // 0..1 hard shadow of the hair on the forehead
  lod?: boolean;             // small on screen: face strokes up to 26 % bolder, loose hair strands fade
  reach?: boolean;           // ArmPose.grow makes a hand that comes towards the camera bigger, ArmPose.toward puts that arm on its own bent card
  face?: "ellipsoid";        // features slide round the head instead of shifting
  ground?: "capsule" | "silhouette"; // shadow on the floor. Default: the drawn silhouette of the original look. "capsule" (a soft streak + a smudge under the shoes) reads as dark dots: only on request
  shade?: string; bodyShade?: string; warm?: string; // colours, from the mood (presets2.ts)
  bold?: number; strands?: number;   // set by the Stage from the size on screen (lodOf)
};
export let CARD: Card2 | undefined;
export const withCard = (card: Card2 | undefined, draw: () => void) => { const old = CARD; CARD = card; try { draw(); } finally { CARD = old; } };
/** what changes the drawing (the edge and the ground shadow live in the shader): part of the redraw key */
export const cardKey = (c: Card2 | undefined) => (c ? JSON.stringify([c.rim, c.satin, c.hairShadow, c.reach, c.face, c.shade, c.bodyShade, c.warm, c.bold, c.strands]) : "");
/** size on screen: 1 = a grown-up fills 425 lines of a 1080-line picture. In steps, so a slow push does not redraw every frame */
export const lodOf = (pxPerUnit: number) => ({ bold: Math.round((1 + 0.26 * step2(1.35, 0.6, pxPerUnit)) * 50) / 50, strands: Math.round(step2(0.55, 1, pxPerUnit) * 10) / 10 });
export const RIM_BLUE = "#86AEFF", SHADE = "#D6D0E4", BODY_SHADE = "#2A2460", WARM = "#FFE9C8";

type C = CanvasRenderingContext2D;
/** light comes from the upper left of the picture; `f` = facing (the figure is mirrored when it looks left) */
export const headRim = (c: C, outline: (c: C) => void, a: number, b: number, f: number, lw: number) => { const k = CARD?.rim ?? 0; if (!k) return; const cool = mixHex(CARD!.shade ?? SHADE, RIM_BLUE, 0.5), warm = CARD!.warm ?? WARM, dx = 0.86 * a * f, dy = 0.62 * b;
  const edge = (sx: number, col: string, w: number, al: number) => { const g = c.createLinearGradient(sx * dx * 0.15, sx * dy * 0.15, sx * dx, sx * dy); g.addColorStop(0, col + "00"); g.addColorStop(1, col); c.globalAlpha = al * k; outline(c); c.lineWidth = w; c.strokeStyle = g; c.lineJoin = "round"; c.stroke(); };
  c.save(); outline(c); c.clip(); edge(1, cool, 0.2 * a + 2 * lw, 0.9); edge(-1, warm, 0.05 * a + 2 * lw, 0.8); c.restore(); outline(c); ink(c, lw * 1.05); }; // the stroke is centred on the contour and clipped: half of it is the rim; the ink line goes over it again
/** hard shadow of the hair: soft only between 0.66 and 0.70 of the head height, lower at the temples */
export const hairCel = (c: C, outline: (c: C) => void, a: number, b: number) => { const k = CARD?.hairShadow ?? 0; if (!k) return; const col = mixHex(CARD!.shade ?? SHADE, "#8E7FB8", 0.35), g = c.createRadialGradient(0, b, 0, 0, b, 2 * b); g.addColorStop(0.66, col + "00"); g.addColorStop(0.7, col); g.addColorStop(1, col);
  c.save(); outline(c); c.clip(); c.globalAlpha = 0.75 * k; c.fillStyle = g; c.fillRect(-1.3 * a, -1.3 * b, 2.6 * a, 2.6 * b); c.restore(); };
/** torso from the shoulder line (y0) to the hem (y1); paints only on what is already drawn */
export const satin = (c: C, w: number, y0: number, y1: number) => { const k = CARD?.satin ?? 0; if (!k) return; const col = CARD!.bodyShade ?? BODY_SHADE, h = y1 - y0, hex = (v: number) => col + Math.round(255 * Math.max(0, Math.min(1, v * k))).toString(16).padStart(2, "0");
  c.save(); c.globalCompositeOperation = "source-atop"; c.beginPath(); c.moveTo(-w * 0.98, y0 + 0.02 * h); c.lineTo(w * 0.98, y0 + 0.02 * h); c.lineTo(w * 1.12, y1); c.lineTo(-w * 1.12, y1); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, hex(0)); g.addColorStop(0.35, hex(0.05)); g.addColorStop(0.7, hex(0.24)); g.addColorStop(0.86, hex(0.13)); g.addColorStop(1, hex(0.27)); c.fillStyle = g; c.fillRect(-2 * w, y0, 4 * w, h); // the light bounces up from the floor near 0.86
  const q = c.createRadialGradient(0, y0 - 0.02 * h, 0, 0, y0 - 0.02 * h, 0.34 * h); q.addColorStop(0, hex(0.42)); q.addColorStop(0.5, hex(0.24)); q.addColorStop(1, hex(0)); c.fillStyle = q; c.fillRect(-2 * w, y0, 4 * w, 0.32 * h); c.restore(); };
/** a sleeve that gets wider towards the hand: g at the hand, 0.42 g at the wrist, 0.25 g at the shoulder */
export const growTube = (c: C, pts: P2[], w: number, g: number, fill: string, lw: number, fold?: string, side = 1) => { const n = pts.length, acc = [0]; for (let i = 1; i < n; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const T = acc[n - 1] || 1;
  const nor = pts.map((_p, i): P2 => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; }), wd = pts.map((_p, i) => { const u = acc[i] / T; return (w / 2) * (1.12 - 0.16 * u) * (1 + g * (0.25 + 0.17 * u)); }), off = (k: number): P2[] => pts.map((p, i) => [p[0] + nor[i][0] * wd[i] * k, p[1] + nor[i][1] * wd[i] * k]);
  const shape = () => { poly(c, [...off(1), ...off(-1).reverse()]); c.closePath(); c.moveTo(pts[0][0] + wd[0], pts[0][1]); c.arc(pts[0][0], pts[0][1], wd[0], 0, 7); c.moveTo(pts[n - 1][0] + wd[n - 1], pts[n - 1][1]); c.arc(pts[n - 1][0], pts[n - 1][1], wd[n - 1], 0, 7); }; shape(); ink(c, 2 * lw); shape(); c.fillStyle = fill; c.fill(); if (fold) { poly(c, off(-0.54 * side)); ink(c, w * 0.4 * (1 + 0.3 * g), fold); } };

// ---------- cut-out edge ----------
/** the edge leans down and to the sides, hardly up: offset (0.9 cos a, 0.44 + 0.56 sin a) at its own length, 1 straight down, 0.12 straight up. y down */
export const edgeDirs = (n = 12): P2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [0.9 * Math.cos(a), 0.44 + 0.56 * Math.sin(a)]; });
/** the same edge for any finished 2D drawing (check sheets, Stick3D comparison): paints behind what is on the canvas. px = canvas pixels, hairY = the line above which it is thinner */
export const cutout2d = (cv: HTMLCanvasElement, px: number, col: string, o: { hairY?: number; hair?: number } = {}) => { const c = cv.getContext("2d")!, mk = () => { const q = document.createElement("canvas"); q.width = cv.width; q.height = cv.height; return q; }, sil = mk(), s = sil.getContext("2d")!; s.drawImage(cv, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = col; s.fillRect(0, 0, cv.width, cv.height);
  const layer = (k: number) => { const q = mk(), d = q.getContext("2d")!; for (const [x, y] of edgeDirs(16)) d.drawImage(sil, x * px * k, y * px * k); return q; }, body = layer(1); if (o.hairY !== undefined) { const d = body.getContext("2d")!, g = d.createLinearGradient(0, o.hairY - 3 * px, 0, o.hairY + 3 * px); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "#000"); d.globalCompositeOperation = "destination-in"; d.fillStyle = g; d.fillRect(0, 0, cv.width, cv.height); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "destination-over"; c.drawImage(body, 0, 0); if (o.hairY !== undefined) c.drawImage(layer(o.hair ?? 0.55), 0, 0); c.restore(); };

// ---------- the card in the 3D world ----------
export type CardShade = { edge: { value: [number, number] } /* uv of one edge width */; hair: { value: [number, number] } /* v above which the edge is thinner, share there */; ink: { value: [number, number, number] }; slate: { value: [number, number, number, number] } /* colour + how much */ };
/** the edge under the picture (14 looks at its alpha) and the slate tone of a silhouette, as a patch for the basic material of a figure */
export const cardFrag = (edge: boolean) => `#include <map_fragment>
  ${edge ? `{ vec4 t = texture2D(map, vMapUv); if (t.a < 0.995) { float k = mix(1.0, l2Hair.y, smoothstep(l2Hair.x - 0.012, l2Hair.x + 0.012, vMapUv.y)), o = 0.0; for (int i = 0; i < 14; i++) { float a = float(i) * 0.4487989; vec2 d = vec2(0.9 * cos(a), 0.44 + 0.56 * sin(a)) * k * l2Edge; o = max(o, max(texture2D(map, vMapUv - vec2(d.x, -d.y)).a, texture2D(map, vMapUv - 0.5 * vec2(d.x, -d.y)).a)); }
    float A = t.a + o * (1.0 - t.a); diffuseColor = vec4(diffuse * (t.rgb * t.a + l2Ink * o * (1.0 - t.a)) / max(A, 1e-4), opacity * A); } }` : ""}
  if (l2Slate.a > 0.0) { float y = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(diffuseColor.rgb, l2Slate.rgb * (0.42 + 0.75 * y), l2Slate.a); }`;
export const CARD_PARS = "uniform vec2 l2Edge, l2Hair; uniform vec3 l2Ink; uniform vec4 l2Slate;";
/** depth of a point along a reaching arm: nothing at the shoulder, all of it at the hand. 18 slices */
export const SLICES = 18;
export const reachDepth = (u: number, toward: number) => toward * Math.pow(Math.max(0, Math.min(1, u)), 1.35);

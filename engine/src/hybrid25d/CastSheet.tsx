// 2D-only check sheets (no WebGL): cast turnaround + expression sheet + hands/sneakers. Used for stills.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CAST, CastId } from "./cast";
import { drawCharacter, Pose2D, POSE_DEFAULT, drawHand, HandShape, CastDef, canvasOf } from "./rig2d";
import { face, EXPR, FaceState } from "./face2d";
import { CANVAS_W, CANVAS_H, FIG_PX, View } from "./metrics";
import { castOf, makeExtra, ROLES, specOf } from "./roles";
import { resolveActor, ArmPreset, ActorTrack } from "./performance";
import { buildCast } from "./build";

type Cell = { def: CastDef; pose?: Partial<Pose2D>; label: string; sub?: string };
// tile: the cast's own canvas (tall hats get more rows), bottom-aligned in a box sized for `rows` canvas rows
const Tile: React.FC<{ cell: Cell; w: number; rows?: number }> = ({ cell, w, rows = CANVAS_H }) => {
  const ref = useRef<HTMLCanvasElement>(null), cv = canvasOf(cell.def), k = w / CANVAS_W;
  useLayoutEffect(() => { const el = ref.current!; const c = el.getContext("2d")!; c.clearRect(0, 0, el.width, el.height); drawCharacter(c, cell.def, { ...POSE_DEFAULT, ...cell.pose } as Pose2D); }, [cell]);
  return <div style={{ width: w, display: "flex", flexDirection: "column", alignItems: "center" }}>
    <div style={{ width: w, height: rows * k, position: "relative", overflow: "hidden" }}>
      <canvas ref={ref} width={CANVAS_W} height={cv.h} style={{ position: "absolute", left: 0, bottom: 0, width: w, height: cv.h * k }} /></div>
    <div style={{ font: `700 ${Math.round(Math.max(15, w * 0.075))}px Inter`, color: "#16223B", whiteSpace: "nowrap" }}>{cell.label}</div>
    {cell.sub ? <div style={{ font: `500 ${Math.round(Math.max(12, w * 0.055))}px Inter`, color: "#5A6478", whiteSpace: "nowrap" }}>{cell.sub}</div> : null}</div>;
};
const views: View[] = ["front", "three_quarter", "side_profile"];
export const CastTurnaround: React.FC = () => {
  const cells: Cell[] = [];
  for (const id of ["son", "mother", "father"] as CastId[]) for (const v of views) cells.push({ def: CAST[id], label: `${id} ${v}`, pose: { view: v, face: face(EXPR.calm) } });
  return <AbsoluteFill style={{ background: "#E9E4DA", flexDirection: "row", flexWrap: "wrap", padding: 10 }}>{cells.map((c, i) => <Tile key={i} cell={c} w={420} rows={1024} />)}</AbsoluteFill>;
};
// head close-up cell: the full canvas is drawn, then cropped (CSS) to the head + shoulders, centred
const FaceCell: React.FC<{ cast: CastId; f: Partial<FaceState>; label: string; w: number; h: number }> = ({ cast, f, label, w, h }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const def = CAST[cast], cvs = canvasOf(def);
  useLayoutEffect(() => { const cv = ref.current!; const c = cv.getContext("2d")!; c.clearRect(0, 0, cv.width, cv.height); drawCharacter(c, def, { ...POSE_DEFAULT, view: "front", face: face(f) } as Pose2D); }, [def, f]);
  const H = FIG_PX * def.scale, top = cvs.foot - H * 1.2, span = H * 0.82, k = (h - 44) / span;
  return <div style={{ width: w, height: h, position: "relative", overflow: "hidden" }}>
    <canvas ref={ref} width={CANVAS_W} height={cvs.h} style={{ position: "absolute", width: CANVAS_W * k, height: cvs.h * k, left: w / 2 - (CANVAS_W / 2) * k, top: -top * k }} />
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 40, background: "#E9E4DA", textAlign: "center", font: "700 21px Inter", color: "#16223B", paddingTop: 8 }}>{label}</div></div>;
};
export const ExpressionSheet: React.FC<{ cast?: CastId }> = ({ cast = "son" }) => {
  const list: [string, Partial<FaceState>][] = [["half-lid smirk", EXPR.smirk], ["deadpan", EXPR.deadpan], ["angry", EXPR.angry], ["worried + sweat", { ...EXPR.worried, sweat: 1 }],
    ["shock", EXPR.shock], ["wide glossy", EXPR.excited], ["happy arcs", EXPR.happy], ["closed soft", EXPR.content], ["skeptical", EXPR.skeptical], ["talk", EXPR.talk],
    ["blush 0 %", { ...EXPR.smirk, blush: 0 }], ["blush 50 %", { ...EXPR.smirk, blush: 0.5 }], ["blush 100 %", { ...EXPR.flustered, blush: 1 }], ["flustered", EXPR.flustered], ["blink", { ...EXPR.calm, blink: 1 }]];
  return <AbsoluteFill style={{ background: "#E9E4DA", flexDirection: "row", flexWrap: "wrap" }}>
    {list.map(([n, f], i) => <FaceCell key={i} cast={cast} f={f} label={n} w={216} h={360} />)}
  </AbsoluteFill>;
};
export const HandSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null); const f = useCurrentFrame();
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.fillStyle = "#E9E4DA"; c.fillRect(0, 0, 1920, 1080);
    (["relaxed", "open_talk", "point", "fist", "wave", "grip_prop"] as HandShape[]).forEach((s, i) => drawHand(c, 140 + i * 300, 200, -0.3, 160, s, 6));
    (["relaxed", "fist"] as HandShape[]).forEach((s, i) => drawHand(c, 120 + i * 260, 440, 1.2, 120, s, 5)); // hanging-down variants
    const son = CAST.son; son.drawShoe(c, 400, 700, 520, 240, 1, 7, { ...POSE_DEFAULT, sneakerGlow: 0 }, 0); son.drawShoe(c, 1200, 700, 520, 240, 1, 7, { ...POSE_DEFAULT, sneakerGlow: 1 }, 0);
    CAST.mother.drawShoe(c, 500, 1000, 420, 160, 1, 7, POSE_DEFAULT, 0); CAST.father.drawShoe(c, 1300, 1000, 420, 180, 1, 7, POSE_DEFAULT, 0);
  }, [f]);
  return <AbsoluteFill><canvas ref={ref} width={1920} height={1080} /></AbsoluteFill>;
};

// ---------- H25RoleLineup: family + role presets + seeded extras, front and three-quarter, each with its default prop ----------
const HOLD: Partial<Record<string, ArmPreset>> = { pointer: "pointer", clipboard: "clipboard", coffee_cup: "hold_front", book_notebook: "hold_front", pan_spatula: "cook", tray: "tray", wrench: "wrench", watering_can: "water", basketball: "hold_ball" };
export const LINEUP = ["son", "mother", "father", "chef", "teacher", "student", "friend_a", "doctor", "driver", "extra_3", "extra_8", "extra_21"];
const poseFor = (id: string, view: View): Partial<Pose2D> => {
  const spec = specOf(id), prop = spec.defaultProp && spec.defaultProp !== "none" && spec.defaultProp !== "backpack" ? spec.defaultProp : undefined;
  const tr: ActorTrack = { id, mode: "stand", path: [{ t: 0, p: [0, 0, 0] }], keys: [{ t: 0, view, facing: 1, expr: id.startsWith("extra") ? "calm" : "smirk", arms: (prop && HOLD[prop]) ?? "relaxed" }], prop };
  return resolveActor(tr, 1.2).pose;
};
export const RoleLineup: React.FC = () => {
  const ids = LINEUP, w = 212;
  const row = (view: View) => ids.map((id) => ({ def: castOf(id), label: specOf(id).name === "Extra" ? id : specOf(id).name ?? id, sub: id.startsWith("extra") ? `${specOf(id).archetype} · makeExtra` : `${specOf(id).archetype} · ${view === "front" ? "front" : "3/4"}`, pose: poseFor(id, view) }));
  return <AbsoluteFill style={{ background: "#E9E4DA", padding: "18px 14px", gap: 6 }}>
    <div style={{ font: "800 34px Inter", color: "#16223B", paddingLeft: 8 }}>Hybrid25D cast · family + role presets + seeded extras <span style={{ font: "600 24px Inter", color: "#5A6478" }}>(front / three-quarter)</span></div>
    {(["front", "three_quarter"] as View[]).map((v) => <div key={v} style={{ display: "flex", flexDirection: "row" }}>{row(v).map((c, i) => <Tile key={i} cell={c} w={w} rows={1152} />)}</div>)}
  </AbsoluteFill>;
};
void ROLES; void makeExtra; void buildCast;

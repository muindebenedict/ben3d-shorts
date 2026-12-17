// 2D-only check sheets (no WebGL): cast turnaround + expression sheet + hands/sneakers. Used for stills.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CAST, CastId } from "./cast";
import { drawCharacter, Pose2D, POSE_DEFAULT, drawHand, HandShape } from "./rig2d";
import { face, EXPR, FaceState } from "./face2d";
import { CANVAS_W, CANVAS_H, FOOT_Y, FIG_PX, View } from "./metrics";

type Cell = { cast: CastId; pose?: Partial<Pose2D>; label: string };
const Tile: React.FC<{ cell: Cell; w: number }> = ({ cell, w }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const cv = ref.current!; const c = cv.getContext("2d")!; c.clearRect(0, 0, cv.width, cv.height); drawCharacter(c, CAST[cell.cast], { ...POSE_DEFAULT, ...cell.pose } as Pose2D); }, [cell]);
  return <div style={{ width: w, display: "flex", flexDirection: "column", alignItems: "center" }}>
    <canvas ref={ref} width={CANVAS_W} height={CANVAS_H} style={{ width: w, height: (w * CANVAS_H) / CANVAS_W }} />
    <div style={{ font: "700 22px Inter", color: "#16223B" }}>{cell.label}</div></div>;
};
const views: View[] = ["front", "three_quarter", "side_profile"];
export const CastTurnaround: React.FC = () => {
  const cells: Cell[] = [];
  for (const id of ["son", "mother", "father"] as CastId[]) for (const v of views) cells.push({ cast: id, label: `${id} ${v}`, pose: { view: v, face: face(EXPR.calm) } });
  return <AbsoluteFill style={{ background: "#E9E4DA", flexDirection: "row", flexWrap: "wrap", padding: 10 }}>{cells.map((c, i) => <Tile key={i} cell={c} w={420} />)}</AbsoluteFill>;
};
// head close-up cell: the full canvas is drawn, then cropped (CSS) to the head + shoulders, centred
const FaceCell: React.FC<{ cast: CastId; f: Partial<FaceState>; label: string; w: number; h: number }> = ({ cast, f, label, w, h }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const cv = ref.current!; const c = cv.getContext("2d")!; c.clearRect(0, 0, cv.width, cv.height); drawCharacter(c, CAST[cast], { ...POSE_DEFAULT, view: "front", face: face(f) } as Pose2D); }, [cast, f]);
  const H = FIG_PX * CAST[cast].scale, top = FOOT_Y - H * 1.1, span = H * 0.72, k = (h - 44) / span;
  return <div style={{ width: w, height: h, position: "relative", overflow: "hidden" }}>
    <canvas ref={ref} width={CANVAS_W} height={CANVAS_H} style={{ position: "absolute", width: CANVAS_W * k, height: CANVAS_H * k, left: w / 2 - (CANVAS_W / 2) * k, top: -top * k }} />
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
    const son = CAST.son; son.drawShoe(c, 400, 700, 520, 240, 1, 7, { ...POSE_DEFAULT, sneakerGlow: 0 }, 0); son.drawShoe(c, 1200, 700, 520, 240, 1, 7, { ...POSE_DEFAULT, sneakerGlow: 1 }, 0);
    CAST.mother.drawShoe(c, 500, 1000, 420, 160, 1, 7, POSE_DEFAULT, 0); CAST.father.drawShoe(c, 1300, 1000, 420, 180, 1, 7, POSE_DEFAULT, 0);
  }, [f]);
  return <AbsoluteFill><canvas ref={ref} width={1920} height={1080} /></AbsoluteFill>;
};

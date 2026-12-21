// H25CastLineup: the approval sheet of the character library (characters.ts). 2D only, so it renders in a second.
// Rows: the 11 locked named characters, the 20 reusable crowd people, back views, then states (tints, fading marks) and poses.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { castPresets, crowdPresets, CROWD, CROWD_POSES, CrowdPose, EMO } from "./characters";
import { castOf } from "./roles";
import { drawCharacter, canvasOf, Pose2D } from "./rig2d";
import { resolveActor, ActorKey, ActorTrack } from "./performance";
import { CANVAS_W } from "./metrics";
import { setH25Style } from "./style";

type Cell = { id: string; label: string; sub?: string; key?: Partial<ActorKey>; tr?: Partial<ActorTrack>; pose?: Partial<Pose2D>; t?: number };
const ROWS = 1130; // canvas rows shown per tile (room for raised arms and tall hats)
const Tile: React.FC<{ cell: Cell; w: number }> = ({ cell, w }) => {
  const ref = useRef<HTMLCanvasElement>(null), def = castOf(cell.id), cv = canvasOf(def), k = w / CANVAS_W;
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, CANVAS_W, cv.h);
    const tr: ActorTrack = { id: cell.id, mode: "stand", breathe: false, path: [{ t: 0, p: [0, 0, 0] }], keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "calm", arms: "relaxed", ...cell.key }], ...cell.tr };
    const st = resolveActor(tr, cell.t ?? 1.2, { scale: def.scale, hipY: def.P.hipY, leg: def.P.thigh + def.P.shin }); c.fillStyle = "rgba(60,48,90,0.16)"; c.beginPath(); c.ellipse(CANVAS_W / 2 + 14, cv.foot, 150 * def.scale, 20, 0, 0, 7); c.fill(); drawCharacter(c, def, { ...st.pose, ...cell.pose }); }, [cell]);
  return <div style={{ width: w, display: "flex", flexDirection: "column", alignItems: "center" }}>
    <div style={{ width: w, height: ROWS * k, position: "relative", overflow: "hidden" }}><canvas ref={ref} width={CANVAS_W} height={cv.h} style={{ position: "absolute", left: 0, bottom: 0, width: w, height: cv.h * k }} /></div>
    <div style={{ font: "800 21px Inter", color: "#271B52", whiteSpace: "nowrap" }}>{cell.label}</div><div style={{ font: "800 16px Inter", color: "#6E6590", whiteSpace: "nowrap" }}>{cell.sub ?? " "}</div></div>;
};
const NAMED_KEYS: Record<string, [Partial<ActorKey>, Partial<ActorTrack>?]> = {
  you: [{ expr: "smirk", arms: "hips" }, { pack: {} }], sam: [{ expr: "skeptical", arms: "offer" }, { prop: "duct_tape" }], henderson: [{ expr: "deadpan", arms: "clipboard" }, { prop: "clipboard" }], street_neighbor: [{ expr: "calm", arms: "hug_bag" }, { prop: "groceries" }],
  scooter_rider: [{ expr: "content", arms: "sip" }, { prop: "coffee_cup" }], devon: [{ expr: "smirk", arms: "arms_crossed" }], marcus: [{ expr: "proud", arms: "hips" }], judge_head: [{ expr: "skeptical", arms: "clipboard" }, { prop: "clipboard" }], judge_2: [{ expr: "amused", arms: "clipboard" }, { prop: "clipboard" }],
  judge_3: [{ expr: "calm", arms: "hold_front" }, { prop: "book_notebook" }], nervous_freshman: [{ expr: "worried", arms: "belly" }] };
const crowdCell = (id: string, pose: CrowdPose, v: number, label?: string, sub?: string): Cell => { const P = CROWD_POSES[pose], q = P.vars[v % P.vars.length], go = P.mode === "run" ? 27 : 12; return { id, label: label ?? id, sub: sub ?? crowdPresets[id]?.name ?? castPresets[id]?.name, key: { view: q.view ?? "three_quarter", expr: q.expr, arms: q.arms, stance: P.stance, look: q.look }, tr: { prop: q.prop, back: P.back, ...(P.mode && P.mode !== "stand" ? { mode: P.mode, path: [{ t: 0, p: [0, 0, 0] }, { t: 9, p: [go, 0, 0] }] } : {}) } }; };

export const CastLineup: React.FC = () => {
  setH25Style("v2", true); // same look as the episode
  const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter"));
  useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]);
  if (!ready) return null;
  const mix: [CrowdPose, number][] = [["stand_idle", 0], ["stand_watch", 1], ["stand_idle", 1], ["stand_watch", 0], ["stand_idle", 2], ["stand_watch", 3], ["stand_idle", 3], ["stand_watch", 4], ["stand_watch", 2], ["stand_idle", 4]];
  const rows: [string, Cell[]][] = [
    ["LOCKED NAMED CAST (11)", Object.entries(castPresets).map(([id, s]) => ({ id, label: s.name ?? id, sub: id, key: NAMED_KEYS[id][0], tr: NAMED_KEYS[id][1] }))],
    ["REUSABLE CROWD (20)", CROWD.slice(0, 10).map((id, i) => crowdCell(id, ...mix[i]))], ["", CROWD.slice(10).map((id, i) => crowdCell(id, ...mix[(i * 3 + 1) % 10]))],
    ["BACK VIEWS: every character and preset has one", ["you", "c_ponytail", "c_afro", "c_hood", "c_braids", "c_scarf", "c_capback", "c_locs", "c_mom", "judge_head", "marcus"].map((id, i) => crowdCell(id, i % 4 === 1 ? "back_cheer" : "back_view", i, undefined, "back view"))],
    ["STATES + POSES", [{ id: "sam", label: "embarrassed", sub: "headTint", key: { expr: "flustered", arms: "relaxed" }, pose: { headTint: { col: EMO.embarrassed, k: 0.9 } } }, { id: "devon", label: "rage", sub: "headTint", key: { expr: "angry", arms: "relaxed" }, pose: { headTint: { col: EMO.rage, k: 1 } } },
      { id: "you", label: "fresh bump", sub: "mark swell 1.0", key: { expr: "worried" }, pose: { mark: { kind: "swell", k: 1 } } }, { id: "you", label: "fading, later beat", sub: "mark swell 0.4", key: { expr: "deadpan" }, pose: { mark: { kind: "swell", k: 0.4 } } }, { id: "marcus", label: "scuffed", sub: "mark scuff", key: { expr: "skeptical", arms: "hips" }, pose: { mark: { kind: "scuff", k: 1 } } },
      crowdCell("c_afro", "sit_bleacher", 1, "sit_bleacher", "cheering"), crowdCell("c_beanie", "scatter_react", 1, "scatter_react", "run"), crowdCell("c_spiky", "walk_pass", 1, "walk_pass", "on the phone"), crowdCell("c_puffs", "cheer_hands_up", 0, "cheer_hands_up"), crowdCell("c_cap", "cheer_hands_up", 3, "cheer_hands_up", "sign"), crowdCell("judge_2", "judge_react", 0, "judge_react")]]];
  return <AbsoluteFill style={{ background: "#EFE8DA", padding: "20px 0" }}>
    <div style={{ font: "900 42px Inter", color: "#271B52", padding: "0 30px" }}>Hybrid25D character library</div>
    {rows.map(([title, cells], i) => <div key={i} style={{ marginTop: title ? 12 : 0 }}>{title ? <div style={{ font: "900 24px Inter", color: "#D8543E", padding: "0 30px" }}>{title}</div> : null}<div style={{ display: "flex" }}>{cells.map((c, j) => <Tile key={j} cell={c} w={2880 / cells.length} />)}</div></div>)}
  </AbsoluteFill>;
};

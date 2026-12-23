// "In This CITY, It's FORBIDDEN to Be LATE" (16:9, 1920x1080, 30 fps): one silent film per act plus the cast lineup sheet. Sound is mixed outside Remotion.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage, StageProps } from "../../hybrid25d/Stage";
import "../../hybrid25d/hud";
import "../../hybrid25d/kit3";
import { castOf } from "../../hybrid25d/roles";
import { drawCharacter, canvasOf } from "../../hybrid25d/rig2d";
import { resolveActor, ActorKey, ActorTrack } from "../../hybrid25d/performance";
import { CANVAS_W } from "../../hybrid25d/metrics";
import { setH25Style } from "../../hybrid25d/style";
import { ACT1 } from "./act1";
import { LATE_CAST } from "./cast";

const useInter = () => { const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter")); useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]); return ready; };
export const LateAct1: React.FC<StageProps> = (p) => (useInter() ? <Hybrid25DStage beats={ACT1} cast={LATE_CAST} style="v2" shadowMode="crisp" fluid {...p} /> : null);

// ---------- the lineup: everybody on one floor line, true sizes next to each other ----------
type Cell = { id: string; name: string; sub: string; key?: Partial<ActorKey>; tr?: Partial<ActorTrack> };
const Figure: React.FC<{ cell: Cell; k: number; w: number; h: number; small?: boolean }> = ({ cell, k, w, h, small }) => { const ref = useRef<HTMLCanvasElement>(null), def = castOf(cell.id, LATE_CAST), cv = canvasOf(def), W = CANVAS_W * k;
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, CANVAS_W, cv.h);
    const tr: ActorTrack = { id: cell.id, mode: "stand", breathe: false, path: [{ t: 0, p: [0, 0, 0] }], keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "calm", arms: "relaxed", ...cell.key }], ...cell.tr }, st = resolveActor(tr, 1.2, { scale: def.scale, hipY: def.P.hipY, leg: def.P.thigh + def.P.shin });
    c.fillStyle = "rgba(60,48,90,0.18)"; c.beginPath(); c.ellipse(CANVAS_W / 2 + 14, cv.foot, 165 * def.scale, 22, 0, 0, 7); c.fill(); drawCharacter(c, def, st.pose); });
  return <div style={{ width: w, display: "flex", flexDirection: "column", alignItems: "center" }}><div style={{ width: w, height: h, position: "relative" }}><canvas ref={ref} width={CANVAS_W} height={cv.h} style={{ position: "absolute", left: (w - W) / 2, bottom: 0, width: W, height: cv.h * k }} /></div>
    <div style={{ font: `900 ${small ? 21 : 32}px Inter`, color: "#16223B", whiteSpace: "nowrap" }}>{cell.name}</div><div style={{ font: `800 ${small ? 15 : 19}px Inter`, color: "#6E6590", whiteSpace: "nowrap" }}>{cell.sub}</div></div>; };
export const LEADS: Cell[] = [
  { id: "you", name: "You", sub: "duck pajamas", key: { expr: "sheepish", arms: "relaxed" } },
  { id: "brick", name: "Officer Brick", sub: "big, heavy, tired", key: { expr: "exhausted", arms: "wipe_brow" } },
  { id: "bean", name: "Officer Bean", sub: "small, quick, juice box", key: { expr: "innocent", arms: "hold_front_one" }, tr: { prop: "juice_box" } },
  { id: "nora", name: "Nora", sub: "big sister", key: { expr: "smug", arms: "hips" } },
  { id: "okoro", name: "Mr. Okoro", sub: "geography", key: { expr: "deadpan", arms: "read_two", look: [0, 0.6] }, tr: { prop: "book" } },
  { id: "bath_man", name: "Bathtub man", sub: "still holding the shampoo", key: { expr: "content", arms: "hold_front_one" }, tr: { prop: "shampoo" } }];
export const OTHERS: Cell[] = [
  { id: "half_groom", name: "Groom", sub: "half a haircut", key: { expr: "sheepish", view: "front" } }, { id: "bride", name: "Bride", sub: "left side only", key: { expr: "deadpan", arms: "hold_front_one" }, tr: { prop: "bouquet" } }, { id: "photographer", name: "Photographer", sub: "wedding", key: { expr: "calm", arms: "hold_face" }, tr: { prop: "camera" } },
  { id: "bus_driver", name: "Bus driver", sub: "seen it all", key: { expr: "content", arms: "relaxed" } }, { id: "cop_a", name: "Late Police", sub: "team two", key: { expr: "stern", arms: "hips" } }, { id: "cop_b", name: "Late Police", sub: "team two", key: { expr: "calm", arms: "relaxed" } }, { id: "nora_kid", name: "Little Nora", sub: "year 1", key: { expr: "determined", arms: "hips" } }, { id: "you_hoodie", name: "You", sub: "everyday look, later acts", key: { expr: "smirk", arms: "relaxed" } }];
export const LateCastLineup: React.FC = () => { setH25Style("v2", true, true); return useInter() ? <AbsoluteFill style={{ background: "linear-gradient(#FBEFD6 0 58%, #F0DDB4 58% 100%)" }}>
  <div style={{ display: "flex", justifyContent: "center", paddingTop: 24 }}>{LEADS.map((c) => <Figure key={c.id} cell={c} k={0.565} w={306} h={590} />)}</div>
  <div style={{ height: 3, background: "#D9C08C", margin: "16px 60px 0" }} />
  <div style={{ display: "flex", justifyContent: "center" }}>{OTHERS.map((c) => <Figure key={c.id} cell={c} k={0.275} w={228} h={318} small />)}</div></AbsoluteFill> : null; };

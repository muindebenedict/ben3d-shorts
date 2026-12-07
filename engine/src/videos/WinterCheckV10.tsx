// v10.1 winter kit reference stills.  WinterLineup (1440x1280, 1 frame): WINTER_CAST + the new puppet traits
// (puffer, beanie, scarf, sleep / drowsy moods, shiver + drag actions, snow piles, cold breath, lie stance).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { drawPuppet, Look, Pose, INK8 } from "../style/puppet";
import { setStyleV10 } from "../style/kit";
import { WINTER_CAST as C } from "../style/winter";

type Tile = { look: Look; pose: Partial<Pose>; label: string; wide?: boolean; hk?: number };
const ROWS: { h: number; tiles: Tile[] }[] = [
  { h: 640, tiles: [
    { look: C.dad, pose: { mood: "focus", action: "drag", lightDir: 1, coldBreath: 1, snow: 0.6, armR: [0.18, 0.6], armL: [0.05, 0.62] }, label: "dad · drag" },
    { look: C.mom, pose: { mood: "worry", action: "shiver", lightDir: 1, coldBreath: 1, snow: 1 }, label: "mom · shiver+snow" },
    { look: C.girl, pose: { mood: "sad", action: "shiver", lightDir: 1, coldBreath: 0.8, snow: 0.8 }, label: "girl · shiver", hk: 0.68 },
    { look: C.boy, pose: { mood: "drowsy", lightDir: 1 }, label: "boy · drowsy", hk: 0.6 },
    { look: C.neighbor, pose: { mood: "laugh", talking: true, lightDir: -1, arms: "point" }, label: "neighbor · laugh" },
    { look: C.neighborWife, pose: { mood: "smile", lightDir: -1 }, label: "neighbor wife" },
  ] },
  { h: 640, tiles: [
    { look: C.neighborKid, pose: { mood: "sleep", lightDir: -1 }, label: "kid · sleep", hk: 0.62 },
    { look: C.medic, pose: { mood: "focus", lightDir: 1, action: "run" }, label: "medic · run" },
    { look: C.medic2, pose: { mood: "shock", lightDir: 1 }, label: "medic 2" },
    { look: C.mom, pose: { mood: "sleep", stance: "lie", lightDir: 1 }, label: "mom · lie+sleep", wide: true },
    { look: C.dad, pose: { mood: "beam", lightDir: 1, coldBreath: 1, snow: 1, faceTint: "#6aa8ff" }, label: "dad · frozen tint" },
  ] },
];
export const WinterLineup: React.FC = () => {
  setStyleV10(); const f = useCurrentFrame(); const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const g = ref.current!.getContext("2d")!; g.fillStyle = "#dfe8f6"; g.fillRect(0, 0, 1440, 1280);
    let y0 = 0;
    ROWS.forEach((row) => {
      const n = row.tiles.length, cw = 1440 / n;
      row.tiles.forEach((tl, i) => {
        const H = Math.round((row.h - 60) * (tl.hk ?? 1)), Wt = Math.round(H * (tl.wide ? 1.5 : 2 / 3)), tile = document.createElement("canvas"); tile.width = Wt; tile.height = H;
        drawPuppet(tile.getContext("2d")!, Wt, H, tl.look, { t: 20 + f * 7 + i * 13, ...tl.pose } as Pose);
        const top = y0 + row.h - 54 - H, x = i * cw + (cw - Wt) / 2, feet = top + H * 0.983;
        g.fillStyle = "rgba(30,23,20,.12)"; g.beginPath(); g.ellipse(i * cw + cw / 2, feet, cw * 0.28, 10, 0, 0, 7); g.fill();
        g.strokeStyle = "#8a9ab8"; g.lineWidth = 4; g.beginPath(); g.moveTo(i * cw + 16, feet); g.lineTo((i + 1) * cw - 16, feet); g.stroke();
        g.drawImage(tile, x, top);
        g.fillStyle = INK8; g.font = "800 22px Inter, Arial"; g.textAlign = "center"; g.fillText(tl.label, i * cw + cw / 2, y0 + row.h - 14);
      });
      y0 += row.h;
    });
  });
  return <AbsoluteFill style={{ background: "#dfe8f6" }}><canvas ref={ref} width={1440} height={1280} style={{ width: 1440, height: 1280 }} /></AbsoluteFill>;
};

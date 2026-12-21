// cutaways: two tiny booths for the dial demos. Booth A (x 0): two brick walls 0.86 m apart to wedge between (300 %).
// Booth B (x 12): bathroom tile corner (1000 %). Reused by any "what does N % do" insert.
import { SetBatch, V3 } from "../kit3d";
import { floor, TX, lam, windowPane, board, sign, T } from "./common";
export const CUT = { center: [6, 0, 0] as V3, gap: 0.86, tile: 12 };
export function makeCutaways() {
  const b = new SetBatch(); floor(b, T.concrete(), 0, 0, 9, 8, 3); b.box(lam("#8FB7CE"), [0, 3, -3], [9, 7, 0.1]); for (let i = 0; i < 5; i++) b.box(lam("#A9CBDD"), [-2 + i * 1.1, 1.1 + i * 0.7, -2.94], [0.6, 0.14, 0.02]);
  for (const s of [-1, 1]) b.box(lam("#ffffff", { map: TX.brick(s < 0 ? "#C97A55" : "#B96C4B") }), [s * (CUT.gap / 2 + 1.0), 3, -0.2], [2.0, 7, 1.5], [0, 0, 0], 1.4); b.decal(0, 0, 1.0, 1.4, 0, 0.5, false);
  const X = CUT.tile; floor(b, TX.tiles("#FFFFFF", "#BFE0E2"), X, 0, 8, 7, 0.9); b.box(lam("#ffffff", { map: TX.tiles("#EAF6F5", "#DDEFEF") }), [X, 1.7, -2], [8, 3.4, 0.12], [0, 0, 0], 0.7); b.box(lam("#6FB3B8"), [X, 1.35, -1.93], [8, 0.1, 0.03]);
  b.box(lam("#FBFBF8"), [X + 1.9, 0.78, -1.6], [1.0, 0.16, 0.55]); b.box(lam("#E6E9E8"), [X + 1.9, 0.36, -1.7], [0.2, 0.72, 0.2]); board(b, sign("mirror", 64, 64, "#CDE9F0", []), [X + 1.9, 1.75, -1.92], 0.9, 0.95); b.box(lam("#E8845A"), [X - 2.2, 1.5, -1.88], [0.6, 0.9, 0.05]); b.box(lam("#C9CDD1"), [X - 2.2, 1.98, -1.86], [0.8, 0.04, 0.05]); windowPane(b, X - 0.4, 2.2, -1.93, 0.9, 0.7);
  b.box(lam("#F2D7A6"), [X + 2.6, 0.015, 0.4], [1.0, 0.03, 0.6], [0, 0, 0], 1, false);
  return b;
}

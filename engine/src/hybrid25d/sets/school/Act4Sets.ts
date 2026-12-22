// Act 4-5 set: Gym A for the runaway volcano. The Act 3 fair without Sam's booth (it moves: item "booth"), with the judges' table
// and the podium dragged into the aisle behind it, and Mr. Henderson's rubber WALK mat laid in front of the EXIT double doors,
// square to the cart's last heading (itemMath FIN / F).
import type { V3 } from "../kit3d";
import { makeGymA, project, judgesTable, GYM } from "./GymA";
import { FAIR, fairBase, podiumAt } from "./Act3Sets";
import { mat, rbox, quad, contact, glow, ao, brickM, paintM } from "./look";
import { TX } from "./common";
import { sg } from "./Bedroom";
import { wallClock } from "./kitA2";
import { FIN, F } from "../../itemMath";

export const FIN_JUDGES: V3 = [8.6, 0, 1.75], FIN_PODIUM: V3 = [12.0, 0, 1.75];
/** Sam's booth stays an item, so the set never shows two of them. open = without the judges' table and the podium, for cameras that stand
 *  on the viewer's side of the cart's last heading (the table would sit right in front of the lens) */
export function makeGymFinale(open = false, cups = true) {
  const b = makeGymA({ drop: [-13.4, 12.8], noJudges: true, noGrab: true }); fairBase(b); FAIR.rowA.forEach((x, i) => project(b, x, -0.3, [1, 3, 4][i]));
  if (!open) { judgesTable(b, FIN_JUDGES[0], FIN_JUDGES[2]); podiumAt(b, FIN_PODIUM, cups); }
  wallClock(b, -4.2, 4.55, -8.43, 2, 2); ao(b, [-4.2, 4.0, -8.43], 1.0, 0.5, [0, 0, Math.PI], 0.4);
  // front wall (behind the usual camera line): seen when the camera looks back past the cart
  { const Z = 12.85, HB = 8.8; b.box(brickM("#E9D5AE", "#C6B08C", 0.75, 8, 4), [0, HB / 2, Z], [44, HB, 0.3], [0, 0, 0], 2.0, false); b.box(brickM("#3C86C6", "#2B669C", 0.4, 8, 4), [0, 0.98, Z - 0.18], [44, 1.96, 0.08], [0, 0, 0], 2.0, false); b.box(paintM("#F7C533"), [0, 2.02, Z - 0.2], [44, 0.16, 0.14], [0, 0, 0], 1, false); b.box(mat("#4A3A42"), [0, 0.1, Z - 0.23], [44, 0.2, 0.1], [0, 0, 0], 1, false); }
  // the giant ribbed mat: the same rubber and lettering as in Acts 2-3, long side along the cart's path
  { const m = FIN.mat, p = F(m.u, 0, m.v), R: V3 = [0, FIN.yaw, 0]; b.geo(mat("#2A2A34"), rbox(m.len, 0.04, m.w, 0.018), [p[0], 0.02, p[2]], R, [1, 1, 1], false); const g = quad(m.len - 0.14, m.w - 0.14); g.rotateX(-Math.PI / 2); b.geo(mat("#ffffff", { t: sg(TX.rubber()) }), g, [p[0], 0.0415, p[2]], R, [1, 1, 1], false); contact(b, [p[0] + 0.03, -0.004, p[2]], m.len + 0.5, m.w + 0.4, 0.75, 0, FIN.yaw); }
  for (let x = -11.4; x < 9; x += 2.6) glow(b, [x, 0.013, FAIR.lane], 2.2, 1.1, [-Math.PI / 2, 0, 0], "#FFF6DA", 0.24);
  return b;
}
export const FINALE = { center: [4, 0, -1.5] as V3, stands: GYM.stands };

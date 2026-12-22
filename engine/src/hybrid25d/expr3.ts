// Hybrid25D expression pack 3: 40 named expressions on top of EXPR (face2d.ts merges them; names never collide with v1/v2).
// One read per face: brows say the emotion, eyes the strength, mouth the sound. Overlays (fx) are the comedy volume knob.
import type { FaceState } from "./face2d";
const B = (h: number, tilt: number, arch: number) => ({ h, tilt, arch }), both = (h: number, tilt: number, arch: number) => ({ browA: B(h, tilt, arch), browB: B(h, tilt, arch) });
const M = (w: number, h: number, lift: number, round = 0, teeth = 0, tongue = 0, dx = 0) => ({ mouth: "para" as const, mouthP: { w, h, lift, round, teeth, tongue, dx } });
export const EXPR3: Record<string, Partial<FaceState>> = {
  // ---------- fear + shock ----------
  terrified: { eyes: "wide_white", lid: 0, pupil: 0.24, mouth: "grit", ...both(0.075, 0.42, 0.25), fx: { gloom: 0.8, tremble: 1, flying: 0.7 } },
  panicked: { eyes: "wide_white", lid: 0, pupil: 0.36, mouth: "yell", open: 0.6, ...both(0.08, 0.36, 0.4), fx: { flying: 1 } },
  dumbfounded: { eyes: "wide_white", lid: 0, pupil: 0.42, ...M(0.13, 0.2, 0, 1), browA: B(0.075, 0.08, 0.55), browB: B(0.095, 0.02, 0.6) },
  blank: { eyes: "dot", ...M(0.12, 0, 0), ...both(0.03, 0.05, 0.2) },
  startled: { eyes: "wide_white", lid: 0, pupil: 0.5, ...M(0.1, 0.13, 0, 1), ...both(0.07, 0.12, 0.5), shock: 1 },
  uneasy: { eyes: "lidded", lid: 0.24, lidTilt: 0.18, look: [0.6, 0.1], mouth: "wavy", ...both(0.03, 0.3, 0.15), sweat: 0.7, sweatLow: true },
  // ---------- sadness ----------
  tearful: { eyes: "tearful", ...M(0.17, 0, -0.07), ...both(0.045, 0.5, 0.2), fx: { tremble: 0.5 } },
  crying: { eyes: "tearful", mouth: "sob", open: 0.3, ...both(0.045, 0.55, 0.15), fx: { tears: 0.8, tremble: 0.6 }, blush: 0.25 },
  sobbing: { eyes: "closed_tight", mouth: "sob", open: 1, ...both(0.03, 0.58, 0.1), fx: { tears: 1, tremble: 1 }, blush: 0.35 },
  sad: { eyes: "lidded", lid: 0.4, lidTilt: 0.32, look: [0, 0.35], ...M(0.17, 0, -0.065), ...both(0.02, 0.42, 0.15) },
  crushed: { eyes: "lidded", lid: 0.56, lidTilt: 0.3, look: [0, 0.6], ...M(0.15, 0, -0.05), ...both(0.0, 0.4, 0.1), fx: { gloom: 1 } },
  guilty: { eyes: "lidded", lid: 0.36, lidTilt: 0.24, look: [-0.75, 0.25], mouth: "bite_lip", ...both(0.025, 0.36, 0.2), sweat: 0.4, sweatLow: true },
  begging: { eyes: "begging", ...M(0.12, 0, -0.03), ...both(0.075, 0.48, 0.3), fx: { tremble: 0.35 } },
  // ---------- anger ----------
  glare: { eyes: "lidded", lid: 0.36, lidTilt: -0.34, ...M(0.18, 0, -0.045), ...both(-0.035, -0.44, 0.05) },
  furious: { eyes: "lidded", lid: 0.3, lidTilt: -0.42, pupil: 0.72, mouth: "grit", ...both(-0.045, -0.6, 0), fx: { vein: 1, steam: 1 }, blush: 0.75 },
  shouting: { eyes: "lidded", lid: 0.26, lidTilt: -0.36, pupil: 0.8, mouth: "yell", open: 0.7, ...both(-0.03, -0.55, 0.05), fx: { vein: 0.8 } },
  seething: { eyes: "lidded", lid: 0.44, lidTilt: -0.3, mouth: "wavy", ...both(-0.045, -0.42, 0), fx: { vein: 0.8, tremble: 0.7 } },
  annoyed: { eyes: "lidded", lid: 0.5, lidTilt: -0.1, look: [0.65, -0.1], mouth: "side_pull", browA: B(-0.03, -0.16, 0.05), browB: B(0.0, -0.1, 0.1) },
  disgusted: { eyes: "lidded", lid: 0.46, under: 0.75, look: [0.35, 0.2], mouth: "wavy", browA: B(-0.03, -0.3, 0.05), browB: B(0.045, -0.12, 0.35) },
  pouting: { eyes: "lidded", lid: 0.4, lidTilt: -0.14, look: [-0.65, 0], mouth: "pout", ...both(-0.02, -0.24, 0.1), blush: 0.3 },
  // ---------- joy ----------
  laughing: { eyes: "squeeze", ...M(0.36, 0.34, 0.1, 0, 0.4, 1), ...both(0.045, 0.08, 0.45) },
  laughing_tears: { eyes: "squeeze", ...M(0.38, 0.4, 0.1, 0, 0.4, 1), ...both(0.05, 0.12, 0.45), fx: { drop: 0.35, flying: 0.5 }, blush: 0.3 },
  delighted: { eyes: "begging", ...M(0.32, 0.24, 0.1, 0, 0.3, 1), ...both(0.07, 0.06, 0.55), sparkle: 1 },
  starstruck: { eyes: "star", ...M(0.33, 0.28, 0.1, 0, 0.3, 1), ...both(0.07, 0.05, 0.55), sparkle: 0.8 },
  lovestruck: { eyes: "heart", ...M(0.24, 0.1, 0.08, 0, 0, 0.6), ...both(0.055, 0.14, 0.55), fx: { hearts: 1 }, blush: 0.45 },
  cheeky: { eyes: "wink", lid: 0.3, mouth: "tongue_out", browA: B(0.0, 0, 0.3), browB: B(0.075, 0, 0.6) },
  relieved: { eyes: "closed_soft", ...M(0.2, 0.09, 0.05, 0.3, 0, 0.4), ...both(0.03, 0.26, 0.4), sweat: 0.35, sweatLow: true },
  mischief: { eyes: "lidded", lid: 0.4, lidTilt: -0.24, under: 0.3, mouth: "grin_teeth", browA: B(-0.02, -0.34, 0.2), browB: B(0.05, -0.22, 0.45) },
  smug: { eyes: "lidded", lid: 0.54, under: 0.25, look: [0.4, -0.05], ...M(0.24, 0, 0.09, 0, 0, 0, 0.06), browA: B(0.02, 0, 0.35), browB: B(0.075, 0, 0.6) },
  innocent: { eyes: "begging", mouth: "whistle", look: [0.6, -0.6], ...both(0.075, 0.12, 0.6), fx: { notes: 1 } },
  // ---------- tired, ill, pain ----------
  sleepy: { eyes: "lidded", lid: 0.7, lidTilt: 0.12, look: [0, 0.4], ...M(0.12, 0, -0.01), ...both(0.03, 0.12, 0.25) },
  exhausted: { eyes: "lidded", lid: 0.62, lidTilt: 0.14, look: [0, 0.35], ...M(0.15, 0.05, -0.04, 0.2), ...both(0.0, 0.2, 0.1), fx: { bags: 1 } },
  yawning: { eyes: "closed_tight", ...M(0.24, 0.42, 0, 0.75, 0, 1), ...both(0.06, 0.25, 0.4), fx: { drop: 0.08 } },
  asleep: { eyes: "closed_soft", ...M(0.09, 0.05, 0, 1), ...both(0.02, 0.08, 0.3), fx: { snot: 1 } },
  dizzy: { eyes: "dizzy", mouth: "wavy", ...both(0.04, 0.3, 0.2), fx: { orbit: 1 } },
  knocked_out: { eyes: "x_out", mouth: "tongue_out", ...both(0.03, 0.2, 0.2), fx: { orbit: 1 } },
  sick: { eyes: "lidded", lid: 0.52, lidTilt: 0.2, under: 0.35, mouth: "puffed", ...both(0.01, 0.36, 0.1), sweat: 0.6, sweatLow: true },
  pained: { eyes: "closed_tight", mouth: "grit", ...both(-0.02, -0.35, 0.05), sweat: 0.5, sweatLow: true },
  freezing: { eyes: "lidded", lid: 0.4, lidTilt: 0.2, mouth: "grit", ...both(0.02, 0.36, 0.1), fx: { chill: 1, tremble: 1 } },
  // ---------- thinking + social ----------
  suspicious: { eyes: "lidded", lid: 0.5, under: 0.7, look: [0.75, 0], ...M(0.14, 0, -0.01), browA: B(-0.03, -0.2, 0.05), browB: B(0.035, -0.1, 0.3) },
  side_eye: { eyes: "lidded", lid: 0.44, look: [-1, 0], ...M(0.14, 0, 0), browA: B(0.0, 0, 0.1), browB: B(0.03, 0, 0.3) },
  curious: { eyes: "lidded", lid: 0.12, look: [0.35, -0.1], ...M(0.09, 0, 0.03), browA: B(0.03, 0.04, 0.35), browB: B(0.075, 0.02, 0.55) },
  stern: { eyes: "lidded", lid: 0.3, lidTilt: -0.12, ...M(0.13, 0, -0.012), ...both(-0.02, -0.2, 0.12) },
  nervous: { eyes: "lidded", lid: 0.1, pupil: 0.82, look: [0.4, 0.05], mouth: "wavy", ...both(0.05, 0.32, 0.3), sweat: 0.5, sweatLow: true },
  sheepish: { eyes: "lidded", lid: 0.26, lidTilt: 0.1, look: [-0.55, 0.2], mouth: "side_pull", ...both(0.055, 0.3, 0.35), blush: 0.5 },
  puzzled: { eyes: "lidded", lid: 0.24, look: [0.3, -0.35], mouth: "side_pull", browA: B(-0.025, -0.14, 0.05), browB: B(0.085, 0.06, 0.6), fx: { question: 1 } },
  idea: { eyes: "wide_glossy", ...M(0.24, 0.12, 0.08, 0, 0.3, 0.6), ...both(0.08, 0.04, 0.6), fx: { bulb: 1 } },
  determined: { eyes: "lidded", lid: 0.3, lidTilt: -0.24, ...M(0.2, 0, 0.02), ...both(-0.025, -0.34, 0.1) },
  bored: { eyes: "lidded", lid: 0.6, look: [-0.5, 0.1], ...M(0.17, 0, -0.02), ...both(-0.005, 0.03, 0.05) },
  embarrassed: { eyes: "lidded", lid: 0.24, lidTilt: 0.14, look: [-0.8, 0.35], mouth: "wavy", ...both(0.045, 0.36, 0.2), blush: 0.9 },
  kiss: { eyes: "closed_soft", mouth: "whistle", ...both(0.04, 0.1, 0.5), blush: 0.35 },
  eating: { eyes: "half_lid", lid: 0.34, mouth: "chew", open: 0.25, ...both(0.02, 0.04, 0.35) },
  squished: { eyes: "wide_glossy", mouth: "pout", ...both(0.05, 0.24, 0.3), fx: { press: 1 } },
};

// Shared metrics: every character canvas is the same size and the same world size, so heights stay consistent.
export const CANVAS_W = 768, CANVAS_H = 1024;      // logical px (drawn at DPR for sharp 1080p contours)
export const FOOT_Y = 992;                        // canvas y of the ground line (feet)
export const FIG_PX = 850;                        // px height of a height-scale 1.00 figure (mother)
export const WORLD_FIG_H = 1.64;                  // metres for scale 1.00
export const PLANE_H = (CANVAS_H / FIG_PX) * WORLD_FIG_H, PLANE_W = PLANE_H * CANVAS_W / CANVAS_H;
export const FOOT_V = (CANVAS_H - FOOT_Y) / CANVAS_H; // plane bottom offset so feet sit exactly at y = 0
export const FPS = 30;
export const BALL_R = 0.072 * 1.45;              // v1.5 basketball radius (x figure height): a real basketball next to the cast, not a handball
export const BALL_R3 = 0.135 * 1.45;             // 3D shot-ball sprite half-size (visible radius = 56/64 of it = 0.171 m, rim inner radius 0.218 m)
export type View = "front" | "three_quarter" | "side_profile";
export const viewK = (v: View) => (v === "front" ? 0 : v === "three_quarter" ? 0.5 : 1);
// body proportions in figure-height units (y measured up from the ground)
export type Proportions = { headTop: number; chin: number; headW: number; shoulderY: number; shoulderW: number; hipY: number; hipW: number;
  thigh: number; shin: number; upperArm: number; foreArm: number; hand: number; limbW: number; armW: number; shoeL: number; shoeH: number };
export const BASE_PROP: Proportions = { headTop: 1.0, chin: 0.645, headW: 0.34, shoulderY: 0.6, shoulderW: 0.125, hipY: 0.365, hipW: 0.06,
  thigh: 0.165, shin: 0.165, upperArm: 0.13, foreArm: 0.12, hand: 0.052, limbW: 0.07, armW: 0.062, shoeL: 0.11, shoeH: 0.05 };

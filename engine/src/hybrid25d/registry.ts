// Extension points for episode content. The Stage looks unknown set / item / hud ids up here, so an episode adds sets,
// 3D hero props and overlays without touching Stage.tsx or the v1.5 comps. Register once at module load.
import type React from "react";
import type { SetBatch } from "./sets/kit3d";
import type { V3 } from "./runtime";

export type SetDef = { make: () => SetBatch; center: V3; bounds: number; interior?: boolean; haze: [number, number]; light: number; tint?: string; ground?: number };
export type ItemPath = { t: number; p: V3; ease?: "out" | "in" | "inout" }[];
export type ItemSpec = { kind: string; path?: ItemPath; [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type HudSpec = { kind: string; [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type ItemProps = { it: ItemSpec; t: number; tint: string; shadow: number };
export type HudProps = { o: HudSpec; t: number; t0: number; w: number; h: number; proj: (p: V3) => { x: number; y: number; visible: boolean }; metre: (p: V3) => number; at: (id: string) => V3 | undefined };
export const EXTRA_SETS: Record<string, SetDef> = {};
export const ITEMS: Record<string, React.FC<ItemProps>> = {};
export const HUD: Record<string, React.FC<HudProps>> = {};
export const registerSet = (id: string, d: SetDef) => { EXTRA_SETS[id] = d; };
export const registerItem = (id: string, c: React.FC<ItemProps>) => { ITEMS[id] = c; };
export const registerHud = (id: string, c: React.FC<HudProps>) => { HUD[id] = c; };

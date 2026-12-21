// Renders a built SetBatch: one mesh per material group (+ caster flag). "baked" = static 1024 shadow map (casters/receivers),
// "decal" = all painted ground shadows as ONE extra mesh and no shadow map at all.
import React, { useMemo } from "react";
import { SetBatch, decalMaterial } from "./kit3d";
import { ShadowMode } from "../runtime";
type Built = { parts: ReturnType<SetBatch["build"]>; decals: ReturnType<SetBatch["decalGeo"]> };
const CACHE = new Map<string, Built>(); // built once per browser tab: cutting back to a set costs nothing
export const SetMeshes: React.FC<{ make: () => SetBatch; mode: ShadowMode; id: string }> = ({ make, mode, id }) => {
  const built = useMemo(() => { let c = CACHE.get(id); if (!c) { const b = make(); c = { parts: b.build(), decals: b.decalGeo() }; CACHE.set(id, c); } return c; }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (<>
    {built.parts.map((p, i) => <mesh key={i} geometry={p.geo} material={p.mat} castShadow={mode !== "decal" && p.cast} receiveShadow={mode !== "decal" && !p.mat.userData.noRecv} />)}
    {mode !== "baked" && built.decals ? <mesh geometry={built.decals} material={decalMaterial()} renderOrder={1} /> : null}
  </>);
};

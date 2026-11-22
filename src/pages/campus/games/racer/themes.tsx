
export type ThemeCfg = { ground: string; tree: "palm" | "round"; crown: string; bus: string; double: boolean; sign: string };
export const CAMPUS_THEME: ThemeCfg = { ground: "#5a9a45", tree: "round", crown: "#2f7d32", bus: "#7c3aed", double: false, sign: "PURPOSE AVENUE" };

export function Bus({ cfg }: { cfg: ThemeCfg }) {
  return (
    <group>
      <mesh position={[0, 1.3, 0]}><boxGeometry args={[2.6, 2, 7]} /><meshStandardMaterial color={cfg.bus} /></mesh>
      {cfg.double && <mesh position={[0, 3.2, 0]}><boxGeometry args={[2.6, 1.8, 7]} /><meshStandardMaterial color={cfg.bus} /></mesh>}
      <mesh position={[0, 1.7, 0]}><boxGeometry args={[2.66, 0.6, 6]} /><meshStandardMaterial color="#1e293b" /></mesh>
      {cfg.double && <mesh position={[0, 3.4, 0]}><boxGeometry args={[2.66, 0.6, 6]} /><meshStandardMaterial color="#1e293b" /></mesh>}
      {!cfg.double && <mesh position={[0, 0.8, 0]}><boxGeometry args={[2.66, 0.35, 7.02]} /><meshStandardMaterial color="#111827" /></mesh>}
    </group>
  );
}

export function Tree({ cfg, s }: { cfg: ThemeCfg; s: number }) {
  if (cfg.tree === "palm") {
    return (
      <group scale={s}>
        <mesh position={[0, 2.5, 0]}><cylinderGeometry args={[0.25, 0.4, 5]} /><meshStandardMaterial color="#8b6b43" /></mesh>
        <mesh position={[0, 5.2, 0]} scale={[2.6, 0.6, 2.6]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={cfg.crown} /></mesh>
      </group>
    );
  }
  return (
    <group scale={s}>
      <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.3, 0.4, 2.4]} /><meshStandardMaterial color="#6b4423" /></mesh>
      <mesh position={[0, 3.6, 0]}><sphereGeometry args={[2, 8, 6]} /><meshStandardMaterial color={cfg.crown} /></mesh>
    </group>
  );
}

function Block({ p, size, color }: { p: [number, number, number]; size: [number, number, number]; color: string }) {
  return <mesh position={[p[0], p[1] + size[1] / 2, p[2]]}><boxGeometry args={size} /><meshStandardMaterial color={color} /></mesh>;
}

// Simple campus buildings beside the road.
export function Landmarks() {
  return (
    <group>
      <Block p={[-48, 0, 12]} size={[20, 8, 10]} color="#ede9fe" />
      <Block p={[-48, 8, 12]} size={[21, 1, 11]} color="#5b21b6" />
      <Block p={[45, 0, -20]} size={[14, 5, 7]} color="#dcfce7" />
      <Block p={[45, 5, -20]} size={[15, 0.8, 8]} color="#15803d" />
    </group>
  );
}

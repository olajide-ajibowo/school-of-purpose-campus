import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { ControlStore } from "../racer/audio.ts";
import { GRID, HALF, ROAD, SIZE, TOWER, pushOut, roadLine, trafficPos, type Box, type City } from "./city-map.ts";
import type { Mission } from "./missions.ts";

export type Ride = "car" | "bike";
export type CityPhase = "menu" | "driving" | "paused" | "finished";
export type CityHud = {
  x: number; z: number; heading: number; speed: number; time: number; score: number;
  mission: number; sparks: number; distance: number; message: string | null;
};
export type CityEvent = "spark" | "hit" | "hazard" | "mission" | "finish";

type Props = {
  city: City;
  phaseRef: MutableRefObject<CityPhase>;
  controls: ControlStore;
  ride: Ride;
  low: boolean;
  missions: Mission[];
  warnings: string[];
  onHud: (h: CityHud) => void;
  onEvent: (e: CityEvent) => void;
  onFinish: (score: number, time: number) => void;
};

const RIDES = {
  car: { max: 30, accel: 15, steer: 1.9, radius: 1.7, hitKeep: 0.35 },
  bike: { max: 34, accel: 19, steer: 2.5, radius: 1.0, hitKeep: 0.2 },
} as const;

const tmp = new THREE.Object3D();
const tmpColor = new THREE.Color();

function Boxes({ boxes }: { boxes: Box[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    boxes.forEach((b, i) => {
      tmp.position.set(b.x, b.h / 2, b.z);
      tmp.scale.set(b.w, b.h, b.d);
      tmp.rotation.set(0, 0, 0);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
      mesh.setColorAt(i, tmpColor.set(b.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [boxes]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, boxes.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}

function Trees({ city }: { city: City }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    city.trees.forEach((t, i) => {
      tmp.position.set(t.x, 3, t.z);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [city]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, city.trees.length]}>
      <coneGeometry args={[2.4, 6, 7]} />
      <meshStandardMaterial color="#15803d" />
    </instancedMesh>
  );
}

function Ground({ city }: { city: City }) {
  const roads = useMemo(() => Array.from({ length: GRID + 1 }, (_, i) => roadLine(i)), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]}>
        <planeGeometry args={[SIZE + 200, SIZE + 200]} />
        <meshStandardMaterial color="#86a86b" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color="#cfcac2" />
      </mesh>
      {roads.map((r) => (
        <group key={r}>
          <mesh rotation-x={-Math.PI / 2} position={[r, 0.02, 0]}>
            <planeGeometry args={[ROAD, SIZE]} />
            <meshStandardMaterial color="#3f3f46" />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, r]}>
            <planeGeometry args={[SIZE, ROAD]} />
            <meshStandardMaterial color="#3f3f46" />
          </mesh>
        </group>
      ))}
      {city.parks.map((p, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[p.x, 0.04, p.z]}>
          <planeGeometry args={[38, 38]} />
          <meshStandardMaterial color="#4ade80" />
        </mesh>
      ))}
    </group>
  );
}

function Landmarks({ city }: { city: City }) {
  return (
    <group>
      {city.landmarks.map((l) => (
        <group key={l.id} position={[l.x, 0, l.z]}>
          <mesh position={[0, 1, 0]}>
            <boxGeometry args={[20, 2, 20]} />
            <meshStandardMaterial color="#e5e7eb" />
          </mesh>
          <mesh position={[0, l.h / 2 + 2, 0]}>
            <cylinderGeometry args={[6, 8, l.h, 8]} />
            <meshStandardMaterial color={l.color} roughness={0.5} />
          </mesh>
          <mesh position={[0, l.h + 4, 0]}>
            <sphereGeometry args={[4, 16, 12]} />
            <meshStandardMaterial color={l.color} emissive={l.color} emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}
      <group position={[TOWER.x, 0, TOWER.z]}>
        <mesh position={[0, TOWER.h / 2, 0]}>
          <boxGeometry args={[18, TOWER.h, 18]} />
          <meshStandardMaterial color="#fef3c7" metalness={0.2} roughness={0.4} />
        </mesh>
        <mesh position={[0, TOWER.h + 6, 0]}>
          <coneGeometry args={[9, 12, 4]} />
          <meshStandardMaterial color="#facc15" emissive="#f59e0b" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function Vehicle({ ride, color }: { ride: Ride; color: string }) {
  if (ride === "bike") {
    return (
      <group>
        <mesh position={[0, 0.9, 0]}><boxGeometry args={[0.5, 0.6, 2.2]} /><meshStandardMaterial color={color} /></mesh>
        <mesh position={[0, 1.9, -0.2]}><boxGeometry args={[0.7, 1.2, 0.6]} /><meshStandardMaterial color="#1f2937" /></mesh>
        <mesh position={[0, 2.7, -0.15]}><sphereGeometry args={[0.38, 12, 10]} /><meshStandardMaterial color="#f8fafc" /></mesh>
        {[0.95, -0.95].map((z) => (
          <mesh key={z} position={[0, 0.5, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.5, 0.5, 0.25, 14]} /><meshStandardMaterial color="#111827" /></mesh>
        ))}
      </group>
    );
  }
  return (
    <group>
      <mesh position={[0, 0.9, 0]}><boxGeometry args={[2.2, 0.9, 4.2]} /><meshStandardMaterial color={color} metalness={0.3} roughness={0.4} /></mesh>
      <mesh position={[0, 1.65, -0.3]}><boxGeometry args={[1.9, 0.7, 2.2]} /><meshStandardMaterial color="#bae6fd" metalness={0.4} roughness={0.2} /></mesh>
      {[[-1.1, 1.4], [1.1, 1.4], [-1.1, -1.4], [1.1, -1.4]].map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, 0.45, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.45, 0.45, 0.35, 14]} /><meshStandardMaterial color="#111827" /></mesh>
      ))}
      <mesh position={[0, 0.95, 2.12]}><boxGeometry args={[1.6, 0.25, 0.05]} /><meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={0.6} /></mesh>
    </group>
  );
}

export default function CityScene({ city, phaseRef, controls, ride, low, missions, warnings, onHud, onEvent, onFinish }: Props) {
  const { camera } = useThree();
  const spec = RIDES[ride];
  const player = useRef<THREE.Group>(null);
  const target = useRef<THREE.Group>(null);
  const trafficRefs = useRef<(THREE.Group | null)[]>([]);
  const sparkRefs = useRef<(THREE.Mesh | null)[]>([]);
  const state = useRef({
    x: city.spawn.x, z: city.spawn.z, heading: city.spawn.heading, speed: 0, time: 0, score: 0,
    mission: 0, missionStart: 0, sparks: new Set<number>(), hitCooldown: 0, hazardCooldown: 0,
    message: null as string | null, messageUntil: 0, hudAt: 0, done: false, hazardIndex: 0,
  });

  // Snap the camera behind the player on the first frame.
  useLayoutEffect(() => {
    const s = state.current;
    camera.position.set(s.x - Math.sin(s.heading) * 14, 8, s.z - Math.cos(s.heading) * 14);
    camera.lookAt(s.x, 1, s.z);
  }, [camera]);

  useFrame((_, rawDt) => {
    const s = state.current;
    const dt = Math.min(rawDt, 0.05);
    const driving = phaseRef.current === "driving";
    const c = controls.state;

    if (driving && !s.done) {
      s.time += dt;
      // Arcade driving: gas, brake/reverse, drag, and steering that needs some speed.
      if (c.up) s.speed += spec.accel * dt;
      else if (c.down) s.speed -= (s.speed > 0 ? spec.accel * 1.6 : spec.accel * 0.6) * dt;
      else s.speed -= Math.sign(s.speed) * Math.min(Math.abs(s.speed), 6 * dt);
      s.speed = Math.max(-8, Math.min(spec.max, s.speed));
      const grip = Math.min(1, Math.abs(s.speed) / 7) * Math.sign(s.speed || 1);
      if (c.left) s.heading += spec.steer * grip * dt;
      if (c.right) s.heading -= spec.steer * grip * dt;

      let nx = s.x + Math.sin(s.heading) * s.speed * dt;
      let nz = s.z + Math.cos(s.heading) * s.speed * dt;
      s.hitCooldown = Math.max(0, s.hitCooldown - dt);
      s.hazardCooldown = Math.max(0, s.hazardCooldown - dt);

      // Buildings and plinths.
      for (const b of city.solids) {
        if (Math.abs(nx - b.x) > b.w / 2 + 3 || Math.abs(nz - b.z) > b.d / 2 + 3) continue;
        const out = pushOut(nx, nz, spec.radius, b);
        if (out) {
          nx = out.x; nz = out.z;
          if (Math.abs(s.speed) > 6 && s.hitCooldown === 0) { onEvent("hit"); s.hitCooldown = 0.6; s.score = Math.max(0, s.score - 5); }
          s.speed *= spec.hitKeep;
        }
      }
      // City edge.
      const lim = HALF + 40;
      nx = Math.max(-lim, Math.min(lim, nx));
      nz = Math.max(-lim, Math.min(lim, nz));
      s.x = nx; s.z = nz;

      // Traffic.
      city.traffic.forEach((l) => {
        const p = trafficPos(l, s.time);
        if (s.hitCooldown === 0 && Math.hypot(p.x - s.x, p.z - s.z) < spec.radius + 1.8) {
          s.speed *= 0.25; s.hitCooldown = 1.2; s.score = Math.max(0, s.score - 20);
          s.message = "Crash! Slow down and stay focused."; s.messageUntil = s.time + 2;
          onEvent("hit");
        }
      });

      // Sparks.
      city.sparks.forEach((p, i) => {
        if (s.sparks.has(i)) return;
        if (Math.hypot(p.x - s.x, p.z - s.z) < 3) {
          s.sparks.add(i); s.score += 10; onEvent("spark");
          const m = sparkRefs.current[i]; if (m) m.visible = false;
        }
      });

      // Warning zones.
      if (s.hazardCooldown === 0) {
        for (const h of city.hazards) {
          if (Math.hypot(h.x - s.x, h.z - s.z) < 4.5) {
            const word = warnings[s.hazardIndex++ % warnings.length];
            s.speed *= 0.3; s.score = Math.max(0, s.score - 15); s.hazardCooldown = 2;
            s.message = `Destiny warning: ${word}. Don't let it stop you.`; s.messageUntil = s.time + 3;
            onEvent("hazard");
            break;
          }
        }
      }

      // Missions.
      const m = missions[s.mission];
      if (m && Math.hypot(m.target.x - s.x, m.target.z - s.z) < m.radius) {
        const took = s.time - s.missionStart;
        s.score += 100 + Math.max(0, Math.round((75 - took) * 2));
        s.mission += 1; s.missionStart = s.time;
        if (s.mission >= missions.length) {
          s.done = true; s.speed = 0;
          s.score += Math.max(0, Math.round(600 - s.time));
          onEvent("finish");
          onFinish(s.score, s.time);
        } else {
          s.message = `Done: ${m.targetName}. Next: ${missions[s.mission].targetName}`; s.messageUntil = s.time + 3;
          onEvent("mission");
        }
      }
      if (s.message && s.time > s.messageUntil) s.message = null;
    }

    // Draw the player.
    if (player.current) {
      player.current.position.set(s.x, 0, s.z);
      player.current.rotation.y = s.heading;
      player.current.rotation.z = ride === "bike" ? -Math.max(-0.35, Math.min(0.35, ((c.left ? 1 : 0) - (c.right ? 1 : 0)) * 0.3 * Math.min(1, Math.abs(s.speed) / 10))) : 0;
    }
    // Traffic cars move whatever the phase so the city feels alive.
    city.traffic.forEach((l, i) => {
      const g = trafficRefs.current[i];
      if (!g) return;
      const p = trafficPos(l, s.time);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = p.heading;
    });
    // Target beacon pulses.
    const m = missions[Math.min(s.mission, missions.length - 1)];
    if (target.current && m) {
      target.current.position.set(m.target.x, 0, m.target.z);
      const k = 1 + Math.sin(s.time * 4) * 0.08;
      target.current.scale.set(k, 1, k);
    }
    sparkRefs.current.forEach((mesh) => { if (mesh) mesh.rotation.y += dt * 2; });

    // Chase camera.
    const back = ride === "bike" ? 11 : 13;
    const desired = new THREE.Vector3(s.x - Math.sin(s.heading) * back, ride === "bike" ? 6 : 7.5, s.z - Math.cos(s.heading) * back);
    camera.position.lerp(desired, Math.min(1, dt * 4));
    camera.lookAt(s.x + Math.sin(s.heading) * 6, 1.5, s.z + Math.cos(s.heading) * 6);

    // Report to the screen about 12 times a second.
    if (s.time - s.hudAt > 0.08 || !driving) {
      s.hudAt = s.time;
      const cur = missions[Math.min(s.mission, missions.length - 1)];
      onHud({
        x: s.x, z: s.z, heading: s.heading, speed: Math.abs(s.speed) * 3.6, time: s.time, score: s.score,
        mission: s.mission, sparks: s.sparks.size, message: s.message,
        distance: cur ? Math.max(0, Math.hypot(cur.target.x - s.x, cur.target.z - s.z) - cur.radius) : 0,
      });
    }
  });

  const current = missions[0];
  return (
    <>
      <color attach="background" args={["#bfdbfe"]} />
      <fog attach="fog" args={["#bfdbfe", low ? 120 : 160, low ? 260 : 380]} />
      <hemisphereLight args={["#ffffff", "#64748b", 0.9]} />
      <directionalLight position={[80, 120, 40]} intensity={1.2} />
      <Ground city={city} />
      <Boxes boxes={city.buildings} />
      <Trees city={city} />
      <Landmarks city={city} />
      {city.sparks.map((p, i) => (
        <mesh key={i} ref={(el) => { sparkRefs.current[i] = el; }} position={[p.x, 1.4, p.z]}>
          <octahedronGeometry args={[0.8]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.9} />
        </mesh>
      ))}
      {city.hazards.map((h, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[h.x, 0.06, h.z]}>
          <circleGeometry args={[4.5, 24]} />
          <meshStandardMaterial color="#ef4444" transparent opacity={0.6} />
        </mesh>
      ))}
      {city.traffic.map((l, i) => (
        <group key={i} ref={(el) => { trafficRefs.current[i] = el; }}>
          <Vehicle ride="car" color={l.color} />
        </group>
      ))}
      <group ref={target} position={current ? [current.target.x, 0, current.target.z] : [0, 0, 0]}>
        <mesh position={[0, 30, 0]}>
          <cylinderGeometry args={[1.6, 1.6, 60, 12, 1, true]} />
          <meshBasicMaterial color="#fde047" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.1, 0]}>
          <ringGeometry args={[5, 6.5, 32]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      </group>
      <group ref={player}>
        <Vehicle ride={ride} color={ride === "bike" ? "#7c3aed" : "#6d28d9"} />
      </group>
    </>
  );
}

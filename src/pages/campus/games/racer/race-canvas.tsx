import { Canvas } from "@react-three/fiber";
import RaceScene from "./race-scene.tsx";

type SceneProps = Parameters<typeof RaceScene>[0];

// Separate file so three.js is only downloaded when the player starts a race.
export default function RaceCanvas(props: SceneProps) {
  return (
    <Canvas camera={{ fov: 62, position: [40, 6, -12] }} dpr={props.low ? 1 : [1, 1.75]} gl={{ antialias: !props.low }}>
      <RaceScene {...props} />
    </Canvas>
  );
}

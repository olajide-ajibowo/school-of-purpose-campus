import { Canvas } from "@react-three/fiber";
import CityScene from "./city-scene.tsx";

type SceneProps = Parameters<typeof CityScene>[0];

// Separate file so three.js only downloads when the player starts driving.
export default function CityCanvas(props: SceneProps) {
  return (
    <Canvas camera={{ fov: 65, near: 0.5, far: 600 }} dpr={props.low ? 1 : [1, 1.75]} gl={{ antialias: !props.low }}>
      <CityScene {...props} />
    </Canvas>
  );
}

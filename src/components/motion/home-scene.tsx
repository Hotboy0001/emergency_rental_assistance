"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { MathUtils, type Group } from "three";

function HouseModel({ slot }: { slot: RefObject<HTMLDivElement | null> }) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const update = () => invalidate();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [invalidate]);

  useFrame(() => {
    if (!slot.current || !group.current) return;
    const { top, height } = slot.current.getBoundingClientRect();
    const progress = MathUtils.clamp((window.innerHeight - top) / (window.innerHeight + height), 0, 1);
    group.current.rotation.y = MathUtils.lerp(-0.58, 0.58, progress);
  });

  return (
    <group ref={group}>
      <mesh position={[0, -0.59, 0]}>
        <cylinderGeometry args={[1.13, 1.22, 0.15, 32]} />
        <meshLambertMaterial color="#91b49c" />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[1.21, 1, 1.03]} />
        <meshLambertMaterial color="#f3c783" />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.34, 0.68, 0]} rotation={[0, 0, side * -0.55]}>
          <boxGeometry args={[0.84, 0.13, 1.25]} />
          <meshLambertMaterial color="#265743" />
        </mesh>
      ))}
      <mesh position={[-0.24, -0.24, 0.528]}>
        <boxGeometry args={[0.27, 0.57, 0.04]} />
        <meshLambertMaterial color="#295b44" />
      </mesh>
      <mesh position={[0.28, 0.09, 0.528]}>
        <boxGeometry args={[0.3, 0.28, 0.06]} />
        <meshLambertMaterial color="#fff1cc" />
      </mesh>
    </group>
  );
}

export default function HomeScene({ slot }: { slot: RefObject<HTMLDivElement | null> }) {
  // Fiber disposes the declarative mesh geometries and materials on unmount.
  return (
    <Canvas
      className="home-scene-canvas"
      orthographic
      camera={{ position: [0, 1.65, 5], zoom: 39 }}
      dpr={[1, 2]}
      frameloop="demand"
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <color attach="background" args={["#edf3ea"]} />
      <ambientLight intensity={1.7} />
      <directionalLight position={[3, 4, 2]} intensity={2.1} />
      <HouseModel slot={slot} />
    </Canvas>
  );
}

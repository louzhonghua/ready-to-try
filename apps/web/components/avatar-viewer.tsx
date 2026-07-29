"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import {
  Bounds,
  Center,
  Environment,
  Html,
  OrbitControls,
  PresentationControls,
  useGLTF,
} from "@react-three/drei";

function DigitalHuman({ garmentColor }: { garmentColor: string }) {
  return <group position={[0, -1.3, 0]}>
    <mesh position={[0, 1.8, 0]} castShadow><sphereGeometry args={[0.44, 32, 32]} /><meshStandardMaterial color="#e5b79e" roughness={0.7} /></mesh>
    <mesh position={[0, 1.28, 0]} castShadow><capsuleGeometry args={[0.53, 1.12, 16, 24]} /><meshStandardMaterial color={garmentColor} roughness={0.75} /></mesh>
    <mesh position={[-0.72, 1.25, 0]} rotation={[0, 0, 0.16]}><capsuleGeometry args={[0.12, 0.92, 12, 16]} /><meshStandardMaterial color="#e5b79e" /></mesh>
    <mesh position={[0.72, 1.25, 0]} rotation={[0, 0, -0.16]}><capsuleGeometry args={[0.12, 0.92, 12, 16]} /><meshStandardMaterial color="#e5b79e" /></mesh>
    <mesh position={[-0.24, 0.06, 0]}><capsuleGeometry args={[0.18, 1.25, 12, 16]} /><meshStandardMaterial color="#353a49" /></mesh>
    <mesh position={[0.24, 0.06, 0]}><capsuleGeometry args={[0.18, 1.25, 12, 16]} /><meshStandardMaterial color="#353a49" /></mesh>
  </group>;
}

function GeneratedAvatar({ modelUrl }: { modelUrl: string }) {
  const { scene } = useGLTF(modelUrl);
  const instance = useMemo(() => scene.clone(true), [scene]);

  return <Bounds fit clip observe margin={1.2}>
    <Center>
      <primitive object={instance} />
    </Center>
  </Bounds>;
}

function LoadingModel() {
  return <Html center>
    <div className="whitespace-nowrap rounded-full bg-white/90 px-4 py-2 text-xs font-medium text-[#282435] shadow-lg">
      正在载入 3D 数字人…
    </div>
  </Html>;
}

export function AvatarViewer({
  garmentColor,
  ready,
  modelUrl,
}: {
  garmentColor: string;
  ready: boolean;
  modelUrl?: string | null;
}) {
  return <div className="relative h-[390px] overflow-hidden rounded-[28px] bg-[radial-gradient(circle_at_50%_24%,#f0ecff,transparent_47%),linear-gradient(150deg,#171625,#30284d)]">
    {!ready && <div className="absolute inset-0 z-10 grid place-items-center bg-[#171625]/45 text-sm text-white/85">上传照片后开始创建数字人</div>}
    <Canvas shadows camera={{ position: [0, 0.7, 5.5], fov: 37 }}>
      <ambientLight intensity={1.4} />
      <directionalLight position={[3, 5, 4]} intensity={2.8} castShadow />
      <PresentationControls global polar={[-0.2, 0.3]} azimuth={[-0.55, 0.55]}>
        <Suspense fallback={<LoadingModel />}>
          {modelUrl
            ? <GeneratedAvatar modelUrl={modelUrl} />
            : <DigitalHuman garmentColor={garmentColor} />}
        </Suspense>
      </PresentationControls>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, 0]} receiveShadow><circleGeometry args={[2.2, 64]} /><shadowMaterial opacity={0.28} /></mesh>
      <Environment preset="city" />
      <OrbitControls enablePan={false} minDistance={4} maxDistance={7} />
    </Canvas>
    <div className="absolute bottom-4 left-4 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white backdrop-blur">拖拽旋转 · 滚轮缩放</div>
  </div>;
}

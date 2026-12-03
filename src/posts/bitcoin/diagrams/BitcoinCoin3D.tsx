import { Suspense, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import modelUrl from "../assets/coin.glb?url";

const MODEL_URL = modelUrl;
const TARGET_RADIUS = 0.6;
const TINT_COLOR = "#d9a520";

useGLTF.preload(MODEL_URL);

function tintMaterial<T extends THREE.Material>(material: T): T {
  const tinted = material.clone() as T;
  if (tinted instanceof THREE.MeshStandardMaterial) {
    tinted.color.set(TINT_COLOR);
    tinted.metalness = 1;
    tinted.roughness = Math.max(tinted.roughness, 0.2);
    tinted.envMapIntensity = 0.7;
  }
  return tinted;
}

function useCoinModel() {
  const { scene } = useGLTF(MODEL_URL);

  return useMemo(() => {
    const model = scene.clone(true);

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(size.x, size.z) / 2;
    const scale = TARGET_RADIUS / radius;

    model.position.sub(center);

    const wrapper = new THREE.Group();
    wrapper.scale.setScalar(scale);
    wrapper.rotation.set(0, 0.5, 0);
    wrapper.add(model);

    wrapper.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map(tintMaterial)
          : tintMaterial(mesh.material);
      }
    });

    return wrapper;
  }, [scene]);
}

const TUMBLE_SPEED = 0.5;
function tumbleAxis(t: number) {
  return new THREE.Vector3(
    Math.sin(t * 0.17),
    Math.sin(t * 0.11 + 2.1),
    Math.cos(t * 0.13),
  ).normalize();
}

function Coin({ interactingRef }: { interactingRef: RefObject<boolean> }) {
  const coin = useCoinModel();

  useFrame((state, delta) => {
    if (interactingRef.current) return;
    coin.rotateOnWorldAxis(
      tumbleAxis(state.clock.elapsedTime),
      delta * TUMBLE_SPEED,
    );
  });

  return <primitive object={coin} />;
}

function StudioLighting() {
  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight
        position={[3, 4, 5]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <Environment resolution={256}>
        <Lightformer
          intensity={3.5}
          color="#fff7e6"
          position={[0, 4, -3]}
          scale={[8, 3, 1]}
        />
        <Lightformer
          intensity={2.2}
          color="#ffe3ad"
          position={[-4, 1, 2]}
          scale={[4, 4, 1]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          intensity={1.1}
          color="#bcd4ff"
          position={[4, -1, 2]}
          scale={[4, 4, 1]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>
    </>
  );
}

interface BitcoinCoin3DProps {
  frame?: boolean;
}

export function BitcoinCoin3D({ frame = true }: BitcoinCoin3DProps) {
  const interactingRef = useRef(false);

  const canvas = (
    <div className="cursor-grab active:cursor-grabbing" style={{ height: 380 }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 3.2, 2], fov: 30 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.35;
        }}
      >
        <Suspense fallback={null}>
          <Coin interactingRef={interactingRef} />
        </Suspense>
        <StudioLighting />
        <ContactShadows
          position={[0, -0.2, 0]}
          opacity={0.55}
          scale={4.5}
          blur={2.4}
          far={2}
        />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.7}
          onStart={() => {
            interactingRef.current = true;
          }}
          onEnd={() => {
            interactingRef.current = false;
          }}
        />
      </Canvas>
    </div>
  );

  if (!frame) return canvas;

  return (
    <div className="rounded-md border border-ink-700 bg-ink-900">
      {canvas}
      <div className="border-t border-ink-700 px-4 py-3 font-mono text-xs text-ink-400">
        drag to rotate · flick to spin it
      </div>
    </div>
  );
}

import { Component, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  Center,
  ContactShadows,
  Environment,
  Html,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import { Info, Loader2 } from 'lucide-react';

const MODEL_PATHS = {
  bike: '/models/sports_bike.glb',
  car: '/models/car.glb',
};

function GLTFVehicle({ url }) {
  const { scene } = useGLTF(url);
  return (
    <Center>
      <primitive object={scene} scale={1.35} />
    </Center>
  );
}

function StylizedPlaceholder({ vehicleType }) {
  const isBike = vehicleType === 'bike';

  return (
    <group position={[0, -0.15, 0]}>
      {/* Glowing turntable ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]}>
        <ringGeometry args={[1.55, 1.65, 64]} />
        <meshStandardMaterial
          color={isBike ? '#f59e0b' : '#06b6d4'}
          emissive={isBike ? '#f59e0b' : '#06b6d4'}
          emissiveIntensity={1.4}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.56, 0]}>
        <circleGeometry args={[1.55, 64]} />
        <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.35} />
      </mesh>

      {isBike ? (
        <group position={[0, -0.1, 0]}>
          {/* Front & rear wheels */}
          <mesh position={[-0.78, -0.12, 0]}>
            <torusGeometry args={[0.32, 0.08, 16, 36]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0.78, -0.12, 0]}>
            <torusGeometry args={[0.32, 0.08, 16, 36]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
          </mesh>
          {/* Frame & tank */}
          <mesh position={[0, 0.22, 0]} rotation={[0, 0, 0.14]}>
            <boxGeometry args={[1.1, 0.28, 0.34]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Front fairing */}
          <mesh position={[0.56, 0.42, 0]} rotation={[0, 0, -0.45]}>
            <boxGeometry args={[0.45, 0.22, 0.3]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.75} roughness={0.25} />
          </mesh>
          {/* Tail */}
          <mesh position={[-0.62, 0.36, 0]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[0.48, 0.14, 0.24]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ) : (
        <group position={[0, -0.12, 0]}>
          {/* Car lower chassis */}
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[2.1, 0.42, 1.0]} />
            <meshStandardMaterial color="#06b6d4" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Cabin */}
          <mesh position={[-0.1, 0.42, 0]}>
            <boxGeometry args={[1.15, 0.36, 0.86]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.15} />
          </mesh>
          {/* Wheels */}
          {[
            [-0.68, -0.16, 0.52],
            [0.68, -0.16, 0.52],
            [-0.68, -0.16, -0.52],
            [0.68, -0.16, -0.52],
          ].map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <cylinderGeometry args={[0.24, 0.24, 0.14, 28]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function CanvasLoader() {
  return (
    <Html center>
      <div className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-200 shadow-lg backdrop-blur">
        <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
        <span>Loading 3D model...</span>
      </div>
    </Html>
  );
}

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch() {
    if (this.props.onMissingModel) {
      this.props.onMissingModel(true);
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default function VehicleShowroom3D({
  vehicleType = 'bike',
  enableZoom = false,
  heightClass = 'h-[360px] sm:h-[430px]',
  compact = false,
}) {
  const normalizedType = vehicleType === 'car' ? 'car' : 'bike';
  const modelUrl = MODEL_PATHS[normalizedType];
  const [missingModel, setMissingModel] = useState(false);

  useEffect(() => {
    setMissingModel(false);
  }, [normalizedType]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-b from-slate-900/90 via-slate-950 to-slate-950 ${heightClass}`}
    >
      {/* Top HUD label */}
      <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 flex items-center gap-2">
        <span className="rounded-full border border-slate-700/80 bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-300 backdrop-blur">
          {normalizedType === 'bike' ? '2W · Sports Bike' : '4W · Sedan / SUV'}
        </span>
        <span className="hidden rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300 sm:inline-block">
          Drag to rotate
        </span>
      </div>

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [3.2, 1.8, 3.6], fov: 42 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 8, 5]} intensity={1.2} castShadow />
        <spotLight
          position={[-4, 6, -3]}
          angle={0.4}
          penumbra={0.8}
          intensity={0.9}
          color="#38bdf8"
        />

        <Environment preset="city" />

        <ModelErrorBoundary
          resetKey={modelUrl}
          onMissingModel={setMissingModel}
          fallback={<StylizedPlaceholder vehicleType={normalizedType} />}
        >
          <Suspense fallback={<CanvasLoader />}>
            <GLTFVehicle url={modelUrl} />
          </Suspense>
        </ModelErrorBoundary>

        <ContactShadows
          position={[0, -0.72, 0]}
          opacity={0.55}
          scale={8}
          blur={2.2}
          far={3}
        />

        <OrbitControls
          enablePan={false}
          enableZoom={enableZoom}
          autoRotate
          autoRotateSpeed={1.1}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2 - 0.05}
        />
      </Canvas>

      {/* Developer guidance when .glb is not yet placed in public/models/ */}
      {missingModel && (
        <div
          className={`pointer-events-none absolute inset-x-3 bottom-3 z-10 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-slate-950/90 px-3 py-2 text-slate-300 backdrop-blur ${
            compact ? 'text-[11px]' : 'text-xs'
          }`}
        >
          <Info className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            3D stage preview active — drop{' '}
            <code className="rounded bg-slate-800 px-1 py-0.5 text-amber-300">
              public/models/{normalizedType === 'bike' ? 'sports_bike.glb' : 'car.glb'}
            </code>{' '}
            to render your custom GLB model.
          </span>
        </div>
      )}
    </div>
  );
}

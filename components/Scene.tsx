import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, OrbitControls, Stars, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Tree } from './Tree';
import { useTreeStore } from '../store';

const CameraController = () => {
    const { camera } = useThree();
    const { rotationOffset } = useTreeStore();
    const initialPos = useRef(new THREE.Vector3(0, 4, 35)); // Adjusted for scale

    useFrame((state, delta) => {
        // Smoothly rotate camera based on hand input
        const targetX = Math.sin(rotationOffset * 1.5) * 35;
        const targetZ = Math.cos(rotationOffset * 1.5) * 35;
        
        // Simple damping
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, delta * 2);
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, delta * 2);
        camera.lookAt(0, 5, 0); // Look at center of tree
    });

    return null;
}

export const Scene: React.FC = () => {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 4, 35], fov: 45 }}
      gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}
      className="bg-black"
    >
      <color attach="background" args={['#050505']} />
      
      {/* Lighting */}
      <ambientLight intensity={0.2} />
      <spotLight position={[10, 20, 10]} angle={0.3} penumbra={1} intensity={2} color="#FCE6C9" castShadow />
      <pointLight position={[-10, 10, -10]} intensity={1} color="#004225" />

      {/* Logic */}
      <CameraController />
      <Tree />

      {/* Environment */}
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <Sparkles count={200} scale={30} size={5} speed={0.4} opacity={0.5} color="#FFD700" />
      <Environment preset="lobby" background={false} blur={0.6} />

      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.8} // Only very bright things glow
            mipmapBlur 
            intensity={1.5} // "Trump-style" excessive glow
            radius={0.7}
        />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
        <Noise opacity={0.02} />
      </EffectComposer>
    </Canvas>
  );
};

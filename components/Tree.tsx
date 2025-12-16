import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTreeStore } from '../store';
import { TreeState } from '../types';

// --- Shaders ---

const foliageVertexShader = `
  uniform float uTime;
  uniform float uUnleash; // 0 = Formed, 1 = Chaos
  
  attribute vec3 aTargetPosition;
  attribute vec3 aChaosPosition;
  attribute float aSize;
  attribute float aRandom;

  varying float vProgress;
  varying vec3 vColor;

  void main() {
    vProgress = uUnleash;
    
    // Lerp between formed and chaos
    vec3 pos = mix(aTargetPosition, aChaosPosition, uUnleash);
    
    // Add some "breathing" movement
    float breathe = sin(uTime * 2.0 + aRandom * 10.0) * 0.1;
    pos.y += breathe;
    
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    // Size attenuation
    gl_PointSize = aSize * (300.0 / -mvPosition.z);
    
    // Color logic: Mix Green and Gold based on position height and chaos
    float heightFactor = (pos.y + 10.0) / 20.0;
    vec3 green = vec3(0.0, 0.26, 0.15); // Luxury Green
    vec3 gold = vec3(1.0, 0.84, 0.0);   // Gold
    
    vColor = mix(green, gold, heightFactor * 0.3 + uUnleash * 0.5);
  }
`;

const foliageFragmentShader = `
  varying vec3 vColor;
  
  void main() {
    // Circular particle
    vec2 circCoord = 2.0 * gl_PointCoord - 1.0;
    if (dot(circCoord, circCoord) > 1.0) {
      discard;
    }
    
    // Inner glow
    float dist = length(circCoord);
    float alpha = 1.0 - smoothstep(0.5, 1.0, dist);
    
    gl_FragColor = vec4(vColor, alpha);
  }
`;

const OrnamentMaterial = new THREE.MeshStandardMaterial({
  color: 0xff0000,
  roughness: 0.1,
  metalness: 0.9,
  emissive: 0x220000,
  envMapIntensity: 2
});

// Highly reflective, faceted material for "Light Balls"
const LightBallMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.0,
  metalness: 1.0,
  emissive: 0x111111,
  envMapIntensity: 3,
  flatShading: true // Critical for the "Disco Ball" faceted look
});

// --- Constants ---
const COUNT = 15000;
const ORNAMENT_COUNT = 300;
const LIGHT_BALL_COUNT = 50; // Replaces Polaroids
const TREE_HEIGHT = 20;
const TREE_RADIUS = 8;
const CHAOS_RADIUS = 35;

export const Tree: React.FC = () => {
  const foliageRef = useRef<THREE.Points>(null);
  const ornamentRef = useRef<THREE.InstancedMesh>(null);
  const lightBallRef = useRef<THREE.InstancedMesh>(null);
  
  // State from store
  const { treeState, unleashFactor } = useTreeStore();
  
  // Smooth transition value
  const progress = useRef(0);
  
  // --- Data Generation ---
  const { particles, ornaments, lightBalls } = useMemo(() => {
    // 1. Foliage Data
    const pTarget = new Float32Array(COUNT * 3);
    const pChaos = new Float32Array(COUNT * 3);
    const pSize = new Float32Array(COUNT);
    const pRandom = new Float32Array(COUNT);
    
    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      
      // Target: Cone
      const y = Math.random() * TREE_HEIGHT - (TREE_HEIGHT / 2); // -10 to 10
      const radiusAtHeight = (1 - (y + TREE_HEIGHT / 2) / TREE_HEIGHT) * TREE_RADIUS;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * radiusAtHeight; // Uniform distribution
      
      pTarget[i3] = Math.cos(angle) * r;
      pTarget[i3 + 1] = y;
      pTarget[i3 + 2] = Math.sin(angle) * r;
      
      // Chaos: Sphere
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const rChaos = Math.cbrt(Math.random()) * CHAOS_RADIUS;
      
      pChaos[i3] = rChaos * Math.sin(phi) * Math.cos(theta);
      pChaos[i3 + 1] = rChaos * Math.sin(phi) * Math.sin(theta);
      pChaos[i3 + 2] = rChaos * Math.cos(phi);
      
      pSize[i] = Math.random() * 0.3 + 0.1;
      pRandom[i] = Math.random();
    }

    // 2. Ornaments Data (Dual positions stored in JS objects for manual matrix update)
    const oData = [];
    const colors = [new THREE.Color('#FFD700'), new THREE.Color('#C0C0C0'), new THREE.Color('#AA0000')];
    
    for(let i=0; i<ORNAMENT_COUNT; i++) {
        // Target: Surface of cone
        const y = Math.random() * TREE_HEIGHT - (TREE_HEIGHT / 2);
        const radiusAtHeight = (1 - (y + TREE_HEIGHT / 2) / TREE_HEIGHT) * TREE_RADIUS;
        const angle = Math.random() * Math.PI * 2;
        const r = radiusAtHeight + 0.5; // Slightly outside foliage
        
        const tx = Math.cos(angle) * r;
        const ty = y;
        const tz = Math.sin(angle) * r;

        // Chaos
        const cx = (Math.random() - 0.5) * CHAOS_RADIUS * 2;
        const cy = (Math.random() - 0.5) * CHAOS_RADIUS * 2;
        const cz = (Math.random() - 0.5) * CHAOS_RADIUS * 2;
        
        oData.push({
            target: new THREE.Vector3(tx, ty, tz),
            chaos: new THREE.Vector3(cx, cy, cz),
            color: colors[Math.floor(Math.random() * colors.length)],
            scale: Math.random() * 0.5 + 0.3,
            rotSpeed: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(0.02)
        });
    }

    // 3. Light Balls Data (Replaces Polaroids)
    const ballData = [];
    for(let i=0; i<LIGHT_BALL_COUNT; i++) {
         const y = Math.random() * TREE_HEIGHT * 0.9 - (TREE_HEIGHT / 2);
         const radiusAtHeight = (1 - (y + TREE_HEIGHT / 2) / TREE_HEIGHT) * TREE_RADIUS;
         const angle = Math.random() * Math.PI * 2;
         const r = radiusAtHeight + 1.2; // Further out like floating magic orbs
         
         // Random rotation speeds for glitter effect
         const rotSpeed = new THREE.Vector3(
             (Math.random() - 0.5) * 2,
             (Math.random() - 0.5) * 2,
             (Math.random() - 0.5) * 2
         );

         ballData.push({
             target: new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r),
             chaos: new THREE.Vector3((Math.random()-0.5)*50, (Math.random()-0.5)*50, (Math.random()-0.5)*50),
             rotSpeed: rotSpeed,
             scale: Math.random() * 0.4 + 0.6
         });
    }

    return { 
        particles: { pTarget, pChaos, pSize, pRandom },
        ornaments: oData,
        lightBalls: ballData
    };
  }, []);
  
  // Set initial colors for ornaments
  useEffect(() => {
      if(ornamentRef.current) {
          ornaments.forEach((o, i) => {
              ornamentRef.current?.setColorAt(i, o.color);
          });
          ornamentRef.current.instanceColor!.needsUpdate = true;
      }
  }, [ornaments]);

  // Frame Loop
  useFrame((state, delta) => {
      // 1. Calculate Progress
      const targetProgress = treeState === TreeState.CHAOS ? (0.5 + unleashFactor * 0.5) : 0;
      // Smooth lerp
      progress.current = THREE.MathUtils.lerp(progress.current, targetProgress, delta * 2);

      const t = progress.current;

      // 2. Update Foliage Shader
      if (foliageRef.current) {
          const material = foliageRef.current.material as THREE.ShaderMaterial;
          material.uniforms.uTime.value = state.clock.elapsedTime;
          material.uniforms.uUnleash.value = t;
      }

      // 3. Update Ornaments (CPU side InstancedMesh matrix update)
      if (ornamentRef.current) {
          const dummy = new THREE.Object3D();
          ornaments.forEach((o, i) => {
              // Interpolate position
              dummy.position.lerpVectors(o.target, o.chaos, t);
              
              // Rotate
              dummy.rotation.x += o.rotSpeed.x;
              dummy.rotation.y += o.rotSpeed.y;
              dummy.scale.setScalar(o.scale);
              
              dummy.updateMatrix();
              ornamentRef.current!.setMatrixAt(i, dummy.matrix);
          });
          ornamentRef.current.instanceMatrix.needsUpdate = true;
      }

      // 4. Update Light Balls
      if (lightBallRef.current) {
          const dummy = new THREE.Object3D();
          lightBalls.forEach((b, i) => {
              dummy.position.lerpVectors(b.target, b.chaos, t);
              
              // Always rotate to catch light
              dummy.rotation.x += b.rotSpeed.x * delta;
              dummy.rotation.y += b.rotSpeed.y * delta;
              dummy.rotation.z += b.rotSpeed.z * delta;
              
              dummy.scale.setScalar(b.scale); 
              dummy.updateMatrix();
              lightBallRef.current!.setMatrixAt(i, dummy.matrix);
          });
          lightBallRef.current.instanceMatrix.needsUpdate = true;
      }
  });

  return (
    <group>
      {/* 1. Foliage Particles */}
      <points ref={foliageRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position" // Required for three.js internal logic even if we override in shader
            count={COUNT}
            array={particles.pTarget}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aTargetPosition"
            count={COUNT}
            array={particles.pTarget}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aChaosPosition"
            count={COUNT}
            array={particles.pChaos}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-aSize"
            count={COUNT}
            array={particles.pSize}
            itemSize={1}
          />
          <bufferAttribute
            attach="attributes-aRandom"
            count={COUNT}
            array={particles.pRandom}
            itemSize={1}
          />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={foliageVertexShader}
          fragmentShader={foliageFragmentShader}
          uniforms={{
            uTime: { value: 0 },
            uUnleash: { value: 0 }
          }}
          transparent={true}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 2. Ornaments */}
      <instancedMesh ref={ornamentRef} args={[undefined, undefined, ORNAMENT_COUNT]}>
        <sphereGeometry args={[1, 16, 16]} />
        <primitive object={OrnamentMaterial} attach="material" />
      </instancedMesh>

      {/* 3. Light Balls (Disco Balls) */}
      <instancedMesh ref={lightBallRef} args={[undefined, undefined, LIGHT_BALL_COUNT]}>
          <icosahedronGeometry args={[0.7, 1]} /> {/* Faceted shape */}
          <primitive object={LightBallMaterial} attach="material" />
      </instancedMesh>
    </group>
  );
};
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ExplosionProps {
  position: [number, number, number];
  color: string;
  onComplete?: () => void;
}

export const Explosion: React.FC<ExplosionProps> = ({ position, color, onComplete }) => {
  const groupRef = useRef<THREE.Group>(null);
  const particleCount = 20;
  
  // Initialize particles with random velocities
  const particles = useMemo(() => {
    return new Array(particleCount).fill(0).map(() => ({
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 0.2,
        (Math.random() - 0.5) * 0.2 + 0.2, // Bias upwards slightly
        (Math.random() - 0.5) * 0.2
      ),
      scale: Math.random() * 0.3 + 0.1,
      offset: new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.5
      )
    }));
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    
    let active = false;

    groupRef.current.children.forEach((child, i) => {
      const particle = particles[i];
      // Move
      child.position.add(particle.velocity);
      // Gravity
      particle.velocity.y -= 0.01;
      // Shrink
      child.scale.subScalar(delta * 1.5);
      
      // Rotate
      child.rotation.x += particle.velocity.z * 5;
      child.rotation.z += particle.velocity.x * 5;

      if (child.scale.x > 0) active = true;
      else child.scale.set(0, 0, 0);
    });

    if (!active && onComplete) {
      onComplete();
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {particles.map((p, i) => (
        <mesh key={i} position={p.offset}>
          <boxGeometry args={[p.scale, p.scale, p.scale]} />
          <meshStandardMaterial 
            color={color} 
            emissive={color} 
            emissiveIntensity={2}
            transparent
            opacity={0.8}
          />
        </mesh>
      ))}
    </group>
  );
};

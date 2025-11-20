import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, RoundedBox, Octahedron, Cylinder } from '@react-three/drei';
import * as THREE from 'three';
import { COLORS } from '../constants';
import { Vector2 } from '../types';

// --- SNAKE ---
interface SnakeProps {
  segments: Vector2[];
}

export const Snake: React.FC<SnakeProps> = ({ segments }) => {
  return (
    <group>
      {segments.map((pos, index) => {
        const isHead = index === 0;
        return (
          <RoundedBox
            key={`${index}-${pos[0]}-${pos[1]}`} // Key forces re-mount on position change for "jump" effect, or use index for smooth slide if we interpolated
            args={[0.9, 0.9, 0.9]}
            radius={0.15}
            smoothness={4}
            position={[pos[0], 0.5, pos[1]]}
          >
            <meshStandardMaterial
              color={isHead ? COLORS.snakeHead : COLORS.snakeBody}
              emissive={isHead ? COLORS.snakeHead : COLORS.snakeBody}
              emissiveIntensity={isHead ? 0.8 : 0.2}
              roughness={0.2}
              metalness={0.5}
            />
          </RoundedBox>
        );
      })}
    </group>
  );
};

// --- FOOD ---
interface FoodProps {
  position: Vector2;
}

export const Food: React.FC<FoodProps> = ({ position }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      const time = state.clock.getElapsedTime();
      meshRef.current.position.y = 0.5 + Math.sin(time * 3) * 0.2;
      meshRef.current.rotation.y += 0.02;
      meshRef.current.rotation.x += 0.01;
    }
  });

  return (
    <Octahedron ref={meshRef} args={[0.4, 0]} position={[position[0], 0.5, position[1]]}>
      <meshStandardMaterial
        color={COLORS.food}
        emissive={COLORS.food}
        emissiveIntensity={1.5}
        roughness={0}
        metalness={0.1}
      />
      <pointLight distance={2} intensity={3} color={COLORS.food} />
    </Octahedron>
  );
};

// --- GOLDEN COIN ---
interface GoldenCoinProps {
  position: Vector2;
}

export const GoldenCoin: React.FC<GoldenCoinProps> = ({ position }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      const time = state.clock.getElapsedTime();
      groupRef.current.rotation.y += 0.05;
      groupRef.current.position.y = 0.6 + Math.sin(time * 10) * 0.1; // Fast bounce
    }
  });

  return (
    <group ref={groupRef} position={[position[0], 0.6, position[1]]}>
      {/* The Coin Mesh */}
      <Cylinder args={[0.4, 0.4, 0.1, 32]} rotation={[Math.PI / 2, 0, 0]}>
        <meshStandardMaterial
          color={COLORS.goldenCoin}
          metalness={1}
          roughness={0.1}
          emissive={COLORS.goldenCoin}
          emissiveIntensity={0.5}
        />
      </Cylinder>
      {/* Label to indicate risk */}
      <Text
        position={[0, 0.6, 0]}
        fontSize={0.3}
        color="white"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="black"
      >
        ?
      </Text>
      <pointLight distance={3} intensity={2} color={COLORS.goldenCoin} />
    </group>
  );
};

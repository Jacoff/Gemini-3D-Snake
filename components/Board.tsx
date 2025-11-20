import React from 'react';
import { GRID_SIZE, COLORS } from '../constants';
import { Instance, Instances } from '@react-three/drei';

export const Board: React.FC = () => {
  // Create a checkerboard pattern
  const tiles = [];
  const size = GRID_SIZE; 
  // Loop from -size to size (inclusive usually, but let's do standard size)
  // Actually our grid is usually centered. Let's say size 7 means -7 to 7.
  
  const range = Math.floor(GRID_SIZE / 2);

  for (let x = -range; x <= range; x++) {
    for (let z = -range; z <= range; z++) {
      tiles.push({ x, z });
    }
  }

  return (
    <group position={[0, -0.1, 0]}>
      <Instances range={tiles.length}>
        <boxGeometry args={[0.95, 0.1, 0.95]} />
        <meshStandardMaterial color={COLORS.grid} transparent opacity={0.5} />
        
        {tiles.map((tile, i) => (
          <Instance
            key={i}
            position={[tile.x, 0, tile.z]}
            color={(tile.x + tile.z) % 2 === 0 ? "#2a2a2a" : "#222222"}
          />
        ))}
      </Instances>
      
      {/* Floor glow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
        <planeGeometry args={[GRID_SIZE + 2, GRID_SIZE + 2]} />
        <meshBasicMaterial color="#000" />
      </mesh>
      <gridHelper args={[GRID_SIZE + 2, GRID_SIZE + 2, COLORS.snakeHead, '#333']} position={[0, -0.09, 0]} />
    </group>
  );
};

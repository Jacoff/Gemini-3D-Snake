import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, PerspectiveCamera, Environment, Float } from '@react-three/drei';
import { Trophy, RefreshCw, Play, AlertTriangle } from 'lucide-react';

import { GameState, Direction, Vector2, Particle } from './types';
import { 
  GRID_SIZE, 
  INITIAL_SNAKE_LENGTH, 
  BASE_SPEED, 
  SPEED_INCREMENT, 
  MIN_SPEED, 
  COLORS, 
  GOLDEN_COIN_LIFESPAN, 
  GOLDEN_COIN_CHANCE, 
  GAMBLE_RISK_CHANCE 
} from './constants';
import { Snake, Food, GoldenCoin } from './components/GameObjects';
import { Board } from './components/Board';
import { Explosion } from './components/Explosion';

// --- UTILS ---
const getRandomPos = (snake: Vector2[]): Vector2 => {
  let pos: Vector2;
  const range = Math.floor(GRID_SIZE / 2);
  
  while (true) {
    const x = Math.floor(Math.random() * GRID_SIZE) - range;
    const z = Math.floor(Math.random() * GRID_SIZE) - range;
    pos = [x, z];
    
    const onSnake = snake.some(s => s[0] === x && s[1] === z);
    if (!onSnake) break;
  }
  return pos;
};

const App: React.FC = () => {
  // Game State
  const [gameState, setGameState] = useState<GameState>({
    snake: [[0, 0], [0, 1], [0, 2]], // Tail at 2, Head at 0? No, usually head at index 0.
    direction: Direction.UP,
    nextDirection: Direction.UP,
    food: [0, -4],
    goldenCoin: null,
    score: 0,
    highScore: 0,
    status: 'idle',
    speed: BASE_SPEED
  });

  // Particles (Explosions)
  const [explosions, setExplosions] = useState<Particle[]>([]);

  // Refs for game loop intervals
  const gameLoopRef = useRef<number | null>(null);
  const goldenCoinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- HELPERS ---

  const spawnExplosion = (position: Vector2, color: string) => {
    const id = Math.random().toString(36).substr(2, 9);
    setExplosions(prev => [...prev, { id, position: [position[0], 0, position[1]], color }]);
  };

  const handleExplosionComplete = (id: string) => {
    setExplosions(prev => prev.filter(p => p.id !== id));
  };

  const gameOver = () => {
    setGameState(prev => ({ ...prev, status: 'gameover' }));
    if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    if (goldenCoinTimeoutRef.current) clearTimeout(goldenCoinTimeoutRef.current);
  };

  const spawnGoldenCoin = (currentSnake: Vector2[], currentFood: Vector2) => {
    // Ensure we don't spawn on snake or existing food
    let pos: Vector2;
    const range = Math.floor(GRID_SIZE / 2);
    let attempts = 0;
    
    while (attempts < 50) {
      const x = Math.floor(Math.random() * GRID_SIZE) - range;
      const z = Math.floor(Math.random() * GRID_SIZE) - range;
      const onSnake = currentSnake.some(s => s[0] === x && s[1] === z);
      const onFood = currentFood[0] === x && currentFood[1] === z;
      
      if (!onSnake && !onFood) {
        pos = [x, z];
        
        setGameState(prev => ({ ...prev, goldenCoin: pos }));
        
        // Clear previous timeout if exists (shouldn't usually)
        if (goldenCoinTimeoutRef.current) clearTimeout(goldenCoinTimeoutRef.current);
        
        // Set disappear timer
        goldenCoinTimeoutRef.current = setTimeout(() => {
          setGameState(prev => ({ ...prev, goldenCoin: null }));
        }, GOLDEN_COIN_LIFESPAN);
        
        return;
      }
      attempts++;
    }
  };

  const tick = useCallback(() => {
    setGameState(prev => {
      if (prev.status !== 'playing') return prev;

      const head = prev.snake[0];
      let newHead: Vector2 = [head[0], head[1]];

      // Move Head
      switch (prev.nextDirection) {
        case Direction.UP: newHead[1] -= 1; break;
        case Direction.DOWN: newHead[1] += 1; break;
        case Direction.LEFT: newHead[0] -= 1; break;
        case Direction.RIGHT: newHead[0] += 1; break;
      }

      // Check Wall Collision
      const range = Math.floor(GRID_SIZE / 2);
      if (newHead[0] < -range || newHead[0] > range || newHead[1] < -range || newHead[1] > range) {
        gameOver();
        return prev;
      }

      // Check Self Collision
      // Note: We ignore the last tail segment because it will move out of the way, unless we just ate.
      // But simple check: if newHead is in snake (excluding tail if not growing)
      // Simplest: Check all, handle tail logic below.
      if (prev.snake.some(s => s[0] === newHead[0] && s[1] === newHead[1])) {
        // Actually, colliding with tail is fatal immediately
        gameOver();
        return prev;
      }

      // Logic to update snake
      const newSnake = [newHead, ...prev.snake];
      let newScore = prev.score;
      let newSpeed = prev.speed;
      let newFood = prev.food;
      let newGoldenCoin = prev.goldenCoin;
      let shouldSpawnGold = false;

      // Check Regular Food
      if (newHead[0] === prev.food[0] && newHead[1] === prev.food[1]) {
        // Ate food
        newScore += 10;
        newSpeed = Math.max(MIN_SPEED, newSpeed - SPEED_INCREMENT);
        newFood = getRandomPos(newSnake);
        spawnExplosion(newHead, COLORS.food);
        
        // Chance to spawn gold coin
        if (Math.random() < GOLDEN_COIN_CHANCE && !prev.goldenCoin) {
          shouldSpawnGold = true;
        }
      } else {
        // Didn't eat, remove tail
        newSnake.pop();
      }

      // Check Golden Coin
      if (prev.goldenCoin && newHead[0] === prev.goldenCoin[0] && newHead[1] === prev.goldenCoin[1]) {
        spawnExplosion(newHead, COLORS.goldenCoin);
        newGoldenCoin = null;
        if (goldenCoinTimeoutRef.current) clearTimeout(goldenCoinTimeoutRef.current);

        // Gamble Logic
        const isBadLuck = Math.random() < GAMBLE_RISK_CHANCE;
        
        if (isBadLuck) {
            // Bad Luck: Increase size by 2 (just push tail copies, they will unroll)
            const tail = newSnake[newSnake.length - 1];
            newSnake.push(tail, tail);
            // Visual feedback could be added here (red explosion?)
        } else {
            // Good Luck: Cut size by 50%
            const newLength = Math.ceil(newSnake.length / 2);
            // Keep the first N segments
            newSnake.splice(newLength);
        }
      }

      if (shouldSpawnGold) {
          // We need to do this outside the reducer or via a separate effect ideally, 
          // but calculating pos here is safe if we pass it to state
          // However, to keep reducer pure, we'll trigger it via effect monitoring score change?
          // Or just hacking it into the state update which effectively schedules it?
          // Let's use a side effect flag or just set it here if we can calculate a valid pos.
          // Since getRandomPos is relatively cheap, we can try finding a spot here.
          // Note: We need to be careful about the state update cycle.
          // Ideally we defer the actual "spawn" logic to a useEffect watching a trigger, 
          // but for this snippet, we can't easily do side-effecty things inside setState.
          // We will handle gold spawning in a useEffect listening to score changes.
      }

      return {
        ...prev,
        snake: newSnake,
        direction: prev.nextDirection,
        score: newScore,
        speed: newSpeed,
        food: newFood,
        goldenCoin: newGoldenCoin,
        highScore: Math.max(newScore, prev.highScore)
      };
    });
  }, []);

  // Game Loop
  useEffect(() => {
    if (gameState.status === 'playing') {
      gameLoopRef.current = window.setInterval(tick, gameState.speed);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [gameState.status, gameState.speed, tick]);

  // Controls
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (gameState.status !== 'playing') return;
      
      setGameState(prev => {
        const currentDir = prev.direction;
        let nextDir = prev.nextDirection;

        // Prevent 180 turns
        if (e.key === 'ArrowUp' || e.key === 'w') {
          if (currentDir !== Direction.DOWN) nextDir = Direction.UP;
        } else if (e.key === 'ArrowDown' || e.key === 's') {
          if (currentDir !== Direction.UP) nextDir = Direction.DOWN;
        } else if (e.key === 'ArrowLeft' || e.key === 'a') {
          if (currentDir !== Direction.RIGHT) nextDir = Direction.LEFT;
        } else if (e.key === 'ArrowRight' || e.key === 'd') {
          if (currentDir !== Direction.LEFT) nextDir = Direction.RIGHT;
        }

        return { ...prev, nextDirection: nextDir };
      });
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [gameState.status]);

  // Spawning Gold Coin separate effect (to avoid side effects in reducer)
  useEffect(() => {
    if (gameState.status === 'playing' && !gameState.goldenCoin && gameState.score > 0) {
        // Simple check: did we just eat? 
        // Since score changed, maybe. 
        // Let's just use the probability check here.
        if (Math.random() < GOLDEN_COIN_CHANCE) {
            spawnGoldenCoin(gameState.snake, gameState.food);
        }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.score]); 


  const startGame = () => {
    setGameState({
      snake: [[0, 1], [0, 2], [0, 3]], // Start centered-ish
      direction: Direction.UP,
      nextDirection: Direction.UP,
      food: [0, -3],
      goldenCoin: null,
      score: 0,
      highScore: gameState.highScore,
      status: 'playing',
      speed: BASE_SPEED
    });
    setExplosions([]);
  };

  return (
    <div className="relative w-full h-full bg-gray-900 text-white select-none">
      {/* 3D Canvas */}
      <Canvas shadows dpr={[1, 2]}>
        <PerspectiveCamera makeDefault position={[0, 12, 12]} fov={50} />
        <OrbitControls 
          enableZoom={false} 
          enablePan={false} 
          minPolarAngle={Math.PI / 4} 
          maxPolarAngle={Math.PI / 3} 
        />
        
        {/* Lighting & Environment */}
        <ambientLight intensity={0.3} />
        <pointLight position={[10, 10, 10]} intensity={1} castShadow />
        <pointLight position={[-10, 10, -10]} intensity={0.5} color="blue" />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <Environment preset="city" />

        {/* Game Scene */}
        <group rotation={[0, 0, 0]}>
            <Board />
            <Snake segments={gameState.snake} />
            <Food position={gameState.food} />
            {gameState.goldenCoin && <GoldenCoin position={gameState.goldenCoin} />}
            
            {explosions.map(exp => (
              <Explosion 
                key={exp.id} 
                position={exp.position} 
                color={exp.color} 
                onComplete={() => handleExplosionComplete(exp.id)} 
              />
            ))}
        </group>
      </Canvas>

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-500 drop-shadow-lg">
            NEON SNAKE
          </h1>
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-lg bg-black/50 p-2 rounded-lg backdrop-blur-sm border border-cyan-500/30">
            <Trophy size={20} className="text-yellow-400" />
            <span>SCORE: {gameState.score}</span>
          </div>
          <div className="text-xs text-gray-400 uppercase tracking-widest">High Score: {gameState.highScore}</div>
        </div>

        {/* Rules Hint */}
        <div className="text-right max-w-xs text-xs text-gray-400 bg-black/50 p-3 rounded-lg backdrop-blur-sm border border-white/10">
          <div className="flex items-center justify-end gap-2 mb-1 text-yellow-400 font-bold">
            <AlertTriangle size={14} />
            <span>GOLDEN COIN</span>
          </div>
          <p>Lasts 3s. High chance to halve length (Good). Slight chance to grow (Bad).</p>
        </div>
      </div>

      {/* Game Over / Start Screen */}
      {gameState.status !== 'playing' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-10">
          <div className="text-center p-8 bg-gray-900/90 border border-cyan-500/50 rounded-2xl shadow-[0_0_50px_rgba(0,255,255,0.3)] transform transition-all scale-100 hover:scale-105">
            {gameState.status === 'gameover' ? (
              <>
                <h2 className="text-5xl font-black text-red-500 mb-2 drop-shadow-[0_0_10px_rgba(255,0,0,0.8)]">GAME OVER</h2>
                <p className="text-xl text-gray-300 mb-6">Final Score: {gameState.score}</p>
              </>
            ) : (
              <div className="mb-6">
                <h2 className="text-5xl font-black text-cyan-400 mb-2 drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">READY?</h2>
                <p className="text-gray-400">Use Arrow Keys or WASD to move</p>
              </div>
            )}
            
            <button 
              onClick={startGame}
              className="group relative px-8 py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xl rounded-xl transition-all overflow-hidden"
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1s_infinite]" />
              <div className="flex items-center gap-3">
                {gameState.status === 'gameover' ? <RefreshCw size={24} /> : <Play size={24} />}
                <span>{gameState.status === 'gameover' ? 'TRY AGAIN' : 'START GAME'}</span>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
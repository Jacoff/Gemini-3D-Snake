export type Vector2 = [number, number]; // x, z on the grid
export type Vector3 = [number, number, number];

export enum Direction {
  UP,
  DOWN,
  LEFT,
  RIGHT
}

export interface GameState {
  snake: Vector2[];
  direction: Direction;
  nextDirection: Direction;
  food: Vector2;
  goldenCoin: Vector2 | null;
  score: number;
  highScore: number;
  status: 'idle' | 'playing' | 'gameover';
  speed: number;
}

export interface Particle {
  id: string;
  position: Vector3;
  color: string;
}

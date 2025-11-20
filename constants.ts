export const GRID_SIZE = 15; // -7 to 7
export const INITIAL_SNAKE_LENGTH = 3;
export const BASE_SPEED = 150; // ms per tick
export const SPEED_INCREMENT = 2;
export const MIN_SPEED = 80;
export const GOLDEN_COIN_LIFESPAN = 3000; // 3 seconds
export const GOLDEN_COIN_CHANCE = 0.15; // 15% chance per regular food eat to spawn gold
export const GAMBLE_RISK_CHANCE = 0.2; // 20% chance to increase size (bad), 80% to halve (good)

export const COLORS = {
  snakeHead: "#00ff88",
  snakeBody: "#00cc6a",
  food: "#ff0055",
  goldenCoin: "#ffd700",
  grid: "#222222",
  background: "#050505"
};

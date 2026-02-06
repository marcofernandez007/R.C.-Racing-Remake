export interface Vector2 {
  x: number;
  y: number;
}

export interface TrackPoint extends Vector2 {
  width: number;
}

export enum ElementType {
  BOOST = 'BOOST',
  SAND = 'SAND',
  POWERUP_BOX = 'POWERUP_BOX',
  MINE = 'MINE',
  BARRIER = 'BARRIER',
  MOVING_HAZARD = 'MOVING_HAZARD',
  MISSILE = 'MISSILE'
}

export interface TrackDecoration extends Vector2 {
  type: 'TREE' | 'BUSH' | 'ROCK' | 'CACTUS' | 'CONE';
  size: number;
}

export enum PowerUpType {
  NITRO = 'NITRO',
  MINE = 'MINE',
  SHIELD = 'SHIELD',
  GHOST = 'GHOST',
  MISSILE = 'MISSILE'
}

export enum TrackTheme {
  CLASSIC = 'CLASSIC',
  DESERT = 'DESERT',
  URBAN = 'URBAN',
  JUNGLE = 'JUNGLE',
  ICE = 'ICE',
  VOLCANO = 'VOLCANO',
  SPACE = 'SPACE',
  HAUNTED = 'HAUNTED',
  AQUATIC = 'AQUATIC'
}

export interface TrackElement extends Vector2 {
  id: string;
  type: ElementType;
  size: number;
  isDynamic?: boolean;
  velocity?: Vector2;
  angle?: number;
  ownerId?: string;
  state?: any;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export interface Car {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  velocity: Vector2;
  lap: number;
  checkpoint: number;
  isAI: boolean;
  boostTimer: number;
  oilTimer: number;
  shieldTimer: number;
  ghostTimer: number;
  powerUp: PowerUpType | null;
  damage: number;
  lastUpdateTime: number;
  startTime: number;
  lapStartTime: number;
  bestLapTime: number;
  totalTime: number;
  aiTargetOffset?: Vector2;
  stuckTimer?: number;
  stats: {
    acceleration: number;
    topSpeed: number;
    handling: number;
  };
}

export enum GameState {
  MENU = 'MENU',
  TRACK_SELECT = 'TRACK_SELECT',
  READY = 'READY',
  RACING = 'RACING',
  FINISHED = 'FINISHED'
}

export interface RaceResult {
  rank: number;
  name: string;
  time: string;
  rawTime: number;
  color: string;
}

export interface TrackData {
  id: string;
  name: string;
  theme: TrackTheme;
  points: TrackPoint[];
  elements: TrackElement[];
  decorations: TrackDecoration[];
}
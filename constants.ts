import { TrackData, ElementType, TrackTheme } from './types';

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 800;

export const NES_PALETTE = {
  RED: '#D82800',
  BLUE: '#0058F8',
  GREEN: '#00A800',
  DARK_GREEN: '#005000',
  YELLOW: '#F8D800',
  WHITE: '#FCFCFC',
  BLACK: '#000000',
  GREY: '#7C7C7C',
  BROWN: '#AC7C00',
  SAND: '#F8B800',
  CYAN: '#3CBCFC'
};

export const PHYSICS = {
  FRICTION: 0.98,
  STEER_SPEED: 0.08,
  ACCELERATION: 0.22,
  REVERSE_ACCEL: 0.1,
  MAX_SPEED: 11,
  BOOST_SPEED: 18,
  DRIFT_FACTOR: 0.92,
  BOOST_DURATION: 60,
  OIL_DURATION: 90,
  MINE_STUN_DURATION: 120,
  SAND_FRICTION: 0.85
};

export const THEME_COLORS = {
  [TrackTheme.CLASSIC]: { GRASS: NES_PALETTE.DARK_GREEN, ROAD: NES_PALETTE.GREY, CURB: NES_PALETTE.WHITE },
  [TrackTheme.DESERT]: { GRASS: NES_PALETTE.SAND, ROAD: NES_PALETTE.BROWN, CURB: NES_PALETTE.WHITE },
  [TrackTheme.URBAN]: { GRASS: '#202020', ROAD: NES_PALETTE.BLACK, CURB: NES_PALETTE.CYAN },
  [TrackTheme.JUNGLE]: { GRASS: '#004000', ROAD: '#402000', CURB: NES_PALETTE.GREEN },
  [TrackTheme.ICE]: { GRASS: '#A0D8F8', ROAD: '#E0F0F8', CURB: NES_PALETTE.BLUE },
  [TrackTheme.VOLCANO]: { GRASS: '#301010', ROAD: '#502020', CURB: NES_PALETTE.RED },
  [TrackTheme.SPACE]: { GRASS: '#000510', ROAD: '#103050', CURB: '#00FFFF' },
  [TrackTheme.HAUNTED]: { GRASS: '#1a0033', ROAD: '#222222', CURB: '#00FF00' },
  [TrackTheme.AQUATIC]: { GRASS: '#004466', ROAD: '#006699', CURB: '#FF66B2' }
};

export const TRACKS: TrackData[] = [
  {
    id: 'desert',
    name: 'DUST DEVIL DOME',
    theme: TrackTheme.DESERT,
    points: [
      { x: 150, y: 400, width: 120 },
      { x: 150, y: 150, width: 120 },
      { x: 1050, y: 150, width: 120 },
      { x: 1050, y: 650, width: 120 },
      { x: 150, y: 650, width: 120 },
    ],
    elements: [
      { id: 'd1', x: 300, y: 150, type: ElementType.SAND, size: 20 },
      { id: 'd2', x: 800, y: 150, type: ElementType.SAND, size: 20 },
      { id: 'd3', x: 1050, y: 400, type: ElementType.BOOST, size: 40 },
      { id: 'd4', x: 600, y: 650, type: ElementType.SAND, size: 25 },
      { id: 'd5', x: 200, y: 550, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'd6', x: 950, y: 250, type: ElementType.POWERUP_BOX, size: 30 },
    ],
    decorations: [
      { x: 50, y: 50, type: 'CACTUS', size: 30 },
      { x: 500, y: 50, type: 'ROCK', size: 40 },
      { x: 1150, y: 750, type: 'CACTUS', size: 25 },
      { x: 400, y: 400, type: 'ROCK', size: 50 },
      { x: 800, y: 500, type: 'CACTUS', size: 35 }
    ]
  },
  {
    id: 'urban',
    name: 'NEON METROPOLIS',
    theme: TrackTheme.URBAN,
    points: [
      { x: 200, y: 400, width: 80 },
      { x: 200, y: 200, width: 80 },
      { x: 400, y: 200, width: 80 },
      { x: 400, y: 400, width: 80 },
      { x: 600, y: 400, width: 80 },
      { x: 600, y: 200, width: 80 },
      { x: 1000, y: 200, width: 80 },
      { x: 1000, y: 600, width: 80 },
      { x: 200, y: 600, width: 80 },
    ],
    elements: [
      { id: 'u1', x: 300, y: 200, type: ElementType.BOOST, size: 30 },
      { id: 'u2', x: 500, y: 400, type: ElementType.BOOST, size: 30 },
      { id: 'u4', x: 1000, y: 400, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'u5', x: 600, y: 600, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'u6', x: 400, y: 500, type: ElementType.POWERUP_BOX, size: 30 },
    ],
    decorations: [
      { x: 100, y: 100, type: 'CONE', size: 15 },
      { x: 700, y: 300, type: 'ROCK', size: 30 },
      { x: 1100, y: 100, type: 'CONE', size: 15 },
      { x: 1100, y: 700, type: 'CONE', size: 15 },
      { x: 400, y: 700, type: 'ROCK', size: 40 }
    ]
  },
  {
    id: 'ice',
    name: 'SNOWY SUMMIT',
    theme: TrackTheme.ICE,
    points: [
      { x: 100, y: 400, width: 90 },
      { x: 100, y: 100, width: 90 },
      { x: 500, y: 100, width: 90 },
      { x: 500, y: 400, width: 90 },
      { x: 900, y: 400, width: 90 },
      { x: 900, y: 700, width: 90 },
      { x: 100, y: 700, width: 90 },
    ],
    elements: [
      { id: 'i1', x: 300, y: 100, type: ElementType.SAND, size: 20 },
      { id: 'i2', x: 700, y: 400, type: ElementType.BOOST, size: 40 },
      { id: 'i3', x: 100, y: 250, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'i4', x: 900, y: 550, type: ElementType.SAND, size: 25 },
      { id: 'i5', x: 500, y: 700, type: ElementType.BOOST, size: 40 },
    ],
    decorations: [
      { x: 250, y: 250, type: 'ROCK', size: 50 },
      { x: 750, y: 150, type: 'ROCK', size: 40 },
      { x: 1000, y: 500, type: 'CONE', size: 20 },
    ]
  },
  {
    id: 'volcano',
    name: 'MAGMA MILE',
    theme: TrackTheme.VOLCANO,
    points: [
      { x: 600, y: 400, width: 100 },
      { x: 300, y: 150, width: 100 },
      { x: 900, y: 150, width: 100 },
      { x: 600, y: 400, width: 100 },
      { x: 300, y: 650, width: 100 },
      { x: 900, y: 650, width: 100 },
    ],
    elements: [
      { id: 'v1', x: 600, y: 400, type: ElementType.SAND, size: 30 },
      { id: 'v2', x: 600, y: 150, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'v3', x: 600, y: 650, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'v4', x: 450, y: 275, type: ElementType.BOOST, size: 40 },
      { id: 'v5', x: 750, y: 525, type: ElementType.BOOST, size: 40 },
    ],
    decorations: [
      { x: 600, y: 50, type: 'ROCK', size: 60 },
      { x: 600, y: 750, type: 'ROCK', size: 60 },
      { x: 100, y: 400, type: 'CONE', size: 20 },
      { x: 1100, y: 400, type: 'CONE', size: 20 },
    ]
  },
  {
    id: 'space',
    name: 'SPACE STATION X',
    theme: TrackTheme.SPACE,
    points: [
      { x: 600, y: 100, width: 100 },
      { x: 1000, y: 400, width: 80 },
      { x: 600, y: 700, width: 100 },
      { x: 200, y: 400, width: 80 },
      { x: 600, y: 100, width: 100 },
    ],
    elements: [
      { id: 's1', x: 800, y: 250, type: ElementType.BOOST, size: 40 },
      { id: 's2', x: 400, y: 550, type: ElementType.BOOST, size: 40 },
      { id: 's3', x: 600, y: 400, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 's4', x: 1000, y: 200, type: ElementType.SAND, size: 30 },
    ],
    decorations: [
      { x: 100, y: 100, type: 'ROCK', size: 80 },
      { x: 1100, y: 700, type: 'ROCK', size: 60 },
      { x: 600, y: 400, type: 'CONE', size: 20 },
    ]
  },
  {
    id: 'haunted',
    name: 'HAUNTED HIGHWAY',
    theme: TrackTheme.HAUNTED,
    points: [
      { x: 200, y: 200, width: 70 },
      { x: 1000, y: 200, width: 70 },
      { x: 200, y: 400, width: 70 },
      { x: 1000, y: 600, width: 70 },
      { x: 200, y: 600, width: 70 },
    ],
    elements: [
      { id: 'h1', x: 600, y: 200, type: ElementType.MINE, size: 25, isDynamic: true },
      { id: 'h2', x: 600, y: 400, type: ElementType.BOOST, size: 40 },
      { id: 'h3', x: 600, y: 600, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'h4', x: 400, y: 300, type: ElementType.SAND, size: 40 },
    ],
    decorations: [
      { x: 100, y: 400, type: 'TREE', size: 70 },
      { x: 1100, y: 300, type: 'TREE', size: 70 },
      { x: 500, y: 100, type: 'ROCK', size: 30 },
    ]
  },
  {
    id: 'aquatic',
    name: 'CORAL CANYON',
    theme: TrackTheme.AQUATIC,
    points: [
      { x: 100, y: 100, width: 110 },
      { x: 1100, y: 100, width: 110 },
      { x: 1100, y: 700, width: 110 },
      { x: 100, y: 700, width: 110 },
      { x: 600, y: 400, width: 110 },
    ],
    elements: [
      { id: 'a1', x: 600, y: 100, type: ElementType.BOOST, size: 50 },
      { id: 'a2', x: 1100, y: 400, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'a3', x: 100, y: 400, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'a4', x: 400, y: 400, type: ElementType.SAND, size: 30 },
      { id: 'a5', x: 800, y: 400, type: ElementType.SAND, size: 30 },
    ],
    decorations: [
      { x: 300, y: 300, type: 'BUSH', size: 50 },
      { x: 900, y: 500, type: 'BUSH', size: 40 },
      { x: 600, y: 600, type: 'ROCK', size: 60 },
    ]
  },
  {
    id: 'jungle',
    name: 'FORBIDDEN CANOPY',
    theme: TrackTheme.JUNGLE,
    points: [
      { x: 200, y: 300, width: 90 },
      { x: 400, y: 150, width: 80 },
      { x: 700, y: 250, width: 80 },
      { x: 950, y: 150, width: 100 },
      { x: 1000, y: 500, width: 100 },
      { x: 800, y: 700, width: 80 },
      { x: 400, y: 550, width: 80 },
      { x: 150, y: 700, width: 100 },
    ],
    elements: [
      { id: 'j2', x: 850, y: 200, type: ElementType.BOOST, size: 40 },
      { id: 'j4', x: 600, y: 650, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'j5', x: 250, y: 650, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'j6', x: 500, y: 300, type: ElementType.POWERUP_BOX, size: 30 },
    ],
    decorations: [
      { x: 50, y: 400, type: 'TREE', size: 60 },
      { x: 600, y: 100, type: 'BUSH', size: 40 },
      { x: 800, y: 400, type: 'TREE', size: 70 },
      { x: 200, y: 500, type: 'BUSH', size: 35 },
      { x: 1100, y: 300, type: 'TREE', size: 55 }
    ]
  },
  {
    id: 'grandprix',
    name: 'GRAND PRIX CIRCUIT',
    theme: TrackTheme.CLASSIC,
    points: [
      { x: 200, y: 200, width: 100 },
      { x: 1000, y: 200, width: 100 },
      { x: 1000, y: 600, width: 100 },
      { x: 200, y: 600, width: 100 },
    ],
    elements: [
      { id: 'gp1', x: 600, y: 200, type: ElementType.BOOST, size: 40 },
      { id: 'gp2', x: 600, y: 600, type: ElementType.BOOST, size: 40 },
      { id: 'gp3', x: 1000, y: 400, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'gp4', x: 200, y: 400, type: ElementType.POWERUP_BOX, size: 30 },
      { id: 'gp5', x: 400, y: 200, type: ElementType.SAND, size: 20 },
      { id: 'gp6', x: 800, y: 600, type: ElementType.SAND, size: 20 },
    ],
    decorations: [
      { x: 500, y: 400, type: 'ROCK', size: 50 },
      { x: 700, y: 400, type: 'BUSH', size: 40 },
    ]
  }
];

export const PLAYER_COLORS = [NES_PALETTE.RED, NES_PALETTE.GREEN, NES_PALETTE.BLUE, NES_PALETTE.YELLOW];
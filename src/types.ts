export type OperationType = 'add' | 'sub' | 'mul' | 'div' | 'mixed';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type GameMode = 'endless' | 'timer' | 'target';
export type PlayerCount = 1 | 2 | 3 | 4;
export type ScreenState = 'lobby' | 'playing' | 'victory';
export type MonsterKind = 'slime' | 'goblin' | 'golem' | 'bat' | 'boss';

export interface GameConfig {
  playerCount: PlayerCount;
  operation: OperationType;
  difficulty: DifficultyLevel;
  mode: GameMode;
  targetKills: number; // default 15
  timerSeconds: number; // default 120
  muted: boolean;
}

export interface MathQuestion {
  text: string;
  answer: number;
  op: Exclude<OperationType, 'mixed'>;
}

export interface PlayerResult {
  id: number;
  name: string;
  biomeName: string;
  accentColor: string;
  kills: number;
  maxCombo: number;
  correctCount: number;
  wrongCount: number;
  hp: number;
  eliminated: boolean;
}

export interface BiomeTheme {
  id: number;
  name: string;
  shortName: string;
  heroName: string;
  accent: string;
  accentGlow: string;
  accentDark: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  sunGlow: string;
  farHill: string;
  midHill: string;
  nearHill: string;
  groundTop: string;
  groundBottom: string;
  groundHighlight: string;
  treePrimary: string;
  treeSecondary: string;
  particleColor: string;
  heroRobe: string;
  heroRobeDark: string;
  heroTrim: string;
  heroHat: string;
  heroMagic: string;
  heroSkin: string;
  panelBg: string;
  panelBorder: string;
  numpadBg: string;
  numpadShadow: string;
}

export type CountingDirection = 'asc' | 'desc';
export type ScorePreference = 'higher_better' | 'lower_better';
export type TargetOutcome = 'first_over_wins' | 'first_over_loses';

export interface Player {
  id: string;
  name: string;
  color: string;
}

export interface GameConfig {
  direction: CountingDirection;
  scorePreference: ScorePreference;
  startScore: number;
  targetScore: number;
  targetOutcome: TargetOutcome;
}

export interface RoundEntry {
  roundNumber: number;
  deltas: Record<string, number>;
  totalsAfter: Record<string, number>;
  timestamp: number;
}

export type GameStatus = 'playing' | 'finished';

export interface GameResult {
  isTie: boolean;
  reason: 'multiple_crossed' | 'single_crossed_wins' | 'single_crossed_loses' | 'manual_end';
  crossedPlayerIds: string[];
  winnerIds: string[];
  loserIds: string[];
}

export interface GameState {
  id: string;
  config: GameConfig;
  players: Player[];
  rounds: RoundEntry[];
  status: GameStatus;
  result: GameResult | null;
  createdAt: number;
}

export const PLAYER_COLORS = [
  '#3B82F6', // blue
  '#10B981', // emerald
  '#F59E0B', // amber
  '#EF4444', // red
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#06B6D4', // cyan
  '#F97316', // orange
  '#14B8A6', // teal
  '#6366F1', // indigo
  '#84CC16', // lime
  '#D946EF', // fuchsia
];

export const DEFAULT_CONFIG: GameConfig = {
  direction: 'asc',
  scorePreference: 'higher_better',
  startScore: 0,
  targetScore: 100,
  targetOutcome: 'first_over_wins',
};

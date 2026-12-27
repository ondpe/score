import {
  PLAYER_COLORS,
  type GameConfig,
  type GameResult,
  type GameState,
  type Player,
  type RoundEntry,
} from './types';

export function createGame(playerNames: string[], config: GameConfig): GameState {
  const players: Player[] = playerNames.map((rawName, idx) => ({
    id: `p_${idx + 1}_${Date.now().toString(36)}`,
    name: rawName.trim() || `Hráč ${idx + 1}`,
    color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
  }));

  return {
    id: `game_${Date.now().toString(36)}`,
    config,
    players,
    rounds: [],
    status: 'playing',
    result: null,
    createdAt: Date.now(),
  };
}

export function getCurrentTotals(game: GameState): Record<string, number> {
  if (game.rounds.length > 0) {
    return game.rounds[game.rounds.length - 1].totalsAfter;
  }
  const totals: Record<string, number> = {};
  for (const p of game.players) {
    totals[p.id] = game.config.startScore;
  }
  return totals;
}

export function hasCrossedTarget(score: number, config: GameConfig): boolean {
  if (config.direction === 'asc') {
    return score >= config.targetScore;
  }
  return score <= config.targetScore;
}

export function getProgressRatio(score: number, config: GameConfig): number {
  const span = config.targetScore - config.startScore;
  if (span === 0) return 0;
  const raw = (score - config.startScore) / span;
  return Math.max(0, Math.min(1, raw));
}

export function sortPlayersByRank(
  players: Player[],
  totals: Record<string, number>,
  config: GameConfig
): Player[] {
  return [...players].sort((a, b) => {
    const scoreA = totals[a.id] ?? config.startScore;
    const scoreB = totals[b.id] ?? config.startScore;
    if (scoreA === scoreB) return 0;
    if (config.scorePreference === 'higher_better') {
      return scoreB - scoreA;
    }
    return scoreA - scoreB;
  });
}

export function evaluateRoundResult(
  players: Player[],
  totals: Record<string, number>,
  config: GameConfig
): GameResult | null {
  const crossed = players.filter((p) => hasCrossedTarget(totals[p.id], config));
  if (crossed.length === 0) {
    return null;
  }

  const crossedIds = crossed.map((p) => p.id);

  // Rule: "Více přes remíza" -> if 2 or more players cross the target in the same round, it's a tie.
  if (crossed.length > 1) {
    return {
      isTie: true,
      reason: 'multiple_crossed',
      crossedPlayerIds: crossedIds,
      winnerIds: [],
      loserIds: [],
    };
  }

  // Exactly one player crossed the target
  const soleCrossed = crossed[0];

  if (config.targetOutcome === 'first_over_wins') {
    return {
      isTie: false,
      reason: 'single_crossed_wins',
      crossedPlayerIds: crossedIds,
      winnerIds: [soleCrossed.id],
      loserIds: [],
    };
  }

  // first_over_loses: the player who crossed loses; best remaining player(s) win
  const remaining = players.filter((p) => p.id !== soleCrossed.id);
  if (remaining.length === 0) {
    return {
      isTie: false,
      reason: 'single_crossed_loses',
      crossedPlayerIds: crossedIds,
      winnerIds: [],
      loserIds: [soleCrossed.id],
    };
  }

  const sortedRemaining = sortPlayersByRank(remaining, totals, config);
  const bestScore = totals[sortedRemaining[0].id];
  const winners = sortedRemaining
    .filter((p) => totals[p.id] === bestScore)
    .map((p) => p.id);

  return {
    isTie: winners.length > 1,
    reason: 'single_crossed_loses',
    crossedPlayerIds: crossedIds,
    winnerIds: winners,
    loserIds: [soleCrossed.id],
  };
}

export function addRound(
  game: GameState,
  deltas: Record<string, number>
): GameState {
  const prevTotals = getCurrentTotals(game);
  const totalsAfter: Record<string, number> = {};

  for (const p of game.players) {
    const delta = Number.isFinite(deltas[p.id]) ? deltas[p.id] : 0;
    totalsAfter[p.id] = (prevTotals[p.id] ?? game.config.startScore) + delta;
  }

  const newRound: RoundEntry = {
    roundNumber: game.rounds.length + 1,
    deltas: { ...deltas },
    totalsAfter,
    timestamp: Date.now(),
  };

  const result = evaluateRoundResult(game.players, totalsAfter, game.config);

  return {
    ...game,
    rounds: [...game.rounds, newRound],
    status: result ? 'finished' : 'playing',
    result,
  };
}

export function undoLastRound(game: GameState): GameState {
  if (game.rounds.length === 0) return game;
  const nextRounds = game.rounds.slice(0, -1);
  return {
    ...game,
    rounds: nextRounds,
    status: 'playing',
    result: null,
  };
}

export function finishGameManually(game: GameState): GameState {
  const totals = getCurrentTotals(game);
  const ranked = sortPlayersByRank(game.players, totals, game.config);
  const bestScore = ranked.length > 0 ? totals[ranked[0].id] : game.config.startScore;
  const winnerIds = ranked
    .filter((p) => totals[p.id] === bestScore)
    .map((p) => p.id);

  return {
    ...game,
    status: 'finished',
    result: {
      isTie: winnerIds.length > 1,
      reason: 'manual_end',
      crossedPlayerIds: [],
      winnerIds,
      loserIds: [],
    },
  };
}

export function renamePlayers(
  game: GameState,
  namesById: Record<string, string>
): GameState {
  return {
    ...game,
    players: game.players.map((p, idx) => ({
      ...p,
      name: (namesById[p.id] ?? p.name).trim() || `Hráč ${idx + 1}`,
    })),
  };
}

export function formatDelta(value: number): string {
  if (value > 0) return `+${value}`;
  return `${value}`;
}

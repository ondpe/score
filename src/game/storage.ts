import type { GameState } from './types';

const ACTIVE_GAME_KEY = 'score_ondpe_active_game_v1';
const LAST_PLAYERS_KEY = 'score_ondpe_last_players_v1';

export function loadActiveGame(): GameState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.players) || !parsed.config) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveGame(game: GameState | null): void {
  try {
    if (!game) {
      localStorage.removeItem(ACTIVE_GAME_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_GAME_KEY, JSON.stringify(game));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function loadLastPlayerNames(): string[] {
  try {
    const raw = localStorage.getItem(LAST_PLAYERS_KEY);
    if (!raw) return ['Hráč 1', 'Hráč 2'];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length >= 2) {
      return parsed.map((n) => String(n));
    }
    return ['Hráč 1', 'Hráč 2'];
  } catch {
    return ['Hráč 1', 'Hráč 2'];
  }
}

export function saveLastPlayerNames(names: string[]): void {
  try {
    localStorage.setItem(LAST_PLAYERS_KEY, JSON.stringify(names));
  } catch {
    // Ignore
  }
}

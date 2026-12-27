import { useEffect, useState } from 'react';
import { GameScreen } from './components/GameScreen';
import { SetupScreen } from './components/SetupScreen';
import {
  addRound,
  createGame,
  finishGameManually,
  renamePlayers,
  undoLastRound,
} from './game/logic';
import {
  loadActiveGame,
  loadLastPlayerNames,
  saveActiveGame,
  saveLastPlayerNames,
} from './game/storage';
import {
  applyTheme,
  loadThemeMode,
  saveThemeMode,
  type ThemeMode,
} from './game/theme';
import type { GameConfig, GameState } from './game/types';

export default function App() {
  const [game, setGame] = useState<GameState | null>(() => loadActiveGame());
  const [lastPlayerNames, setLastPlayerNames] = useState<string[]>(() =>
    loadLastPlayerNames()
  );
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());

  useEffect(() => {
    applyTheme(theme);
    saveThemeMode(theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (theme === 'system') applyTheme('system');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  useEffect(() => {
    saveActiveGame(game);
  }, [game]);

  const handleStartGame = (playerNames: string[], config: GameConfig) => {
    const cleaned = playerNames.map((n, i) => n.trim() || `Hráč ${i + 1}`);
    setLastPlayerNames(cleaned);
    saveLastPlayerNames(cleaned);
    setGame(createGame(cleaned, config));
  };

  const handleSaveRound = (deltas: Record<string, number>) => {
    setGame((prev) => (prev ? addRound(prev, deltas) : prev));
  };

  const handleUndoLastRound = () => {
    setGame((prev) => (prev ? undoLastRound(prev) : prev));
  };

  const handleRenamePlayers = (namesById: Record<string, string>) => {
    setGame((prev) => {
      if (!prev) return null;
      const updated = renamePlayers(prev, namesById);
      const nextNames = updated.players.map((p) => p.name);
      setLastPlayerNames(nextNames);
      saveLastPlayerNames(nextNames);
      return updated;
    });
  };

  const handleFinishGame = () => {
    setGame((prev) => (prev ? finishGameManually(prev) : prev));
  };

  const handleRematch = () => {
    setGame((prev) => {
      if (!prev) return null;
      return createGame(
        prev.players.map((p) => p.name),
        prev.config
      );
    });
  };

  const handleNewGame = () => {
    setGame(null);
  };

  if (!game) {
    return (
      <SetupScreen
        initialPlayerNames={lastPlayerNames}
        theme={theme}
        onChangeTheme={setTheme}
        onStartGame={handleStartGame}
      />
    );
  }

  return (
    <GameScreen
      game={game}
      theme={theme}
      onChangeTheme={setTheme}
      onSaveRound={handleSaveRound}
      onUndoLastRound={handleUndoLastRound}
      onRenamePlayers={handleRenamePlayers}
      onFinishGame={handleFinishGame}
      onRematch={handleRematch}
      onNewGame={handleNewGame}
    />
  );
}

import { useEffect, useState } from 'react';
import { GameScreen } from './components/GameScreen';
import { SetupScreen } from './components/SetupScreen';
import { addRound, createGame, undoLastRound } from './game/logic';
import {
  loadActiveGame,
  loadLastPlayerNames,
  saveActiveGame,
  saveLastPlayerNames,
} from './game/storage';
import type { GameConfig, GameState } from './game/types';

export default function App() {
  const [game, setGame] = useState<GameState | null>(() => loadActiveGame());
  const [lastPlayerNames, setLastPlayerNames] = useState<string[]>(() =>
    loadLastPlayerNames()
  );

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
    if (game && game.rounds.length > 0 && game.status === 'playing') {
      const confirmed = window.confirm(
        'Opravdu chceš ukončit rozehranou hru a začít novou?'
      );
      if (!confirmed) return;
    }
    setGame(null);
  };

  if (!game) {
    return (
      <SetupScreen
        initialPlayerNames={lastPlayerNames}
        onStartGame={handleStartGame}
      />
    );
  }

  return (
    <GameScreen
      game={game}
      onSaveRound={handleSaveRound}
      onUndoLastRound={handleUndoLastRound}
      onRematch={handleRematch}
      onNewGame={handleNewGame}
    />
  );
}

import { useState } from 'react';
import {
  Check,
  History,
  PlusCircle,
  RotateCcw,
  Scale,
  Trophy,
  Undo2,
} from 'lucide-react';
import {
  formatDelta,
  getCurrentTotals,
  getProgressRatio,
  sortPlayersByRank,
} from '../game/logic';
import type { GameState } from '../game/types';

interface GameScreenProps {
  game: GameState;
  onSaveRound: (deltas: Record<string, number>) => void;
  onUndoLastRound: () => void;
  onRematch: () => void;
  onNewGame: () => void;
}

type ActiveTab = 'round' | 'results';

export function GameScreen({
  game,
  onSaveRound,
  onUndoLastRound,
  onRematch,
  onNewGame,
}: GameScreenProps) {
  const [tab, setTab] = useState<ActiveTab>(
    game.status === 'finished' ? 'results' : 'round'
  );
  const [deltas, setDeltas] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const p of game.players) init[p.id] = 0;
    return init;
  });

  const totals = getCurrentTotals(game);
  const rankedPlayers = sortPlayersByRank(game.players, totals, game.config);
  const nextRoundNumber = game.rounds.length + 1;

  const adjustDelta = (playerId: string, amount: number) => {
    setDeltas((prev) => ({
      ...prev,
      [playerId]: (prev[playerId] ?? 0) + amount,
    }));
  };

  const setExactDelta = (playerId: string, raw: string) => {
    if (raw === '' || raw === '-') {
      setDeltas((prev) => ({ ...prev, [playerId]: 0 }));
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      setDeltas((prev) => ({ ...prev, [playerId]: parsed }));
    }
  };

  const toggleSign = (playerId: string) => {
    setDeltas((prev) => ({
      ...prev,
      [playerId]: -(prev[playerId] ?? 0),
    }));
  };

  const handleSave = () => {
    onSaveRound(deltas);
    const reset: Record<string, number> = {};
    for (const p of game.players) reset[p.id] = 0;
    setDeltas(reset);
    setTab('results');
  };

  const getPlayerName = (id: string) =>
    game.players.find((p) => p.id === id)?.name ?? 'Hráč';

  const renderResultBanner = () => {
    if (game.status !== 'finished' || !game.result) return null;
    const { isTie, reason, crossedPlayerIds, winnerIds, loserIds } =
      game.result;

    if (reason === 'multiple_crossed') {
      const names = crossedPlayerIds.map(getPlayerName).join(', ');
      return (
        <div className="result-banner tie">
          <div className="result-badge">
            <Scale size={14} /> Konec hry
          </div>
          <h2 className="result-title">Remíza!</h2>
          <p className="result-desc">
            Více hráčů přesáhlo cíl ({game.config.targetScore}) ve stejném kole:{' '}
            <strong>{names}</strong>
          </p>
        </div>
      );
    }

    if (isTie) {
      const winnersText = winnerIds.map(getPlayerName).join(', ');
      const loserText = loserIds.map(getPlayerName).join(', ');
      return (
        <div className="result-banner tie">
          <div className="result-badge">
            <Scale size={14} /> Konec hry
          </div>
          <h2 className="result-title">Remíza!</h2>
          <p className="result-desc">
            Shodné nejlepší skóre: <strong>{winnersText}</strong>
            {loserText ? ` (${loserText} přesáhl/a limit)` : ''}
          </p>
        </div>
      );
    }

    const winnerName = winnerIds.map(getPlayerName).join(', ');
    const loserName = loserIds.map(getPlayerName).join(', ');

    return (
      <div className="result-banner">
        <div className="result-badge">
          <Trophy size={14} /> Vítěz hry
        </div>
        <h2 className="result-title">{winnerName}</h2>
        <p className="result-desc">
          {reason === 'single_crossed_wins'
            ? `První přes cíl (${game.config.targetScore})`
            : `${loserName} přesáhl/a limit (${game.config.targetScore}) a prohrál/a`}
        </p>
      </div>
    );
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="brand-title">
          <div className="brand-badge">
            <Trophy size={18} />
          </div>
          <div>
            <h1>
              {game.status === 'finished'
                ? 'Konec hry'
                : `Kolo ${nextRoundNumber}`}
            </h1>
            <div className="brand-subtitle">
              {game.config.startScore} → {game.config.targetScore} •{' '}
              {game.config.scorePreference === 'higher_better'
                ? 'Víc lépe'
                : 'Víc hůře'}
            </div>
          </div>
        </div>
        <button type="button" className="btn-ghost" onClick={onNewGame}>
          Nová hra
        </button>
      </header>

      <div className="rules-pill">
        <span className="pill-tag">
          {game.config.direction === 'asc' ? 'Vzestupně' : 'Sestupně'}
        </span>
        <span className="pill-tag">
          {game.config.targetOutcome === 'first_over_wins'
            ? 'První přes vyhrál'
            : 'První přes prohrál'}
        </span>
        <span className="pill-tag">Odehráno kol: {game.rounds.length}</span>
      </div>

      {/* Mode Tabs */}
      <div className="segmented" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`segmented-btn ${tab === 'round' ? 'active' : ''}`}
          disabled={game.status === 'finished'}
          onClick={() => setTab('round')}
        >
          <PlusCircle size={16} />
          Zadat kolo #{nextRoundNumber}
        </button>
        <button
          type="button"
          className={`segmented-btn ${tab === 'results' ? 'active' : ''}`}
          onClick={() => setTab('results')}
        >
          <History size={16} />
          Výsledky ({game.rounds.length})
        </button>
      </div>

      {tab === 'round' && game.status === 'playing' ? (
        <div>
          {game.players.map((player) => {
            const currentScore = totals[player.id] ?? game.config.startScore;
            const delta = deltas[player.id] ?? 0;
            const projected = currentScore + delta;
            const progress = getProgressRatio(projected, game.config);

            return (
              <div className="player-card" key={player.id}>
                <div className="player-card-head">
                  <div className="player-identity">
                    <span
                      className="player-dot"
                      style={{ backgroundColor: player.color }}
                    />
                    <span className="player-name">{player.name}</span>
                  </div>
                  <div className="score-summary">
                    <span className="score-total">{currentScore}</span>
                    {delta !== 0 && (
                      <span
                        className={`score-preview ${
                          delta > 0 ? 'pos' : 'neg'
                        }`}
                      >
                        → {projected}
                      </span>
                    )}
                  </div>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.round(progress * 100)}%`,
                      backgroundColor: player.color,
                    }}
                  />
                </div>

                <div className="delta-row">
                  <button
                    type="button"
                    className="delta-chip neg"
                    onClick={() => adjustDelta(player.id, -10)}
                  >
                    -10
                  </button>
                  <button
                    type="button"
                    className="delta-chip neg"
                    onClick={() => adjustDelta(player.id, -5)}
                  >
                    -5
                  </button>
                  <button
                    type="button"
                    className="delta-chip neg"
                    onClick={() => adjustDelta(player.id, -1)}
                  >
                    -1
                  </button>

                  <div className="delta-input-wrap">
                    <button
                      type="button"
                      className="delta-sign-btn"
                      aria-label="Změnit znaménko"
                      onClick={() => toggleSign(player.id)}
                    >
                      ±
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      className="delta-input"
                      aria-label={`Body pro ${player.name}`}
                      value={delta === 0 ? '' : String(delta)}
                      placeholder="0"
                      onChange={(e) => setExactDelta(player.id, e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    className="delta-chip pos"
                    onClick={() => adjustDelta(player.id, 1)}
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    className="delta-chip pos"
                    onClick={() => adjustDelta(player.id, 5)}
                  >
                    +5
                  </button>
                  <button
                    type="button"
                    className="delta-chip pos"
                    onClick={() => adjustDelta(player.id, 10)}
                  >
                    +10
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div>
          {renderResultBanner()}

          {/* Standings */}
          <section className="card">
            <div className="section-label">
              <span>Aktuální pořadí</span>
              <span>Cíl: {game.config.targetScore}</span>
            </div>
            {rankedPlayers.map((player, index) => {
              const score = totals[player.id] ?? game.config.startScore;
              const lastRound =
                game.rounds.length > 0
                  ? game.rounds[game.rounds.length - 1]
                  : null;
              const lastDelta = lastRound ? lastRound.deltas[player.id] ?? 0 : 0;

              return (
                <div className="leaderboard-row" key={player.id}>
                  <div className="player-identity">
                    <span className={`rank-pill ${index === 0 ? 'first' : ''}`}>
                      {index + 1}
                    </span>
                    <span
                      className="player-dot"
                      style={{ backgroundColor: player.color }}
                    />
                    <span className="player-name">{player.name}</span>
                  </div>
                  <div className="score-summary">
                    {lastRound && lastDelta !== 0 && (
                      <span
                        className={`score-preview ${
                          lastDelta > 0 ? 'pos' : 'neg'
                        }`}
                      >
                        ({formatDelta(lastDelta)})
                      </span>
                    )}
                    <span className="score-total">{score}</span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Round History */}
          {game.rounds.length > 0 && (
            <section className="card">
              <div className="section-label">
                <span>Historie kol</span>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={onUndoLastRound}
                >
                  <Undo2 size={13} />
                  Zpět poslední kolo
                </button>
              </div>
              <div className="history-scroll">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>Kolo</th>
                      {game.players.map((p) => (
                        <th key={p.id}>{p.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...game.rounds].reverse().map((round) => (
                      <tr key={round.roundNumber}>
                        <td>#{round.roundNumber}</td>
                        {game.players.map((p) => {
                          const d = round.deltas[p.id] ?? 0;
                          const total = round.totalsAfter[p.id] ?? 0;
                          return (
                            <td key={p.id}>
                              <strong>{total}</strong>
                              <span
                                className={`delta-sub ${
                                  d > 0 ? 'pos' : d < 0 ? 'neg' : ''
                                }`}
                              >
                                {d === 0 ? '0' : formatDelta(d)}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Bottom Sticky Action */}
      <div className="bottom-bar">
        <div className="bottom-bar-inner">
          {game.status === 'finished' ? (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={onNewGame}
              >
                Nová hra
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onRematch();
                  setTab('round');
                }}
              >
                <RotateCcw size={18} />
                Odveta
              </button>
            </>
          ) : tab === 'round' ? (
            <button type="button" className="btn-primary" onClick={handleSave}>
              <Check size={18} />
              Uložit kolo #{nextRoundNumber}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setTab('round')}
            >
              <PlusCircle size={18} />
              Další kolo (#{nextRoundNumber})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

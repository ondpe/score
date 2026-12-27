import { useState } from 'react';
import {
  Check,
  Flag,
  History,
  Menu,
  Monitor,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Sun,
  TrendingDown,
  TrendingUp,
  Trophy,
  Undo2,
  X,
} from 'lucide-react';
import {
  formatDelta,
  getCurrentTotals,
  getProgressRatio,
  sortPlayersByRank,
} from '../game/logic';
import type { ThemeMode } from '../game/theme';
import type { GameState } from '../game/types';

interface GameScreenProps {
  game: GameState;
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onSaveRound: (deltas: Record<string, number>) => void;
  onUndoLastRound: () => void;
  onRenamePlayers: (namesById: Record<string, string>) => void;
  onFinishGame: () => void;
  onRematch: () => void;
  onNewGame: () => void;
}

type ActiveModal = null | 'menu' | 'rename' | 'history' | 'confirm_end';

export function GameScreen({
  game,
  theme,
  onChangeTheme,
  onSaveRound,
  onUndoLastRound,
  onRenamePlayers,
  onFinishGame,
  onRematch,
  onNewGame,
}: GameScreenProps) {
  const [deltas, setDeltas] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const p of game.players) init[p.id] = 0;
    return init;
  });
  const [modal, setModal] = useState<ActiveModal>(null);
  const [draftNames, setDraftNames] = useState<Record<string, string>>({});

  const totals = getCurrentTotals(game);
  const rankedPlayers = sortPlayersByRank(game.players, totals, game.config);
  const nextRoundNumber = game.rounds.length + 1;
  const lastRound =
    game.rounds.length > 0 ? game.rounds[game.rounds.length - 1] : null;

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
  };

  const openRenameModal = () => {
    const names: Record<string, string> = {};
    for (const p of game.players) names[p.id] = p.name;
    setDraftNames(names);
    setModal('rename');
  };

  const handleSaveNames = () => {
    onRenamePlayers(draftNames);
    setModal(null);
  };

  const handleConfirmEnd = () => {
    onFinishGame();
    setModal(null);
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
        <div className="result-banner">
          <div className="result-icon">
            <Scale size={20} />
          </div>
          <h2 className="result-title">Remíza</h2>
          <p className="result-desc">{names}</p>
        </div>
      );
    }

    if (isTie) {
      const winnersText = winnerIds.map(getPlayerName).join(', ');
      return (
        <div className="result-banner">
          <div className="result-icon">
            <Scale size={20} />
          </div>
          <h2 className="result-title">Remíza</h2>
          <p className="result-desc">{winnersText}</p>
        </div>
      );
    }

    const winnerName = winnerIds.map(getPlayerName).join(', ');
    const loserName = loserIds.map(getPlayerName).join(', ');

    let desc = `${game.rounds.length} kol`;
    if (reason === 'single_crossed_wins') {
      desc = `Cíl ${game.config.targetScore}`;
    } else if (reason === 'single_crossed_loses') {
      desc = `${loserName} přes ${game.config.targetScore}`;
    }

    return (
      <div className="result-banner">
        <div className="result-icon">
          <Trophy size={20} />
        </div>
        <h2 className="result-title">{winnerName}</h2>
        <p className="result-desc">{desc}</p>
      </div>
    );
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="header-title-group">
          <h1>
            {game.status === 'finished' ? 'Výsledky' : `#${nextRoundNumber}`}
          </h1>
          <span className="header-meta">
            {game.config.startScore}→{game.config.targetScore}
            {game.config.scorePreference === 'higher_better' ? (
              <TrendingUp size={14} aria-label="Víc lépe" />
            ) : (
              <TrendingDown size={14} aria-label="Míň lépe" />
            )}
          </span>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Menu"
          onClick={() => setModal('menu')}
        >
          <Menu size={20} />
        </button>
      </header>

      {game.status === 'finished' ? (
        <div>
          {renderResultBanner()}

          <section className="card">
            {rankedPlayers.map((player, index) => {
              const score = totals[player.id] ?? game.config.startScore;
              return (
                <div className="leaderboard-row" key={player.id}>
                  <div className="player-identity">
                    <span className={`rank-num ${index === 0 ? 'first' : ''}`}>
                      {index + 1}
                    </span>
                    <span
                      className="player-dot"
                      style={{ backgroundColor: player.color }}
                    />
                    <span className="player-name">{player.name}</span>
                  </div>
                  <span className="score-total">{score}</span>
                </div>
              );
            })}
          </section>

          {game.rounds.length > 0 && (
            <section className="card">
              <div className="history-scroll">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      {game.players.map((p) => (
                        <th key={p.id}>{p.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...game.rounds].reverse().map((round) => (
                      <tr key={round.roundNumber}>
                        <td>{round.roundNumber}</td>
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
      ) : (
        <div>
          {/* Top: Compact Current Standings */}
          <section className="card">
            <div className="standings-list">
              {rankedPlayers.map((player, index) => {
                const score = totals[player.id] ?? game.config.startScore;
                const progress = getProgressRatio(score, game.config);
                const lastDelta = lastRound
                  ? lastRound.deltas[player.id] ?? 0
                  : 0;

                return (
                  <div className="standing-item" key={player.id}>
                    <div className="standing-row">
                      <div className="player-identity">
                        <span
                          className={`rank-num ${index === 0 ? 'first' : ''}`}
                        >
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
                            {formatDelta(lastDelta)}
                          </span>
                        )}
                        <span className="score-total">{score}</span>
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
                  </div>
                );
              })}
            </div>
          </section>

          {/* Middle: Round Input */}
          {game.players.map((player) => {
            const currentScore = totals[player.id] ?? game.config.startScore;
            const delta = deltas[player.id] ?? 0;
            const projected = currentScore + delta;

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
                    {delta !== 0 ? (
                      <span
                        className={`score-preview ${
                          delta > 0 ? 'pos' : 'neg'
                        }`}
                      >
                        {currentScore} → {projected}
                      </span>
                    ) : (
                      <span className="score-preview">{currentScore}</span>
                    )}
                  </div>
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
      )}

      {/* Bottom Sticky Action */}
      <div className="bottom-bar">
        <div className="bottom-bar-inner">
          {game.status === 'finished' ? (
            <>
              <button
                type="button"
                className="btn-secondary"
                aria-label="Nová hra"
                onClick={onNewGame}
              >
                <Plus size={18} />
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={onRematch}
              >
                <RotateCcw size={17} />
                Odveta
              </button>
            </>
          ) : (
            <button type="button" className="btn-primary" onClick={handleSave}>
              <Check size={18} />
              Potvrdit kolo #{nextRoundNumber}
            </button>
          )}
        </div>
      </div>

      {/* Modals / Sheets */}
      {modal !== null && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            {modal === 'menu' && (
              <>
                <div className="modal-header">
                  <h2>Menu</h2>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    aria-label="Zavřít"
                    onClick={() => setModal(null)}
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="theme-row">
                  <span className="rule-label">Vzhled</span>
                  <div className="segmented segmented-3">
                    <button
                      type="button"
                      className={`segmented-btn ${
                        theme === 'system' ? 'active' : ''
                      }`}
                      aria-label="Podle zařízení"
                      onClick={() => onChangeTheme('system')}
                    >
                      <Monitor size={15} />
                    </button>
                    <button
                      type="button"
                      className={`segmented-btn ${
                        theme === 'light' ? 'active' : ''
                      }`}
                      aria-label="Světlý režim"
                      onClick={() => onChangeTheme('light')}
                    >
                      <Sun size={15} />
                    </button>
                    <button
                      type="button"
                      className={`segmented-btn ${
                        theme === 'dark' ? 'active' : ''
                      }`}
                      aria-label="Tmavý režim"
                      onClick={() => onChangeTheme('dark')}
                    >
                      <Moon size={15} />
                    </button>
                  </div>
                </div>

                <div className="menu-list">
                  <button
                    type="button"
                    className="menu-item"
                    onClick={openRenameModal}
                  >
                    <Pencil size={17} />
                    Upravit jména
                  </button>
                  {game.rounds.length > 0 && (
                    <button
                      type="button"
                      className="menu-item"
                      onClick={() => setModal('history')}
                    >
                      <History size={17} />
                      Historie ({game.rounds.length})
                    </button>
                  )}
                  {game.status === 'playing' && (
                    <button
                      type="button"
                      className="menu-item danger"
                      onClick={() => setModal('confirm_end')}
                    >
                      <Flag size={17} />
                      Ukončit hru
                    </button>
                  )}
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setModal(null);
                      onNewGame();
                    }}
                  >
                    <Plus size={17} />
                    Nová hra
                  </button>
                </div>
              </>
            )}

            {modal === 'rename' && (
              <>
                <div className="modal-header">
                  <h2>Upravit jména</h2>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    aria-label="Zavřít"
                    onClick={() => setModal(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="player-input-list" style={{ marginBottom: 16 }}>
                  {game.players.map((p, idx) => (
                    <div className="player-input-row" key={p.id}>
                      <span
                        className="player-dot"
                        style={{ backgroundColor: p.color }}
                      />
                      <input
                        type="text"
                        className="text-input"
                        value={draftNames[p.id] ?? ''}
                        placeholder={`Hráč ${idx + 1}`}
                        onChange={(e) =>
                          setDraftNames((prev) => ({
                            ...prev,
                            [p.id]: e.target.value,
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    aria-label="Zrušit"
                    onClick={() => setModal(null)}
                  >
                    <X size={18} />
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleSaveNames}
                  >
                    <Check size={18} />
                    Uložit
                  </button>
                </div>
              </>
            )}

            {modal === 'history' && (
              <>
                <div className="modal-header">
                  <h2>Historie</h2>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    aria-label="Zavřít"
                    onClick={() => setModal(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
                <div
                  className="history-scroll"
                  style={{ maxHeight: '45dvh', marginBottom: 14 }}
                >
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        {game.players.map((p) => (
                          <th key={p.id}>{p.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...game.rounds].reverse().map((round) => (
                        <tr key={round.roundNumber}>
                          <td>{round.roundNumber}</td>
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
                {game.rounds.length > 0 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ width: '100%' }}
                    onClick={() => {
                      onUndoLastRound();
                      setModal(null);
                    }}
                  >
                    <Undo2 size={16} />
                    Zpět #{game.rounds.length}
                  </button>
                )}
              </>
            )}

            {modal === 'confirm_end' && (
              <>
                <div className="modal-header">
                  <h2>Ukončit hru?</h2>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    aria-label="Zavřít"
                    onClick={() => setModal(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
                <p className="modal-text">
                  Hra se ukončí a zobrazí se vyhodnocení podle aktuálního skóre.
                </p>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    aria-label="Zrušit"
                    onClick={() => setModal(null)}
                  >
                    <X size={18} />
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={handleConfirmEnd}
                  >
                    <Flag size={16} />
                    Ukončit
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

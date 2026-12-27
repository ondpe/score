import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Play,
  Plus,
  Trophy,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  DEFAULT_CONFIG,
  PLAYER_COLORS,
  type CountingDirection,
  type GameConfig,
  type ScorePreference,
  type TargetOutcome,
} from '../game/types';

interface SetupScreenProps {
  initialPlayerNames: string[];
  onStartGame: (playerNames: string[], config: GameConfig) => void;
}

export function SetupScreen({
  initialPlayerNames,
  onStartGame,
}: SetupScreenProps) {
  const [playerNames, setPlayerNames] = useState<string[]>(
    initialPlayerNames.length >= 2 ? initialPlayerNames : ['Hráč 1', 'Hráč 2']
  );
  const [direction, setDirection] = useState<CountingDirection>(
    DEFAULT_CONFIG.direction
  );
  const [scorePreference, setScorePreference] = useState<ScorePreference>(
    DEFAULT_CONFIG.scorePreference
  );
  const [startScore, setStartScore] = useState<string>(
    String(DEFAULT_CONFIG.startScore)
  );
  const [targetScore, setTargetScore] = useState<string>(
    String(DEFAULT_CONFIG.targetScore)
  );
  const [targetOutcome, setTargetOutcome] = useState<TargetOutcome>(
    DEFAULT_CONFIG.targetOutcome
  );

  const playerCount = playerNames.length;

  const updatePlayerCount = (nextCount: number) => {
    const clamped = Math.max(2, Math.min(12, nextCount));
    setPlayerNames((prev) => {
      if (clamped > prev.length) {
        const added = Array.from(
          { length: clamped - prev.length },
          (_, i) => `Hráč ${prev.length + i + 1}`
        );
        return [...prev, ...added];
      }
      return prev.slice(0, clamped);
    });
  };

  const handleDirectionChange = (nextDir: CountingDirection) => {
    if (nextDir === direction) return;
    setDirection(nextDir);
    // Swap start/target automatically if they follow the opposite direction
    const s = Number(startScore);
    const t = Number(targetScore);
    if (Number.isFinite(s) && Number.isFinite(t)) {
      if ((nextDir === 'desc' && s < t) || (nextDir === 'asc' && s > t)) {
        setStartScore(String(t));
        setTargetScore(String(s));
      }
    }
  };

  const handleStart = () => {
    const parsedStart = Number(startScore);
    const parsedTarget = Number(targetScore);
    const safeStart = Number.isFinite(parsedStart) ? parsedStart : 0;
    const safeTarget = Number.isFinite(parsedTarget) ? parsedTarget : 100;

    onStartGame(playerNames, {
      direction,
      scorePreference,
      startScore: safeStart,
      targetScore: safeTarget,
      targetOutcome,
    });
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="brand-title">
          <div className="brand-badge">
            <Trophy size={18} />
          </div>
          <div>
            <h1>Nová hra</h1>
            <div className="brand-subtitle">score.ondpe.cz</div>
          </div>
        </div>
      </header>

      {/* Players */}
      <section className="card">
        <div className="stepper-row">
          <span className="section-label" style={{ marginBottom: 0 }}>
            Hráči
          </span>
          <div className="stepper-controls">
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              aria-label="Odebrat hráče"
              disabled={playerCount <= 2}
              onClick={() => updatePlayerCount(playerCount - 1)}
            >
              <Minus size={18} />
            </button>
            <span className="stepper-value">{playerCount}</span>
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              aria-label="Přidat hráče"
              disabled={playerCount >= 12}
              onClick={() => updatePlayerCount(playerCount + 1)}
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        <div className="player-input-list">
          {playerNames.map((name, idx) => (
            <div className="player-input-row" key={idx}>
              <span
                className="player-dot"
                style={{
                  backgroundColor: PLAYER_COLORS[idx % PLAYER_COLORS.length],
                }}
              />
              <input
                type="text"
                className="text-input"
                value={name}
                placeholder={`Hráč ${idx + 1}`}
                onChange={(e) => {
                  const val = e.target.value;
                  setPlayerNames((prev) =>
                    prev.map((item, i) => (i === idx ? val : item))
                  );
                }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Counting Direction & Range */}
      <section className="card">
        <div className="section-label">Počítání &amp; rozsah</div>
        <div className="segmented" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`segmented-btn ${direction === 'asc' ? 'active' : ''}`}
            onClick={() => handleDirectionChange('asc')}
          >
            <ArrowUpRight size={16} />
            Vzestupně
          </button>
          <button
            type="button"
            className={`segmented-btn ${direction === 'desc' ? 'active' : ''}`}
            onClick={() => handleDirectionChange('desc')}
          >
            <ArrowDownRight size={16} />
            Sestupně
          </button>
        </div>

        <div className="range-grid">
          <div className="field-box">
            <label htmlFor="start-score">Od</label>
            <input
              id="start-score"
              type="number"
              inputMode="numeric"
              value={startScore}
              onChange={(e) => setStartScore(e.target.value)}
            />
          </div>
          <div className="field-box">
            <label htmlFor="target-score">Do (cíl)</label>
            <input
              id="target-score"
              type="number"
              inputMode="numeric"
              value={targetScore}
              onChange={(e) => setTargetScore(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Score Preference & End Condition */}
      <section className="card">
        <div className="section-label">Hodnocení skóre</div>
        <div className="segmented" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`segmented-btn ${
              scorePreference === 'higher_better' ? 'active' : ''
            }`}
            onClick={() => setScorePreference('higher_better')}
          >
            <TrendingUp size={16} />
            Víc = lépe
          </button>
          <button
            type="button"
            className={`segmented-btn ${
              scorePreference === 'lower_better' ? 'active' : ''
            }`}
            onClick={() => setScorePreference('lower_better')}
          >
            <TrendingDown size={16} />
            Víc = hůře
          </button>
        </div>

        <div className="section-label">Konec hry (první přes cíl)</div>
        <div className="segmented">
          <button
            type="button"
            className={`segmented-btn ${
              targetOutcome === 'first_over_wins' ? 'active' : ''
            }`}
            onClick={() => setTargetOutcome('first_over_wins')}
          >
            První přes vyhrál
          </button>
          <button
            type="button"
            className={`segmented-btn ${
              targetOutcome === 'first_over_loses' ? 'active' : ''
            }`}
            onClick={() => setTargetOutcome('first_over_loses')}
          >
            První přes prohrál
          </button>
        </div>
        <div className="helper-note">
          Pokud přesáhne cílovou hranici ({targetScore || '100'}) ve stejném
          kole více hráčů, hra končí remízou.
        </div>
      </section>

      <div className="bottom-bar">
        <div className="bottom-bar-inner">
          <button type="button" className="btn-primary" onClick={handleStart}>
            <Play size={18} fill="currentColor" />
            Spustit hru
          </button>
        </div>
      </div>
    </div>
  );
}

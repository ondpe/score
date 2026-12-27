import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Minus,
  Monitor,
  Moon,
  Play,
  Plus,
  Sun,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import type { ThemeMode } from '../game/theme';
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
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onStartGame: (playerNames: string[], config: GameConfig) => void;
}

export function SetupScreen({
  initialPlayerNames,
  theme,
  onChangeTheme,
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

  const cycleTheme = () => {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    onChangeTheme(next);
  };

  const ThemeIcon =
    theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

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
    onStartGame(playerNames, {
      direction,
      scorePreference,
      startScore: Number.isFinite(parsedStart) ? parsedStart : 0,
      targetScore: Number.isFinite(parsedTarget) ? parsedTarget : 100,
      targetOutcome,
    });
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="header-title-group">
          <h1>Score</h1>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Přepnout vzhled"
          title={
            theme === 'system'
              ? 'Podle zařízení'
              : theme === 'dark'
              ? 'Tmavý režim'
              : 'Světlý režim'
          }
          onClick={cycleTheme}
        >
          <ThemeIcon size={18} />
        </button>
      </header>

      {/* Players */}
      <section className="card">
        <div className="stepper-row">
          <span className="rule-label">
            <Users size={16} />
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
              <Minus size={16} />
            </button>
            <span className="stepper-value">{playerCount}</span>
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              aria-label="Přidat hráče"
              disabled={playerCount >= 12}
              onClick={() => updatePlayerCount(playerCount + 1)}
            >
              <Plus size={16} />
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

      {/* Rules */}
      <section className="card">
        <div className="rules-stack">
          <div className="rule-row">
            <span className="rule-label">Směr</span>
            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${direction === 'asc' ? 'active' : ''}`}
                aria-label="Vzestupně"
                onClick={() => handleDirectionChange('asc')}
              >
                <ArrowUp size={16} />
              </button>
              <button
                type="button"
                className={`segmented-btn ${direction === 'desc' ? 'active' : ''}`}
                aria-label="Sestupně"
                onClick={() => handleDirectionChange('desc')}
              >
                <ArrowDown size={16} />
              </button>
            </div>
          </div>

          <div className="range-grid" style={{ marginTop: 0 }}>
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
              <label htmlFor="target-score">Do</label>
              <input
                id="target-score"
                type="number"
                inputMode="numeric"
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
              />
            </div>
          </div>

          <div className="rule-row">
            <span className="rule-label">Lépe</span>
            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${
                  scorePreference === 'higher_better' ? 'active' : ''
                }`}
                aria-label="Víc je lépe"
                onClick={() => setScorePreference('higher_better')}
              >
                <TrendingUp size={16} />
              </button>
              <button
                type="button"
                className={`segmented-btn ${
                  scorePreference === 'lower_better' ? 'active' : ''
                }`}
                aria-label="Míň je lépe"
                onClick={() => setScorePreference('lower_better')}
              >
                <TrendingDown size={16} />
              </button>
            </div>
          </div>

          <div className="rule-row">
            <span className="rule-label">První přes</span>
            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${
                  targetOutcome === 'first_over_wins' ? 'active' : ''
                }`}
                aria-label="První přes vyhrál"
                onClick={() => setTargetOutcome('first_over_wins')}
              >
                <Trophy size={16} />
              </button>
              <button
                type="button"
                className={`segmented-btn ${
                  targetOutcome === 'first_over_loses' ? 'active' : ''
                }`}
                aria-label="První přes prohrál"
                onClick={() => setTargetOutcome('first_over_loses')}
              >
                <XCircle size={16} />
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="bottom-bar">
        <div className="bottom-bar-inner">
          <button type="button" className="btn-primary" onClick={handleStart}>
            <Play size={17} fill="currentColor" />
            Start
          </button>
        </div>
      </div>
    </div>
  );
}

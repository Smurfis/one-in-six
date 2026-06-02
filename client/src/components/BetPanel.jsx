import React from "react";
import { Coins } from "lucide-react";

const modes = [
  {
    id: "classic",
    label: "Classic",
    detail: "1 die, roll a 6"
  },
  {
    id: "double_odds",
    label: "Double odds",
    detail: "2 dice, either 6 wins"
  },
  {
    id: "double_sixes",
    label: "Double sixes",
    detail: "2 dice, both 6 for 10x"
  }
];

export function BetPanel({ value, mode, disabled, onChange, onModeChange, onSubmit }) {
  const presets = [10, 25, 50, 100];

  return (
    <section className="bet-panel">
      <label htmlFor="bet-amount">Bet amount</label>
      <div className="bet-input-row">
        <input
          id="bet-amount"
          min="1"
          max="1000000"
          step="1"
          type="number"
          value={value}
          disabled={disabled}
          onChange={(event) => {
            const nextValue = Number(event.target.value);
            onChange(Number.isFinite(nextValue) ? Math.floor(nextValue) : 0);
          }}
        />
        <button disabled={disabled} onClick={onSubmit} type="button">
          <Coins size={18} />
          Bet
        </button>
      </div>
      <div className="preset-row" aria-label="Bet presets">
        {presets.map((preset) => (
          <button
            className={value === preset ? "selected" : ""}
            disabled={disabled}
            key={preset}
            onClick={() => onChange(preset)}
            type="button"
          >
            {preset}
          </button>
        ))}
      </div>
      <div className="mode-picker" aria-label="Play style">
        {modes.map((option) => (
          <button
            className={mode === option.id ? "selected" : ""}
            disabled={disabled}
            key={option.id}
            onClick={() => onModeChange(option.id)}
            type="button"
          >
            <strong>{option.label}</strong>
            <small>{option.detail}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

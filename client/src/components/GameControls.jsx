import React from "react";
import { Banknote, Dices } from "lucide-react";

export function GameControls({ busy, hasRound, canCashout, onRoll, onCashout }) {
  return (
    <div className="control-row">
      <button className="primary-action" disabled={busy || !hasRound} onClick={onRoll} type="button">
        <Dices size={20} />
        Roll
      </button>
      <button disabled={busy || !canCashout} onClick={onCashout} type="button">
        <Banknote size={20} />
        Cashout
      </button>
    </div>
  );
}

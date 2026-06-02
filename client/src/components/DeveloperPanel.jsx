import React from "react";
import { Coins, X } from "lucide-react";

export function DeveloperPanel({ open, onClose, onAddCredits }) {
  if (!open) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="dev-modal" aria-label="Developer test tools" role="dialog" aria-modal="true">
        <header>
          <div>
            <span className="modal-kicker">Local testing</span>
            <h2>Developer Mode</h2>
          </div>
          <button className="modal-close" onClick={onClose} type="button" aria-label="Close developer panel">
            <X size={18} />
          </button>
        </header>
        <p>
          This session uses virtual credits only. These tools are for local testing and should stay hidden in production.
        </p>
        <div className="dev-credit-grid">
          {[100, 500, 1000, 5000].map((amount) => (
            <button key={amount} onClick={() => onAddCredits(amount)} type="button">
              <Coins size={16} />
              Add {amount.toLocaleString()}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

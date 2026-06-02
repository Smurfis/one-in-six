import React, { useEffect, useMemo, useRef, useState } from "react";
import { CircleDollarSign, RotateCcw, ShieldCheck, Trophy } from "lucide-react";
import { apiRequest } from "./api";
import { Balance } from "./components/Balance.jsx";
import { BetPanel } from "./components/BetPanel.jsx";
import { DeveloperPanel } from "./components/DeveloperPanel.jsx";
import { Dice } from "./components/Dice.jsx";
import { GameControls } from "./components/GameControls.jsx";
import { ProfileModal } from "./components/ProfileModal.jsx";
import { TopAccountBar } from "./components/TopAccountBar.jsx";
import { APP_TOAST_EVENT, ToastSystem, createToastPayload, emitAppToast } from "./components/ToastSystem.jsx";

const storageKey = "one-in-six-token";
const profileStorageKey = "one-in-six-profile";
const modeMultipliers = {
  classic: [5.7, 18, 72, 360],
  double_odds: [3.1, 8.5, 28, 120],
  double_sixes: [10, 60, 300, 1000]
};

function createFriendlyToast(error, fallbackTitle) {
  const rawMessage = String(error?.message || "").trim();
  const message = rawMessage.toLowerCase();
  const fullMessage = error?.stack || rawMessage;

  if (message.includes("insufficient virtual credits")) {
    return {
      kind: "warning",
      title: "Not enough credits",
      message: "Your demo wallet does not have enough credits for that bet.",
      fullMessage
    };
  }

  if (message.includes("bet amount")) {
    return {
      kind: "warning",
      title: "Check bet amount",
      message: "Enter a whole number between 1 and 1,000,000 credits.",
      fullMessage
    };
  }

  if (message.includes("finish the active round")) {
    return {
      kind: "warning",
      title: "Round already active",
      message: "Roll or cash out the current round before placing another bet.",
      fullMessage
    };
  }

  if (message.includes("cashout is available only")) {
    return {
      kind: "warning",
      title: "Cashout locked",
      message: "You need to hit the target at least once before cashing out.",
      fullMessage
    };
  }

  if (message.includes("active round not found") || message.includes("roundid is required")) {
    return {
      kind: "warning",
      title: "No active round",
      message: "Place a bet first, then roll.",
      fullMessage
    };
  }

  if (message.includes("missing session token") || message.includes("invalid session token")) {
    return {
      kind: "warning",
      title: "Demo session expired",
      message: "Start a new demo wallet to keep playing.",
      fullMessage
    };
  }

  if (message.includes("failed to fetch") || message.includes("networkerror")) {
    return {
      kind: "error",
      title: "Server unavailable",
      message: "The local test server is not responding.",
      fullMessage
    };
  }

  return {
    kind: "error",
    title: fallbackTitle,
    message: rawMessage || "Something went wrong.",
    fullMessage
  };
}

export function App() {
  const [token, setToken] = useState(() => localStorage.getItem(storageKey));
  const [activeProfile, setActiveProfile] = useState(() => localStorage.getItem(profileStorageKey) || "smurfis");
  const [user, setUser] = useState(null);
  const [round, setRound] = useState(null);
  const [rtp, setRtp] = useState(null);
  const [betAmount, setBetAmount] = useState(25);
  const [gameMode, setGameMode] = useState("classic");
  const [lastRolls, setLastRolls] = useState([]);
  const [isRolling, setIsRolling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [devPanelOpen, setDevPanelOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toasts, setToasts] = useState(() => [
    createToastPayload({
      kind: "info",
      title: "Demo wallet ready",
      message: "Place a virtual-credit bet to start."
    })
  ]);
  const toastTimers = useRef(new Map());

  const potentialPayout = useMemo(() => {
    if (!round || round.streak < 1) {
      return 0;
    }

    const multipliers = modeMultipliers[round.game_mode] || modeMultipliers.classic;
    const multiplier = multipliers[Math.min(round.streak - 1, multipliers.length - 1)];
    return Math.floor(Number(round.bet_amount) * multiplier);
  }, [round]);

  const displayedBalance = Number(user?.balance || 0);

  function dismissToast(id) {
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }

  function pushToast(input) {
    const payload = createToastPayload(input);
    setToasts((current) => [payload, ...current.filter((toast) => toast.id !== payload.id)].slice(0, 5));

    const timer = window.setTimeout(() => dismissToast(payload.id), payload.duration);
    toastTimers.current.set(payload.id, timer);
  }

  function showErrorDetails(toast) {
    emitAppToast({
      kind: "info",
      title: "Error details",
      message: toast.fullMessage || toast.message,
      duration: 8000
    });
  }

  function changeProfile(profileId) {
    setActiveProfile(profileId);
    localStorage.setItem(profileStorageKey, profileId);
    emitAppToast({
      kind: "info",
      title: "Demo account switched",
      message: `Now viewing ${profileId === "chloebear" ? "Chloebear" : "Smurfis"}.`
    });
  }

  async function addFakeCredits(amount) {
    try {
      const payload = await apiRequest("/developer/credits", {
        token,
        method: "POST",
        body: { amount }
      });
      setUser(payload.user);
      emitAppToast({
        kind: "success",
        title: "Developer credits added",
        message: `${amount.toLocaleString()} fake credits added to this test wallet.`
      });
    } catch (error) {
      emitAppToast(createFriendlyToast(error, "Developer tool failed"));
    }
  }

  async function refresh(sessionToken = token) {
    if (!sessionToken) {
      return;
    }

    const [me, rtpStats] = await Promise.all([
      apiRequest("/me", { token: sessionToken }),
      apiRequest("/rtp")
    ]);
    setUser(me.user);
    setRound(me.activeRound);
    setRtp(rtpStats);
  }

  useEffect(() => {
    for (const toast of toasts) {
      if (!toastTimers.current.has(toast.id)) {
        const timer = window.setTimeout(() => dismissToast(toast.id), toast.duration);
        toastTimers.current.set(toast.id, timer);
      }
    }

    function handleToast(event) {
      pushToast(event.detail || {});
    }

    window.addEventListener(APP_TOAST_EVENT, handleToast);

    async function bootstrap() {
      try {
        let sessionToken = token;
        if (!sessionToken) {
          const auth = await apiRequest("/auth/demo", {
            method: "POST",
            body: { username: `demo-${crypto.randomUUID().slice(0, 8)}` }
          });
          sessionToken = auth.sessionToken;
          localStorage.setItem(storageKey, sessionToken);
          setToken(sessionToken);
        }

        await refresh(sessionToken);
      } catch (error) {
        pushToast({ kind: "error", title: "Startup failed", message: error.message, fullMessage: error.stack });
      }
    }

    bootstrap();

    return () => {
      window.removeEventListener(APP_TOAST_EVENT, handleToast);
      for (const timer of toastTimers.current.values()) {
        window.clearTimeout(timer);
      }
      toastTimers.current.clear();
    };
  }, []);

  async function placeBet() {
    if (!Number.isInteger(Number(betAmount)) || Number(betAmount) <= 0) {
      emitAppToast({
        kind: "warning",
        title: "Check bet amount",
        message: "Enter a whole number above zero before placing a bet."
      });
      return;
    }

    if (user && displayedBalance < Number(betAmount)) {
      emitAppToast({
        kind: "warning",
        title: "Not enough credits",
        message: `You have ${displayedBalance.toLocaleString()} credits available.`
      });
      return;
    }

    if (round) {
      emitAppToast({
        kind: "warning",
        title: "Round already active",
        message: "Roll or cash out before placing another bet."
      });
      return;
    }

    setBusy(true);
    setLastRolls([]);
    try {
      const payload = await apiRequest("/bet", {
        token,
        method: "POST",
        body: { amount: betAmount, gameMode }
      });
      setUser(payload.user);
      setRound(payload.round);
      emitAppToast({
        kind: "success",
        title: "Bet placed",
        message: `${payload.round.bet_amount} credits committed. Roll for the target.`
      });
      await refresh();
    } catch (error) {
      emitAppToast(createFriendlyToast(error, "Bet failed"));
    } finally {
      setBusy(false);
    }
  }

  async function rollDice() {
    if (!round) {
      emitAppToast({
        kind: "warning",
        title: "No active round",
        message: "Place a bet before rolling."
      });
      return;
    }

    setBusy(true);
    setIsRolling(true);
    try {
      const payload = await apiRequest("/roll", {
        token,
        method: "POST",
        body: { roundId: round.id }
      });

      setTimeout(() => setIsRolling(false), 500);
      setLastRolls(payload.rolls || [payload.roll]);
      setRound(payload.round.status === "active" ? payload.round : null);

      if (payload.user) {
        setUser(payload.user);
      }

      if (payload.outcome === "loss") {
        emitAppToast({
          kind: "error",
          title: "Round lost",
          message: `Rolled ${(payload.rolls || [payload.roll]).join(" + ")}.`
        });
      } else {
        emitAppToast({
          kind: "success",
          title: "Target hit",
          message: `Streak ${payload.round.streak}. Cashout offer: ${payload.nextPayout}.`
        });
      }

      await refresh();
    } catch (error) {
      setIsRolling(false);
      emitAppToast(createFriendlyToast(error, "Roll failed"));
    } finally {
      setBusy(false);
    }
  }

  async function cashout() {
    if (!round) {
      emitAppToast({
        kind: "warning",
        title: "No active round",
        message: "Place a bet and hit the target before cashing out."
      });
      return;
    }

    if (round.streak < 1) {
      emitAppToast({
        kind: "warning",
        title: "Cashout locked",
        message: "You need to hit the target at least once before cashing out."
      });
      return;
    }

    setBusy(true);
    try {
      const payload = await apiRequest("/cashout", {
        token,
        method: "POST",
        body: { roundId: round.id }
      });
      setUser(payload.user);
      setRound(null);
      emitAppToast({
        kind: "success",
        title: "Cashed out",
        message: `${payload.payout} credits added to your demo wallet.`
      });
      await refresh();
    } catch (error) {
      emitAppToast(createFriendlyToast(error, "Cashout failed"));
    } finally {
      setBusy(false);
    }
  }

  async function resetDemo() {
    localStorage.removeItem(storageKey);
    window.location.reload();
  }

  return (
    <main className="app-shell">
      <section className="topbar">
        <TopAccountBar
          activeProfile={activeProfile}
          balance={displayedBalance}
          developerMode
          onOpenDevPanel={() => setDevPanelOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onProfileChange={changeProfile}
        />
        <div className="brand-title">
          <p className="eyebrow">Play-money simulator</p>
          <h1>One in Six</h1>
        </div>
        <button className="ghost-button" onClick={resetDemo} type="button">
          <RotateCcw size={16} />
          New demo
        </button>
      </section>

      <section className="game-grid">
        <div className="play-surface">
          <Dice
            values={lastRolls}
            rolling={isRolling}
            hot={Boolean(round && round.streak > 0 && lastRolls.includes(6))}
          />
          <GameControls
            busy={busy}
            hasRound={Boolean(round)}
            canCashout={Boolean(round && round.streak > 0)}
            onRoll={rollDice}
            onCashout={cashout}
          />
        </div>

        <aside className="side-panel">
          <Balance user={user} />
          <BetPanel
            value={betAmount}
            mode={gameMode}
            disabled={busy || Boolean(round)}
            onChange={setBetAmount}
            onModeChange={setGameMode}
            onSubmit={placeBet}
          />
          <div className="stats-strip">
            <div>
              <ShieldCheck size={18} />
              <span>Server RNG</span>
            </div>
            <div>
              <Trophy size={18} />
              <span>Streak {round?.streak || 0}</span>
            </div>
            <div>
              <CircleDollarSign size={18} />
              <span>Offer {potentialPayout}</span>
            </div>
          </div>
          <div className="rtp-panel">
            <span>Tracked RTP</span>
            <strong>{rtp ? `${(rtp.rtp * 100).toFixed(2)}%` : "0.00%"}</strong>
            <small>{rtp ? `${rtp.totalBet} bet / ${rtp.totalPayout} paid` : "Waiting for data"}</small>
          </div>
        </aside>
      </section>

      <ToastSystem
        onDismiss={dismissToast}
        onOpenDetails={showErrorDetails}
        shape="block"
        toasts={toasts}
      />
      <DeveloperPanel
        onAddCredits={addFakeCredits}
        onClose={() => setDevPanelOpen(false)}
        open={devPanelOpen}
      />
      <ProfileModal
        activeProfile={activeProfile}
        balance={displayedBalance}
        onClose={() => setProfileOpen(false)}
        open={profileOpen}
      />
    </main>
  );
}

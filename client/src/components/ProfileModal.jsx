import React from "react";
import { X } from "lucide-react";
import { ProfileAchievementsCard } from "./ProfileAchievementsCard.jsx";
import { ProfileAchievementsPanel } from "./ProfileAchievementsPanel.jsx";

const PROFILE_COPY = {
  smurfis: {
    label: "Smurfis",
    role: "Developer",
    initials: "S",
    accent: "#24846d"
  },
  chloebear: {
    label: "Chloebear",
    role: "Tester",
    initials: "C",
    accent: "#c7377d"
  }
};

const ACHIEVEMENTS = [
  {
    id: "first-bet",
    title: "First Bet",
    icon: "1",
    description: "Place your first virtual-credit bet in test mode.",
    status: "COMPLETE",
    unlocked: true,
    unlockedAt: "Local session"
  },
  {
    id: "six-hit",
    title: "One in Six",
    icon: "6",
    description: "Roll a six in Classic mode.",
    status: "INCOMPLETE",
    locked: true
  },
  {
    id: "hot-streak",
    title: "Hot Streak",
    icon: "F",
    description: "Keep a round alive after hitting the target.",
    status: "INCOMPLETE",
    locked: true
  },
  {
    id: "cashout",
    title: "Bank It",
    icon: "$",
    description: "Cash out a winning round.",
    status: "INCOMPLETE",
    locked: true
  }
];

export function ProfileModal({ activeProfile, balance, open, onClose }) {
  if (!open) {
    return null;
  }

  const profile = PROFILE_COPY[activeProfile] || PROFILE_COPY.smurfis;

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="profile-modal" aria-label="Demo profile" role="dialog" aria-modal="true">
        <header>
          <div className="profile-modal-head">
            <span className="profile-modal-avatar" style={{ "--avatar-accent": profile.accent }}>
              {profile.initials}
            </span>
            <div>
              <span className="modal-kicker">{profile.role} account</span>
              <h2>{profile.label}</h2>
              <p>{Number(balance || 0).toLocaleString()} virtual credits</p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose} type="button" aria-label="Close profile">
            <X size={18} />
          </button>
        </header>
        <ProfileAchievementsCard achievements={ACHIEVEMENTS} />
        <ProfileAchievementsPanel achievements={ACHIEVEMENTS} />
      </section>
    </div>
  );
}

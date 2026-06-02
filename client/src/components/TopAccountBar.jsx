import React from "react";
import { Coins, FlaskConical, UserRound } from "lucide-react";

const demoProfiles = [
  {
    id: "smurfis",
    label: "Smurfis",
    role: "Developer",
    initials: "S",
    accent: "#24846d"
  },
  {
    id: "chloebear",
    label: "Chloebear",
    role: "Tester",
    initials: "C",
    accent: "#c7377d"
  }
];

export function TopAccountBar({
  activeProfile,
  balance,
  developerMode,
  onProfileChange,
  onOpenDevPanel,
  onOpenProfile
}) {
  const profile = demoProfiles.find((item) => item.id === activeProfile) || demoProfiles[0];

  return (
    <section className="account-bar" aria-label="Demo account bar">
      <div className="account-left">
        <button className="account-chip" onClick={onOpenProfile} type="button">
          <span className="account-avatar" style={{ "--avatar-accent": profile.accent }}>
            {profile.initials}
          </span>
          <span className="account-copy">
            <strong>{profile.label}</strong>
            <small>{profile.role} account</small>
          </span>
          <UserRound size={17} />
        </button>
        <div className="profile-switch" aria-label="Switch demo account">
          {demoProfiles.map((item) => (
            <button
              className={item.id === activeProfile ? "selected" : ""}
              key={item.id}
              onClick={() => onProfileChange(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="account-right">
        {developerMode ? (
          <button className="dev-warning-pill" onClick={onOpenDevPanel} type="button">
            <FlaskConical size={16} />
            Developer test mode
          </button>
        ) : null}
        <div className="balance-pill" aria-label="Virtual balance">
          <Coins size={18} />
          <span>{Number(balance || 0).toLocaleString()}</span>
          <small>credits</small>
        </div>
      </div>
    </section>
  );
}

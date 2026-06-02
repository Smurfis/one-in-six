import React from "react";

const FALLBACK_ACHIEVEMENTS = [
  {
    id: "future-achievements",
    label: "Achievements",
    icon: "A",
    locked: true
  }
];

export function ProfileAchievementsCard({ achievements = [] }) {
  const source = Array.isArray(achievements) && achievements.length > 0 ? achievements : FALLBACK_ACHIEVEMENTS;
  const items = source.slice(0, 8).map((entry, index) => {
    const label = String(entry?.title || entry?.label || entry?.name || `Achievement ${index + 1}`).trim();
    const icon = String(entry?.icon || entry?.short || label.charAt(0) || "A")
      .trim()
      .slice(0, 3);
    const iconUrl = String(entry?.iconUrl || "").trim();
    const locked = Boolean(entry?.locked);
    const status = String(entry?.status || (locked ? "INCOMPLETE" : "COMPLETE"))
      .trim()
      .toUpperCase();

    return {
      id: String(entry?.id || entry?.key || `${label}-${index}`),
      label: label || `Achievement ${index + 1}`,
      icon: icon || "A",
      iconUrl,
      locked,
      status
    };
  });

  return (
    <div className="profile-achievements-card">
      <div className="profile-card-badges-title">Achievement Badges</div>
      <div className="muted profile-achievements-subtitle">
        Circular achievement badges. Planned API sync with player titles and rewards.
      </div>
      <div className="profile-achievements-row">
        {items.map((item) => (
          <div className={`profile-achievement-chip ${item.locked ? "locked" : ""}`.trim()} key={item.id}>
            <span className="profile-achievement-circle">
              {item.iconUrl ? <img alt={item.label} src={item.iconUrl} /> : <span>{item.icon}</span>}
              {item.locked ? <span className="profile-achievement-lock" /> : null}
            </span>
            <span className="profile-achievement-label">{item.label}</span>
            <span className={`profile-achievement-status ${item.locked ? "incomplete" : "complete"}`.trim()}>
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

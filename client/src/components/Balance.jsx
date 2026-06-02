import React from "react";

export function Balance({ user }) {
  return (
    <section className="balance-panel">
      <span>Virtual balance</span>
      <strong>{user ? Number(user.balance).toLocaleString() : "..."}</strong>
      <small>{user?.username || "Loading demo wallet"}</small>
    </section>
  );
}

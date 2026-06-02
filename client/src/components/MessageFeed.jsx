import React from "react";

export function MessageFeed({ messages }) {
  return (
    <section className="message-feed" aria-label="Game messages">
      {messages.map((message) => (
        <div className={`message ${message.tone}`} key={message.id}>
          {message.text}
        </div>
      ))}
    </section>
  );
}

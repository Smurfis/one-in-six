import React from "react";

const faces = {
  1: ["one-1"],
  2: ["two-1", "two-2"],
  3: ["three-1", "three-2", "three-3"],
  4: ["four-1", "four-2", "four-3", "four-4"],
  5: ["five-1", "five-2", "five-3", "five-4", "five-5"],
  6: ["six-1", "six-2", "six-3", "six-4", "six-5", "six-6"]
};

export function Dice({ values, rolling, hot }) {
  const diceValues = Array.isArray(values) && values.length > 0 ? values : [1];

  return (
    <div className={`dice-wrap ${hot ? "hot-streak" : ""}`} aria-live="polite">
      <div className="flame-field" aria-hidden="true">
        <span>🔥</span>
        <span>🔥</span>
        <span>🔥</span>
      </div>
      <div className={`dice-row dice-count-${diceValues.length}`}>
        {diceValues.map((value, index) => {
          const shownValue = value || 1;
          const diceClass = `dice-cube show-${shownValue} ${rolling ? "rolling" : ""}`;

          return (
            <div className="dice-stage" key={`${index}-${shownValue}`}>
              <div className={diceClass}>
                {Object.entries(faces).map(([face, dots]) => (
                  <div className="dice-side" data-face={face} key={face}>
                    {dots.map((dotClass) => (
                      <span className={`dot ${dotClass}`} key={dotClass} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p>{values?.length ? `Rolled ${diceValues.join(" + ")}` : "Awaiting roll"}</p>
    </div>
  );
}

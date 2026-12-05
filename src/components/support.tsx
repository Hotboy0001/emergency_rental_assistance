"use client";
import { useState, useRef } from "react";
import { MessageCircle, Minus, X } from "lucide-react";

export function Support() {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [offline, setOffline] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function hide() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return (
    <div
      className="support"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) hide();
      }}
    >
      <button
        className="support-trigger"
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={open ? "support-panel" : undefined}
        onClick={() => setOpen(!open)}
      >
        <MessageCircle size={21} aria-hidden />
        <span className="support-label">Support</span>
      </button>

      {open && (
        <section id="support-panel" className="chat" aria-label="HousingBridge support">
          <header>
            <div>
              <strong>HousingBridge support</strong>
              <small>Sandbox · Agents offline</small>
            </div>
            <button type="button" aria-label="Minimize chat" onClick={hide}>
              <Minus size={18} />
            </button>
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => {
                setHistory([]);
                setOffline(false);
                hide();
              }}
            >
              <X size={18} />
            </button>
          </header>
          <div className="conversation" role="log" aria-live="polite">
            <p>Hi. Try a sample question or request a demo callback.</p>
            {history.map((entry, index) => (
              <p key={index}>{entry}</p>
            ))}
          </div>
          <div className="chat-actions">
            <button
              type="button"
              onClick={() =>
                setHistory((items) => [
                  ...items,
                  "How can I prepare?",
                  "Review the eligibility checklist and keep your rental records handy.",
                ])
              }
            >
              How can I prepare?
            </button>
            <button type="button" onClick={() => setOffline(true)}>
              Speak to an agent
            </button>
            {offline && (
              <button
                type="button"
                onClick={() => {
                  setHistory((items) => [...items, "Sample offline request recorded in this conversation."]);
                  setOffline(false);
                }}
              >
                Send sample offline request
              </button>
            )}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const field = event.currentTarget.elements.namedItem("topic") as HTMLSelectElement;
              if (field.value) {
                setHistory((items) => [...items, field.value, "Thanks. This is a simulated reply."]);
              }
            }}
          >
            <label htmlFor="topic">Choose a sample message</label>
            <div>
              <select id="topic" name="topic" required defaultValue="">
                <option value="">Choose a topic</option>
                <option>Application status</option>
                <option>Assisted verification</option>
              </select>
              <button className="button" type="submit">
                Send
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

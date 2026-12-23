import { useState } from "react";
import { api } from "../../lib/api";
export default function Help() {
  const [text, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const message = e.target.elements.question.value;
        wait(true);
        try {
          set(
            (await api("/chatbot/chat", { method: "POST", body: { message } }))
              .message,
          );
        } catch (err) {
          set(err.message);
        } finally {
          wait(false);
        }
      }}
    >
      <label>
        Ask about ordering or reservations
        <input name="question" required maxLength={500} />
      </label>
      <small>Questions go to Gemini. Please leave out personal details.</small>
      <button className="pill" disabled={busy}>
        Ask
      </button>
      <p role="status">{busy ? "Thinking…" : text}</p>
    </form>
  );
}

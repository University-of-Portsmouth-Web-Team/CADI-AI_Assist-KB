/**
 * CADI Assist — the request the browser sends to the Worker.
 *
 * Shared by app.js and eval/smoke.mjs so the smoke test checks exactly the
 * request real visitors send. The Worker validates every field again; nothing
 * here is trusted.
 */

/** Earlier messages sent with each question: the last four exchanges. */
export const HISTORY_MESSAGES = 8;

/**
 * Longest earlier answer sent back as context. Answers are normally 1,000 to
 * 2,500 characters. The Worker accepts up to 6,000; this stays well inside it.
 */
export const MAX_ANSWER_CHARS_SENT = 4000;

/**
 * @param {string}   question       the message just typed
 * @param {object[]} priorMessages  earlier messages, {role, text, error?}
 * @param {object}   retrieval      result of buildRetrieval()
 */
export function buildRequestBody(question, priorMessages, retrieval) {
  // Keep only complete exchanges: a question followed by its answer. A
  // question whose answer failed would otherwise sit next to the new question
  // as two questions in a row. Error notices are not part of the conversation.
  const answered = [];
  const clean = priorMessages.filter((m) => !m.error);
  for (let i = 0; i < clean.length - 1; i++) {
    if (clean[i].role === 'user' && clean[i + 1].role === 'assistant') {
      answered.push(clean[i], clean[i + 1]);
      i++;
    }
  }
  const history = answered.slice(-HISTORY_MESSAGES);

  const messages = [
    ...history.map((m) => ({
      role: m.role,
      content:
        m.role === 'assistant' && m.text.length > MAX_ANSWER_CHARS_SENT
          ? `${m.text.slice(0, MAX_ANSWER_CHARS_SENT)}…`
          : m.text,
    })),
    { role: 'user', content: question },
  ];

  return {
    messages,
    knowledge: retrieval.knowledge,
    isGap: retrieval.isGap,
    isWeak: retrieval.isWeak,
    recommended: retrieval.recommended || [],
  };
}

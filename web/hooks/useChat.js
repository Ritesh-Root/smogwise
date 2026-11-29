import { useRef, useState } from 'react';
import { askQuestion } from '../api.js';
import { LIMITS } from '../constants.js';

/**
 * A follow-up conversation about one plan. A question that fails is taken back out of the conversation and put
 * back in the box so it can be retried. Asking a suggested question never throws away something the user is typing.
 * @param {import('../types.js').PlanRequest} planRequest the household and place the conversation is about
 */
export function useChat(planRequest) {
  /** @type {[Array<{id: number, role: 'user' | 'model', text: string}>, Function]} */
  const [turns, setTurns] = useState([]);
  const [draft, setDraft] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState('');
  const nextId = useRef(0);

  /** @param {string} text the question, typed or suggested */
  async function ask(text) {
    const question = text.trim();
    if (question.length < LIMITS.questionMin || isAsking) return;
    setError('');
    // A question sent from the box leaves it; a suggestion leaves the user's own draft alone.
    setDraft((current) => (current.trim() === question ? '' : current));
    setIsAsking(true);
    const history = turns.map(({ role, text: turnText }) => ({ role, text: turnText }));
    const asked = { id: nextId.current++, role: 'user', text: question };
    setTurns((previous) => [...previous, asked]);
    try {
      const { answer } = await askQuestion(planRequest, question, history);
      setTurns((previous) => [...previous, { id: nextId.current++, role: 'model', text: answer }]);
    } catch (failure) {
      setTurns((previous) => previous.filter((turn) => turn.id !== asked.id));
      setDraft((current) => (current.trim() ? current : question));
      setError(failure.message);
    } finally {
      setIsAsking(false);
    }
  }

  return { turns, draft, setDraft, isAsking, error, ask };
}

// Pure logic of the genetics quiz: choosing questions, shuffling answers and scoring.
// NO DOM here, so it can be tested in Node (tools/test-quiz.mjs).

/** Fisher-Yates shuffle of a COPY of the array. `rng` returns a number in [0, 1). */
export function shuffle(items, rng = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * One round: `count` random questions, each with its options in random order.
 * An option is { text, correct } so the order of the options never matters for scoring.
 */
export function buildRound(pool, count, rng = Math.random) {
  return shuffle(pool, rng)
    .slice(0, Math.min(count, pool.length))
    .map((q) => ({
      id: q.id,
      topic: q.topic,
      question: q.question,
      explanation: q.explanation,
      options: shuffle(
        q.options.map((text, i) => ({ text, correct: i === q.correct })),
        rng,
      ),
    }));
}

/** answers: [{ topic, correct: boolean }] → totals and totals by topic. */
export function scoreRound(answers) {
  const total = answers.length;
  const correct = answers.filter((a) => a.correct).length;
  const byTopic = {};
  for (const a of answers) {
    const entry = (byTopic[a.topic] ||= { correct: 0, total: 0 });
    entry.total += 1;
    if (a.correct) entry.correct += 1;
  }
  return { total, correct, percent: total ? Math.round((correct / total) * 100) : 0, byTopic };
}

export function gradeKey(percent) {
  if (percent >= 90) return 'excellent';
  if (percent >= 70) return 'good';
  if (percent >= 50) return 'ok';
  return 'review';
}

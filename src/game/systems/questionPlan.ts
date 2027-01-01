export type Answer = { label: string; correct: boolean; message: string };
export type ChoiceQuestion = { type: 'multiple-choice'; id: string; question: string; answers: Answer[] };
export type TrueFalseQuestion = { type: 'true-false'; id: string; statement: string; truth: boolean; explanation: string };
export type SortingQuestion = {
  type: 'sorting'; id: string; question: string; categories: string[];
  items: { id: string; label: string; category: string; explanation: string }[];
};
export type Question = ChoiceQuestion | TrueFalseQuestion | SortingQuestion;
export type Activity =
  | { kind: 'bricks' | 'ropes' | 'bugs' | 'platforms' | 'mushrooms' | 'bridge' | 'stream' | 'vines' | 'claw' | 'skateboard' | 'mural'; question: ChoiceQuestion }
  | { kind: 'basketball'; question: ChoiceQuestion | SortingQuestion }
  | { kind: 'guardian'; questions: ChoiceQuestion[] }
  | { kind: 'shield'; question: TrueFalseQuestion | ChoiceQuestion }
  | { kind: 'sorting'; question: SortingQuestion };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Invalid question data: ${message}`);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function parseQuestionBank(data: unknown): Question[] {
  assert(Array.isArray(data) && data.length > 0, 'expected a non-empty array');
  const ids = new Set<string>();
  return data.map((entry, index): Question => {
    assert(isObject(entry) && isText(entry.id) && /^[a-zA-Z0-9_-]+$/.test(entry.id),
      `question ${index + 1} needs an id containing only letters, numbers, underscores, or hyphens`);
    assert(!ids.has(entry.id), `duplicate id "${entry.id}"`);
    ids.add(entry.id);
    if (entry.type === 'multiple-choice') {
      assert(isText(entry.question) && Array.isArray(entry.answers) &&
        entry.answers.length >= 2 && entry.answers.length <= 3, `${entry.id} needs two or three answers`);
      const answers = entry.answers.map((answer: unknown): Answer => {
        assert(isObject(answer) && isText(answer.label) && typeof answer.correct === 'boolean' &&
          isText(answer.message), `${entry.id} has an invalid answer`);
        return { label: answer.label, correct: answer.correct, message: answer.message };
      });
      assert(answers.filter(answer => answer.correct).length === 1, `${entry.id} must have exactly one correct answer`);
      assert(new Set(answers.map(answer => answer.label)).size === answers.length, `${entry.id} has duplicate answers`);
      return { type: 'multiple-choice', id: entry.id, question: entry.question, answers };
    }
    if (entry.type === 'true-false') {
      assert(isText(entry.statement) && typeof entry.truth === 'boolean' && isText(entry.explanation),
        `${entry.id} needs a statement, truth value, and explanation`);
      return { type: 'true-false', id: entry.id, statement: entry.statement, truth: entry.truth, explanation: entry.explanation };
    }
    if (entry.type === 'sorting') {
      assert(isText(entry.question) && Array.isArray(entry.categories) && entry.categories.length === 2 &&
        entry.categories.every(isText) && new Set(entry.categories).size === 2,
      `${entry.id} needs two distinct categories`);
      const categories: string[] = entry.categories;
      assert(Array.isArray(entry.items) && entry.items.length === 2, `${entry.id} needs two items`);
      const itemIds = new Set<string>();
      const items = entry.items.map((item: unknown) => {
        assert(isObject(item) && isText(item.id) && /^[a-zA-Z0-9_-]+$/.test(item.id) && isText(item.label) && isText(item.category) &&
          isText(item.explanation) && categories.includes(item.category), `${entry.id} has an invalid item`);
        assert(!itemIds.has(item.id), `${entry.id} has duplicate item ids`);
        itemIds.add(item.id);
        return { id: item.id, label: item.label, category: item.category, explanation: item.explanation };
      });
      return { type: 'sorting', id: entry.id, question: entry.question, categories, items };
    }
    throw new Error(`Invalid question data: ${entry.id} has an unknown type`);
  });
}

export function shuffle<T>(values: readonly T[], random: () => number = Math.random): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const index = Math.floor(random() * (i + 1));
    [result[i], result[index]] = [result[index], result[i]];
  }
  return result;
}

export function createQuestionPlan(questions: Question[], random: () => number = Math.random): Activity[] {
  const remaining = shuffle(questions, random);
  const result: Activity[] = [];
  const choiceKinds = ['bricks', 'ropes', 'bugs', 'platforms', 'mushrooms', 'bridge', 'stream', 'vines'] as const;
  const prepare = (question: ChoiceQuestion): ChoiceQuestion =>
    ({ ...question, answers: shuffle(question.answers, random) });
  while (remaining.length) {
    const question = remaining.shift()!;
    if (question.type === 'sorting') {
      result.push({ kind: 'sorting', question: {
        ...question, categories: shuffle(question.categories, random), items: shuffle(question.items, random)
      } });
      continue;
    }
    if (question.type === 'true-false') {
      const kind = Math.floor(random() * (choiceKinds.length + 1));
      if (kind === choiceKinds.length) {
        result.push({ kind: 'shield', question });
      } else {
        result.push({ kind: choiceKinds[kind], question: prepare({
          type: 'multiple-choice', id: question.id, question: `True or false? ${question.statement}`,
          answers: [
            { label: 'True', correct: question.truth, message: question.explanation },
            { label: 'False', correct: !question.truth, message: question.explanation }
          ]
        }) });
      }
      continue;
    }
    const otherChoices = remaining.filter((item): item is ChoiceQuestion =>
      item.type === 'multiple-choice' && item.answers.length === 3);
    const kind = Math.floor(random() * (question.answers.length === 3 && otherChoices.length >= 2 ? choiceKinds.length + 1 : choiceKinds.length));
    if (kind === choiceKinds.length) {
      const group = [question];
      for (let i = 0; i < 2; i++) {
        const index = remaining.findIndex(item => item.type === 'multiple-choice' && item.answers.length === 3);
        const [next] = remaining.splice(index, 1);
        if (next.type !== 'multiple-choice') throw new Error('Guardian requires multiple-choice questions');
        group.push(next);
      }
      result.push({ kind: 'guardian', questions: group.map(prepare) });
    } else {
      result.push({ kind: choiceKinds[kind], question: prepare(question) });
    }
  }
  return result;
}

export function createCityQuestionPlan(questions: Question[], random: () => number = Math.random): Activity[] {
  const remaining = shuffle(questions, random);
  const result: Activity[] = [];
  const cityKinds = ['basketball', 'skateboard', 'mural', 'claw'] as const;
  const prepare = (question: ChoiceQuestion): ChoiceQuestion =>
    ({ ...question, answers: shuffle(question.answers, random) });
  const pickKind = (idx: number): 'basketball' | 'skateboard' | 'mural' | 'claw' =>
    idx < cityKinds.length ? cityKinds[idx] : cityKinds[Math.floor(random() * cityKinds.length)];

  for (const question of remaining) {
    if (question.type === 'multiple-choice') {
      result.push({ kind: pickKind(result.length), question: prepare(question) });
    } else if (question.type === 'true-false') {
      result.push({
        kind: pickKind(result.length),
        question: prepare({
          type: 'multiple-choice',
          id: question.id,
          question: question.statement,
          answers: [
            { label: 'True', correct: question.truth, message: question.explanation },
            { label: 'False', correct: !question.truth, message: question.explanation }
          ]
        })
      });
    } else if (question.type === 'sorting') {
      // Sorting questions in Metro City spawn as multi-ball Basketball Sorting (labeled balls -> category hoops)!
      result.push({
        kind: 'basketball',
        question: {
          ...question,
          categories: shuffle(question.categories, random),
          items: shuffle(question.items, random)
        }
      });
    }
  }
  return result;
}

export function countQuestions(questions: Question[]): number {
  return questions.reduce((total, question) => total + (question.type === 'sorting' ? question.items.length : 1), 0);
}

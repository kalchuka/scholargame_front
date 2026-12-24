import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseQuestionBank, createQuestionPlan, countQuestions } from '../src/game/systems/questionPlan.ts';

const data = JSON.parse(await readFile(new URL('../src/game/worlds/jungle/questions.json', import.meta.url), 'utf8'));

function randomFor(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

test('plans every question once, choosing compatible activities and shuffling choices', () => {
  const bank = parseQuestionBank(data);
  const original = JSON.stringify(bank);
  const kinds = new Set();
  const orders = new Set();
  const positions = new Set();
  const categoryOrders = new Set();
  for (let seed = 1; seed <= 100; seed++) {
    const plan = createQuestionPlan(bank, randomFor(seed));
    const seen = [];
    for (const activity of plan) {
      kinds.add(activity.kind);
      if (activity.kind === 'guardian') {
        assert.equal(activity.questions.length, 3);
        for (const question of activity.questions) {
          assert.equal(question.answers.length, 3);
          seen.push(question.id);
        }
      } else {
        seen.push(activity.question.id);
      }
      if (['bricks', 'ropes', 'bugs', 'platforms', 'mushrooms', 'bridge', 'stream'].includes(activity.kind)) {
        const answer = activity.question.answers.find(item => item.correct);
        assert.ok(answer);
        if (activity.question.id === 'red-planet') {
          positions.add(activity.question.answers.indexOf(answer));
        }
      }
      if (activity.kind === 'sorting') categoryOrders.add(activity.question.categories.join(','));
    }
    orders.add(seen.join(','));
    assert.equal(seen.length, bank.length);
    assert.deepEqual(new Set(seen), new Set(bank.map(question => question.id)));
  }
  assert.deepEqual(kinds, new Set(['bricks', 'ropes', 'bugs', 'platforms', 'mushrooms', 'bridge', 'stream', 'guardian', 'shield', 'sorting']));
  assert.ok(orders.size > 1);
  assert.ok(positions.size > 1);
  assert.equal(categoryOrders.size, 2);
  assert.equal(countQuestions(bank), 12);
  assert.equal(JSON.stringify(bank), original);
});

test('rejects invalid question data before generating a world', () => {
  const bad = structuredClone(data);
  bad[0].answers.forEach(answer => { answer.correct = false; });
  assert.throws(() => parseQuestionBank(bad), /exactly one correct answer/);
  const duplicates = structuredClone(data);
  duplicates[1].id = duplicates[0].id;
  assert.throws(() => parseQuestionBank(duplicates), /duplicate id/);
  const badSorting = structuredClone(data);
  badSorting.at(-1).items[0].category = 'Unknown';
  assert.throws(() => parseQuestionBank(badSorting), /invalid item/);
});

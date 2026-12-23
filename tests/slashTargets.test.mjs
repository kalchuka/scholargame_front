import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSlashTarget } from '../src/game/systems/slashTargets.ts';

const rope = (x, angle = 0, active = true) => ({
  kind: 'rope', x, top: 0, bottom: 323, active, rotation: () => angle, onHit() {}
});
const tree = x => ({ kind: 'static', x, top: -200, bottom: 470, active: true, onHit() {} });
const standing = { x: 100, top: 404, bottom: 470, flipX: false };
const jumping = { ...standing, top: 300, bottom: 366 };

test('answer ropes can only be cut at the blade height while facing them', () => {
  const ahead = rope(170);
  assert.equal(findSlashTarget([ahead], standing), undefined);
  const hit = findSlashTarget([ahead], jumping);
  assert.equal(hit.target, ahead);
  assert.equal(hit.cutAt, 306);
  assert.equal(findSlashTarget([rope(20)], jumping), undefined);
  assert.equal(findSlashTarget([rope(20)], { ...jumping, flipX: true }).target.x, 20);
  assert.equal(findSlashTarget([rope(170, 0, false)], jumping), undefined);
});

test('uses the swinging rope position and records the actual cut point', () => {
  const angle = 0.05;
  const target = rope(200, angle);
  const hit = findSlashTarget([target], jumping);
  assert.equal(hit.target, target);
  assert.ok(Math.abs(hit.cutAt - 306 / Math.cos(angle)) < 0.001);
  assert.equal(findSlashTarget([rope(200, -angle)], jumping), undefined);
});

test('guardian trees remain slashable from the ground and closest target wins', () => {
  const near = tree(130);
  assert.equal(findSlashTarget([tree(170), near], standing).target, near);
  assert.equal(findSlashTarget([near], { ...standing, top: 500, bottom: 550 }), undefined);
});

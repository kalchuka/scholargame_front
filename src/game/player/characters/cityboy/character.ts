import run from './sprites/character-run.png';
import idle from './sprites/character-idle.png';
import attack from './sprites/character-attack.png';
import shield from './sprites/character-shield.png';
import dribble from './sprites/character-dribble.png';
import dribbleRun from './sprites/character-dribble-run.png';

export const cityboy = {
  run,
  idle,
  attack,
  carry: run,
  carryIdle: idle,
  carryAttack: attack,
  carryShield: shield,
  shield,
  dribble,
  dribbleRun,
  frameWidth: 176,
  frameHeight: 176
};

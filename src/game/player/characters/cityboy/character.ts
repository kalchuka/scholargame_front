import run from './sprites/character-run.png';
import idle from './sprites/character-idle.png';
import attack from './sprites/character-attack.png';
import shield from './sprites/character-shield.png';
import dribble from './sprites/character-dribble.png';
import dribbleRun from './sprites/character-dribble-run.png';
import sprayHold from './sprites/character-spray-hold.png';
import sprayBack from './sprites/character-spray-back.png';
import foodTake from './sprites/character-food-take.png';
import push from './sprites/character-push.png';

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
  sprayHold,
  sprayBack,
  foodTake,
  push,
  frameWidth: 176,
  frameHeight: 176
};

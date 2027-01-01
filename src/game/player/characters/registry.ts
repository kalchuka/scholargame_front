import { knight } from './knight/character';
import { cityboy } from './cityboy/character';
import type { UiStrings } from '../../i18n';

export type CharacterSprites = typeof knight & {
  dribble?: string;
  dribbleRun?: string;
  sprayHold?: string;
  sprayBack?: string;
  foodTake?: string;
  push?: string;
};

export type CharacterDef = {
  id: string;
  nameKey: keyof UiStrings;
  descKey: keyof UiStrings;
  sprites: CharacterSprites;
};

export const CHARACTERS: readonly CharacterDef[] = [
  {
    id: 'knight',
    nameKey: 'charKnightName',
    descKey: 'charKnightDesc',
    sprites: knight
  },
  {
    id: 'cityboy',
    nameKey: 'charCityBoyName',
    descKey: 'charCityBoyDesc',
    sprites: cityboy
  }
];

export function getCharacter(id?: string): CharacterDef {
  return CHARACTERS.find(c => c.id === id) ?? CHARACTERS[0];
}

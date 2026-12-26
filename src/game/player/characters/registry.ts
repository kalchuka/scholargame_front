import { knight } from './knight/character';
import type { UiStrings } from '../../i18n';

export type CharacterSprites = typeof knight;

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
  }
];

export function getCharacter(id?: string): CharacterDef {
  return CHARACTERS.find(c => c.id === id) ?? CHARACTERS[0];
}

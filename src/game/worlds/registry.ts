import { jungleAssets, questions } from './jungle/world';
import type { UiStrings } from '../i18n';

export type WorldDef = {
  id: string;
  nameKey: keyof UiStrings;
  descKey: keyof UiStrings;
  previewImage: string;
  accentColor: string;
  // Each world has its own cast of playable characters (hardcoded for now).
  characterIds: readonly string[];
  assets: typeof jungleAssets;
  questions: typeof questions;
};

export const WORLDS: readonly WorldDef[] = [
  {
    id: 'jungle',
    nameKey: 'worldJungleName',
    descKey: 'worldJungleDesc',
    previewImage: jungleAssets.forest,
    accentColor: '#2e6f3e',
    characterIds: ['knight'],
    assets: jungleAssets,
    questions
  }
];

export function getWorld(id?: string): WorldDef {
  return WORLDS.find(w => w.id === id) ?? WORLDS[0];
}

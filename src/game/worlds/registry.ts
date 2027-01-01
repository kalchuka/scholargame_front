import { jungleAssets, questions } from './jungle/world';
import { cityAssets } from './city/world';
import type { UiStrings } from '../i18n';

export type WorldDef = {
  id: string;
  nameKey: keyof UiStrings;
  descKey: keyof UiStrings;
  previewImage: string;
  accentColor: string;
  // Each world has its own cast of playable characters (hardcoded for now).
  characterIds: readonly string[];
  assets: typeof jungleAssets & {
    basketballBall?: string;
    basketballHoop?: string;
    cityCrate?: string;
    cityUtilityBox?: string;
    cityDumpster?: string;
    cityCone?: string;
  };
  questions: typeof questions;
};

export const WORLDS: readonly WorldDef[] = [
  {
    id: 'jungle',
    nameKey: 'worldJungleName',
    descKey: 'worldJungleDesc',
    previewImage: jungleAssets.forestPreview,
    accentColor: '#2e6f3e',
    characterIds: ['knight'],
    assets: jungleAssets,
    questions
  },
  {
    id: 'city',
    nameKey: 'worldCityName',
    descKey: 'worldCityDesc',
    previewImage: cityAssets.forest,
    accentColor: '#355c8a',
    characterIds: ['cityboy'],
    assets: cityAssets,
    questions
  }
];

export function getWorld(id?: string): WorldDef {
  return WORLDS.find(w => w.id === id) ?? WORLDS[0];
}

import type { LanguageCode, UiStrings } from '../i18n';
import type { Question } from '../systems/questionPlan';
import { parseQuestionBank } from '../systems/questionPlan';

export type SubjectId = 'science' | 'geography' | 'computing';
export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export type SubjectDef = {
  id: SubjectId;
  nameKey: keyof UiStrings;
  descKey: keyof UiStrings;
  icon: string;
};

export type LevelDef = {
  level: DifficultyLevel;
  ages: string;
  labelKey: keyof UiStrings;
};

export const SUBJECTS: readonly SubjectDef[] = [
  { id: 'science', nameKey: 'subjectScience', descKey: 'subjectScienceDesc', icon: '⚗' },
  { id: 'geography', nameKey: 'subjectGeography', descKey: 'subjectGeographyDesc', icon: '🧭' },
  { id: 'computing', nameKey: 'subjectComputing', descKey: 'subjectComputingDesc', icon: '⌘' }
];

export const LEVELS: readonly LevelDef[] = [
  { level: 1, ages: '5–7', labelKey: 'level1Label' },
  { level: 2, ages: '8–10', labelKey: 'level2Label' },
  { level: 3, ages: '11–13', labelKey: 'level3Label' },
  { level: 4, ages: '14–16', labelKey: 'level4Label' },
  { level: 5, ages: '17+', labelKey: 'level5Label' }
];

export const QUESTION_COUNTS = [5, 10, 15, 20, 30] as const;
export type QuestionCount = (typeof QUESTION_COUNTS)[number];

type SubjectBankFile = Record<string, unknown[]>;

// Lazy-loaded JSON modules: only the chosen language + subject is fetched when starting a run.
const bankModules = import.meta.glob<{ default: SubjectBankFile }>('./*/*.json');

export async function loadLevelQuestions(
  subjectId: SubjectId,
  level: DifficultyLevel,
  lang: LanguageCode
): Promise<Question[]> {
  const localizedPath = `./${lang}/${subjectId}.json`;
  const fallbackPath = `./en/${subjectId}.json`;
  const loader = bankModules[localizedPath] ?? bankModules[fallbackPath];
  if (!loader) {
    throw new Error(`No question bank found for subject "${subjectId}"`);
  }
  const mod = await loader();
  const data = (mod.default ?? mod) as SubjectBankFile;
  const rawLevel = data[String(level)];
  if (!Array.isArray(rawLevel) || rawLevel.length === 0) {
    throw new Error(`No questions found for ${subjectId} level ${level}`);
  }
  return parseQuestionBank(rawLevel);
}

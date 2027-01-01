export type LanguageCode = 'en' | 'zh' | 'es' | 'pt' | 'ru' | 'fr' | 'de' | 'ja' | 'ko' | 'ar';

export type LanguageMeta = {
  code: LanguageCode;
  nativeName: string;
  dir: 'ltr' | 'rtl';
};

export type UiStrings = {
  // App & Start Page
  appKicker: string;
  appTitle: string;
  appSubtitle: string;
  languageLabel: string;
  chooseCharacter: string;
  chooseWorldBtn: string;
  selectWorldTitle: string;
  selectWorldSubtitle: string;
  backToStart: string;
  playWorld: string;
  mainMenu: string;
  rotateTitle: string;
  rotateSub: string;

  // Characters & Worlds
  charKnightName: string;
  charKnightDesc: string;
  charCityBoyName: string;
  charCityBoyDesc: string;
  worldJungleName: string;
  worldJungleDesc: string;
  worldCityName: string;
  worldCityDesc: string;

  // Study Setup (Subject, Level + Age, Question Count)
  studySetupTitle: string;
  studySetupSubtitle: string;
  chooseSubject: string;
  subjectScience: string;
  subjectScienceDesc: string;
  subjectGeography: string;
  subjectGeographyDesc: string;
  subjectComputing: string;
  subjectComputingDesc: string;
  chooseLevel: string;
  levelBadge: string;
  agesLabel: string;
  level1Label: string;
  level2Label: string;
  level3Label: string;
  level4Label: string;
  level5Label: string;
  chooseCount: string;
  questionsUnit: string;
  loadingQuestions: string;

  // HUD & Controls
  hudPoints: string;
  hudCoins: string;
  hudStreak: string;
  soundOn: string;
  soundOff: string;
  btnPick: string;
  btnDrop: string;
  btnAttack: string;
  btnDefend: string;
  controlsDesktop: string;
  pressPickHint: string;
  pressFHint: string;

  // Activity Instructions & System Feedback (questions stay in questions.json)
  hintBricks: string;
  hintRopes: string;
  hintBugs: string;
  hintPlatforms: string;
  hintMushrooms: string;
  hintBridge: string;
  hintStream: string;
  hintSorting: string;
  hintShieldChoice: string;
  hintShieldTF: string;
  hintGuardian: string;
  hintVines: string;
  hintVinesMissed: string;
  hintVinesEmpty: string;
  hintClaw: string;
  hintBasketball: string;
  hintSkateboard: string;
  hintMural: string;
  hintFoodTruck: string;
  hintAwning: string;
  vinesTitle: string;
  carryingItem: string;
  droppedItem: string;
  wrongChest: string;
  correctPrefix: string;
  crossBridgeSuffix: string;
  wrongBridgeSack: string;
  wrongVine: string;

  // Final Board
  notFinishedTitle: string;
  notFinishedSub: string;
  questionsAnswered: string;
  questionsLeft: string;
  journeyCompleteTitle: string;
  journeyCompleteSub: string;
  statCorrect: string;
  statAccuracy: string;
  statMistakes: string;
  statBestStreak: string;
  statTime: string;
  startNewGame: string;
};

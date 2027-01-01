import './menu.css';
import plaqueArt from '../game/worlds/jungle/assets/hud-score-panel.png';
import boardArt from '../game/worlds/jungle/assets/hud-square-board.png';
import { LANGUAGES, getLanguage, getLanguageMeta, setLanguage, onLanguageChange, t } from '../game/i18n';
import type { LanguageCode } from '../game/i18n';
import { getCharacter } from '../game/player/characters/registry';
import { WORLDS, getWorld } from '../game/worlds/registry';
import { SUBJECTS, LEVELS, QUESTION_COUNTS } from '../game/content/registry';
import type { DifficultyLevel, QuestionCount, SubjectId } from '../game/content/registry';
import { getLevelProgress } from '../game/systems/progress';

export type LaunchPayload = {
  worldId: string;
  characterId: string;
  subjectId: SubjectId;
  level: DifficultyLevel;
  questionCount: QuestionCount;
};

export type AppPagesController = {
  showStart: () => void;
  showGame: () => void;
};

type Screen = 'title' | 'worlds' | 'characters' | 'setup';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export function mountAppPages(onLaunchWorld: (payload: LaunchPayload) => Promise<void> | void): AppPagesController {
  const menu = document.getElementById('menu')!;
  const gameRoot = document.getElementById('g')!;
  const rotateTitle = document.getElementById('rotate-title');
  const rotateSub = document.getElementById('rotate-sub');

  menu.style.setProperty('--plaque', `url("${plaqueArt}")`);
  menu.style.setProperty('--board', `url("${boardArt}")`);

  let screen: Screen = 'title';
  let worldId = WORLDS[0].id;
  let characterId = WORLDS[0].characterIds[0];
  let subjectId: SubjectId = 'science';
  let level: DifficultyLevel = 1;
  let questionCount: QuestionCount = 10;
  let loading = false;

  const isRtl = () => getLanguageMeta().dir === 'rtl';

  const languagePicker = () => `
    <label class="lang">
      <span>${esc(t('languageLabel'))}:</span>
      <select data-lang>
        ${LANGUAGES.map(l => `<option value="${l.code}" ${l.code === getLanguage() ? 'selected' : ''}>${esc(l.nativeName)}</option>`).join('')}
      </select>
    </label>`;

  const backLink = (target: Screen) =>
    `<button type="button" class="link-btn" data-go="${target}">${isRtl() ? '→' : '←'} ${esc(t('backToStart'))}</button>`;

  const renderTitle = () => `
    <div class="screen title-screen">
      <div class="topline"><span class="spacer"></span>${languagePicker()}</div>
      <div class="title-block">
        <div class="title-kicker">${esc(t('appKicker'))}</div>
        <h1 class="game-title">${esc(t('appTitle'))}</h1>
        <div class="title-rule" aria-hidden="true"></div>
        <p class="title-sub">${esc(t('appSubtitle'))}</p>
        <button type="button" class="plaque-btn" data-go="setup">${esc(t('playWorld'))}</button>
      </div>
      <div class="foot-note">v0.1</div>
    </div>`;

  const renderWorlds = () => `
    <div class="screen worlds-screen">
      <div class="worlds-overlay-top">
        <div class="topline">${backLink('setup')}${languagePicker()}</div>
        <div class="heading worlds-heading">
          <h1>${esc(t('selectWorldTitle'))}</h1>
          <p>${esc(t('selectWorldSubtitle'))}</p>
        </div>
      </div>
      <div class="world-strip">
        ${WORLDS.map((w, idx) => `
          <button type="button" class="world-blade" data-world="${w.id}" style="--i:${idx}">
            <div class="world-blade-inner">
              <div class="world-blade-bg" style="background-image:url('${w.previewImage}')"></div>
              <div class="world-blade-vignette"></div>
              <div class="world-blade-copy">
                <span class="world-blade-num">0${idx + 1}</span>
                <strong>${esc(t(w.nameKey))}</strong>
                <span>${esc(t(w.descKey))}</span>
                <em class="world-blade-cta">${esc(t('playWorld'))} ${isRtl() ? '←' : '→'}</em>
              </div>
            </div>
          </button>`).join('')}
      </div>
    </div>`;

  const renderCharacters = () => {
    const world = getWorld(worldId);
    const cast = world.characterIds.map(id => getCharacter(id));
    return `
    <div class="screen">
      <div class="topline">${backLink('worlds')}${languagePicker()}</div>
      <div class="heading">
        <h1>${esc(t('chooseCharacter'))}</h1>
        <p>${esc(t(world.nameKey))}</p>
      </div>
      <div class="shelf">
        ${cast.map(c => `
          <button type="button" class="pinned" data-character="${c.id}" ${loading ? 'disabled' : ''}>
            <div class="frame">
              <div class="picture with-hero" style="background-image:url('${world.previewImage}')">
                <div class="hero-sprite" style="background-image:url('${c.sprites.idle}')"></div>
              </div>
            </div>
            <div class="caption">
              <strong>${esc(t(c.nameKey))}</strong>
              <span>${esc(t(c.descKey))}</span>
              <em class="chosen-mark">${esc(loading ? t('loadingQuestions') : t('playWorld'))}</em>
            </div>
          </button>`).join('')}
      </div>
    </div>`;
  };

  const renderSetup = () => `
    <div class="screen">
      <div class="topline">${backLink('title')}${languagePicker()}</div>
      <div class="heading">
        <h1>${esc(t('studySetupTitle'))}</h1>
        <p>${esc(t('studySetupSubtitle'))}</p>
      </div>
      <div class="setup-body">
        <div class="setup-group">
          <div class="setup-label">${esc(t('chooseSubject'))}</div>
          <div class="subject-row">
            ${SUBJECTS.map(s => `
              <button type="button" class="paper-choice ${s.id === subjectId ? 'active' : ''}" data-subject="${s.id}">
                <span class="subject-icon" aria-hidden="true">${s.icon}</span>
                <strong>${esc(t(s.nameKey))}</strong>
                <small>${esc(t(s.descKey))}</small>
              </button>`).join('')}
          </div>
        </div>

        <div class="setup-group">
          <div class="setup-label">${esc(t('chooseLevel'))}</div>
          <div class="level-row">
            ${LEVELS.map(lv => {
              const prog = getLevelProgress(subjectId, lv.level);
              const stamp = prog.bestAccuracy !== null
                ? `<span class="level-stamp">★ ${prog.bestAccuracy}%</span>`
                : '';
              return `
                <button type="button" class="paper-choice ${lv.level === level ? 'active' : ''}" data-level="${lv.level}">
                  <strong>${esc(t('levelBadge', { n: lv.level }))}</strong>
                  <small>${esc(t('agesLabel', { ages: lv.ages }))}</small>
                  ${stamp}
                </button>`;
            }).join('')}
          </div>
        </div>

        <div class="setup-group">
          <div class="setup-label">${esc(t('chooseCount'))}</div>
          <div class="count-row">
            ${QUESTION_COUNTS.map(n => `
              <button type="button" class="count-pill ${n === questionCount ? 'active' : ''}" data-count="${n}">
                ${esc(t('questionsUnit', { n }))}
              </button>`).join('')}
          </div>
        </div>

        <div class="actions">
          <button type="button" class="plaque-btn" data-go="worlds">
            ${esc(t('chooseWorldBtn'))}
          </button>
        </div>
      </div>
    </div>`;

  const render = () => {
    menu.innerHTML =
      screen === 'title' ? renderTitle()
      : screen === 'worlds' ? renderWorlds()
      : screen === 'characters' ? renderCharacters()
      : renderSetup();

    menu.querySelector<HTMLSelectElement>('[data-lang]')?.addEventListener('change', e => {
      setLanguage((e.target as HTMLSelectElement).value as LanguageCode);
    });
    menu.querySelectorAll<HTMLElement>('[data-go]').forEach(el =>
      el.addEventListener('click', () => { screen = el.dataset.go as Screen; render(); }));
    menu.querySelectorAll<HTMLElement>('[data-world]').forEach(el =>
      el.addEventListener('click', () => { worldId = el.dataset.world!; screen = 'characters'; render(); }));
    menu.querySelectorAll<HTMLElement>('[data-character]').forEach(el =>
      el.addEventListener('click', async () => {
        if (loading) return;
        characterId = el.dataset.character!;
        loading = true;
        render();
        try {
          await onLaunchWorld({ worldId, characterId, subjectId, level, questionCount });
        } finally {
          loading = false;
        }
      }));
    menu.querySelectorAll<HTMLElement>('[data-subject]').forEach(el =>
      el.addEventListener('click', () => { subjectId = el.dataset.subject as SubjectId; render(); }));
    menu.querySelectorAll<HTMLElement>('[data-level]').forEach(el =>
      el.addEventListener('click', () => { level = Number(el.dataset.level) as DifficultyLevel; render(); }));
    menu.querySelectorAll<HTMLElement>('[data-count]').forEach(el =>
      el.addEventListener('click', () => { questionCount = Number(el.dataset.count) as QuestionCount; render(); }));
  };

  const syncChrome = () => {
    if (rotateTitle) rotateTitle.textContent = t('rotateTitle');
    if (rotateSub) rotateSub.textContent = t('rotateSub');
    document.title = t('appTitle');
  };

  const showStart = () => {
    screen = 'title';
    loading = false;
    menu.classList.remove('hidden');
    gameRoot.classList.remove('active');
    render();
  };

  const showGame = () => {
    menu.classList.add('hidden');
    gameRoot.classList.add('active');
  };

  setLanguage(getLanguage());
  syncChrome();
  onLanguageChange(() => {
    syncChrome();
    if (!menu.classList.contains('hidden')) render();
  });

  showStart();
  return { showStart, showGame };
}

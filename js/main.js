// Entry point: wires state to the UI modules. Add new panels by importing a render function here.
import { state, subscribe, completeIntro } from './state.js';
import { renderHeader } from './ui/header.js';
import { renderCasePicker } from './ui/case-picker.js';
import { renderMissionPanel } from './ui/mission-panel.js';
import { renderCaseClosed } from './ui/case-closed.js';
import { renderNotebook, initNotebook, openNotebook } from './ui/notebook.js';
import { renderSkillTree, initSkillTree } from './ui/skill-tree.js';
import { renderBoard, initBoard } from './ui/evidence-board.js';
import { initConsole, resetConsole } from './ui/console.js';
import { renderArrival, arrivalVisible } from './ui/arrival.js';
import { renderReveal } from './ui/reveal.js';
import { openPrologue, initPrologue, prologueOpen } from './ui/prologue.js';
import { initTour, maybeStartTour } from './ui/tour.js';
import { initFieldGuide } from './ui/fieldGuide.js';

function renderAll() {
  renderHeader();
  renderCasePicker();
  renderMissionPanel();
  renderArrival();
  renderCaseClosed();
  renderReveal();
  renderNotebook();
  renderSkillTree();
  renderBoard();
}

function syncOnboarding() {
  if (prologueOpen()) return;
  if (!state.story.introSeen) {
    openPrologue({ onDone: completeIntro });
    return;
  }
  maybeStartTour();
}

initConsole();
initSkillTree();
initBoard();
initNotebook();
initPrologue();
initFieldGuide();
initTour();
subscribe(reason => {
  renderAll();
  if (reason === 'stage') resetConsole();
  if (reason === 'progress') openNotebook();
  syncOnboarding();
});
renderAll();
resetConsole();
syncOnboarding();

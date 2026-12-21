// Entry point: wires state to the UI modules. Add new panels by importing a render function here.
import { subscribe } from './state.js';
import { renderHeader } from './ui/header.js';
import { renderCasePicker } from './ui/case-picker.js';
import { renderMissionPanel } from './ui/mission-panel.js';
import { renderCaseClosed } from './ui/case-closed.js';
import { renderNotebook, initNotebook, openNotebook } from './ui/notebook.js';
import { renderSkillTree, initSkillTree } from './ui/skill-tree.js';
import { renderBoard, initBoard } from './ui/evidence-board.js';
import { initConsole, resetConsole } from './ui/console.js';
import { renderArrival } from './ui/arrival.js';
import { renderReveal } from './ui/reveal.js';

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

initConsole();
initSkillTree();
initBoard();
initNotebook();
subscribe(reason => {
  renderAll();
  if (reason === 'stage') resetConsole();
  if (reason === 'progress') openNotebook();
});
renderAll();
resetConsole();
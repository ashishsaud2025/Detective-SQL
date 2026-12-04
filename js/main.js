// Entry point: wires state to the UI modules. Add new panels by importing a render function here.
import { subscribe } from './state.js';
import { renderHeader } from './ui/header.js';
import { renderMissionPanel } from './ui/mission-panel.js';
import { renderNotebook } from './ui/notebook.js';
import { renderSkillTree, initSkillTree } from './ui/skill-tree.js';
import { renderBoard, initBoard } from './ui/evidence-board.js';
import { initConsole, resetConsole } from './ui/console.js';

function renderAll() {
  renderHeader();
  renderMissionPanel();
  renderNotebook();
  renderSkillTree();
  renderBoard();
}

initConsole();
initSkillTree();
initBoard();
subscribe(reason => { renderAll(); if (reason === 'stage') resetConsole(); });
renderAll();
resetConsole();

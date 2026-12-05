// Register new missions here: import the file and add it to the array.
import vanishedViolin from './vanished-violin.js';
import counterfeitHeron from './counterfeit-heron.js';

// Cases unlock in this order: finish one to open the next.
export const MISSIONS = [vanishedViolin, counterfeitHeron];
export const getMission = id => MISSIONS.find(m => m.id === id) || MISSIONS[0];
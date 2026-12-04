// Register new missions here: import the file and add it to the array.
import vanishedViolin from './vanished-violin.js';

export const MISSIONS = [vanishedViolin];
export const getMission = id => MISSIONS.find(m => m.id === id) || MISSIONS[0];

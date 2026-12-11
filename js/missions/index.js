// Register new missions here: import the file and add it to the array.
import firstClue from './first-clue.js';
import vanishedViolin from './vanished-violin.js';
import counterfeitHeron from './counterfeit-heron.js';
import monaLisaTheft from './mona-lisa-theft.js';
import gildedScarab from './gilded-scarab.js';

// Cases unlock in this order: finish one to open the next.
export const MISSIONS = [firstClue, vanishedViolin, counterfeitHeron, monaLisaTheft, gildedScarab];
export const getMission = id => MISSIONS.find(m => m.id === id) || MISSIONS[0];
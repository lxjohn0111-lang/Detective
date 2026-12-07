// The Crooked Cove roster: 40 individually designed animal crooks (+ NPCs).
import { A } from './rosterA.js';
import { Bx } from './rosterB.js';
export const ROSTER = [...A, ...Bx];
export const SUSPECTS = ROSTER.filter((r) => !r.npc);

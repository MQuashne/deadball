/*import { players } from './model/players.js'
import {colorSetup} from './control/colorControl.js'
*/
const originalWarn = console.warn;
console.warn = function (...args) {
  const msg = String(args[0] ?? '');
  if (msg.startsWith('THREE.')) return;
  originalWarn.apply(console, args);
};

const originalError = console.error;
console.error = function(...args) {
  const msg = String(args[0] ?? '');
  if (msg.startsWith('THREE.')) return;
  originalError.apply(console, args);
};


import { gameSetup } from './control/setup.js'
/*
import Modal from './render/modal.js'
import {renderStart} from './render/renderStart.js'
*/

import { $n, $t, $c, $a, $cl, on, randInt, findKey } from '../util.js'



gameSetup(0);

/*console.log(players.length)
let result = players[12].bat([1, 6, 3, 4]);
const resultDiv = document.getElementById('result');
const nameDiv = document.getElementById('name');
nameDiv.textContent = players[12].name;
resultDiv.textContent = result;
*/

//Create Modal
//export const modal = new Modal;







//--TEAM AND COLOR SELECT--
//gameSetup()
//renderStart();
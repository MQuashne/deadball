import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox } from '../util.js';
import { store } from '../model/store.js'

import { getRunnerByLocation, batter, getFielderByPosition } from '../actions/game.js'


const nextFrame = () => new Promise(r => requestAnimationFrame(r));



export function play(el, keyframes, opts) {
	const anim = el.animate(keyframes, { fill: 'forwards', ...opts });
	return anim.finished
		.then(() => { anim.commitStyles();
			anim.cancel(); }) // bake the end state into inline style
		.catch(() => {}); // cancelled = resolve quietly
}
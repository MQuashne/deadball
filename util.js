/**
 * Create a new element with classes and a parent.
 * @param {string} type
 * @param {array} classes
 * @param {node} parent
 */
export const $n = (type, classes = null, parent = null) => {
  const el = document.createElement(type);
  if (classes) {
    if (Array.isArray(classes)) {
      classes.forEach((cl) => el.classList.add(cl))
    } else {
      el.classList.add(classes)
    }
  }
  parent && parent.appendChild(el);
  return el
}

export const $t = (id) => document.getElementById(id);

export const $c = (id) => document.querySelector(`.${id}`);

export const $a = id => document.querySelectorAll(`.${id}`);

export const $ac = (id, parent = document) => parent.querySelectorAll(`.${id}`);

export function randFrom(array) {
  return array[Math.floor(Math.random() * array.length)];
}

export const $cl = (id) => {
  const node = document.getElementById(id)?.content.cloneNode(true).firstElementChild;
  if (!node) throw new Error(`Template "${id}" missing or empty`);
  const parts = {};
  node.querySelectorAll('[data-part]').forEach(el => {
    parts[el.dataset.part] = el;
  });
  
  return { root: node, ...parts };
};


export const on = (el, event, cb) => el.addEventListener(event, cb);

export async function loadCard(file, container) {
  /*
  const response = await fetch(file);
  const svg = await response.text();
  container.innerHTML = svg*/
}

export function randInt(min, max) {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Function to recursively search for the key
export function findKey(obj, keyToFind) {
  try {
    if (obj.hasOwnProperty(keyToFind)) {
      return obj[keyToFind];
    }
    
    for (let key in obj) {
      if (typeof obj[key] === "object" && obj[key] !== null) {
        let result = findKey(obj[key], keyToFind);
        if (result !== undefined) {
          return [key, result];
        }
      }
    }
    
    return undefined;
  } catch (error) {
    console.log("error at findKey", error.message);
    console.log("keyToFind", keyToFind);
    throw new Error(error.message);
  }
}

export function darkenHex(hex, amount) {
  // Remove the # if present
  hex = hex.replace(/^#/, '');
  
  // Parse r, g, b components
  let r = parseInt(hex.substring(0, 2), 16);
  let g = parseInt(hex.substring(2, 4), 16);
  let b = parseInt(hex.substring(4, 6), 16);
  
  // Subtract amount and clamp to min 0
  r = Math.max(0, r - amount);
  g = Math.max(0, g - amount);
  b = Math.max(0, b - amount);
  
  // Convert back to hex format with padding
  const toHex = (val) => val.toString(16).padStart(2, '0');
  
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export const hide = (el) => {
  if (Array.isArray(el)) {
    el.forEach((e) => { e.classList.add("hidden"); })
  } else {
    el.classList.add("hidden");
  }
}

export const show = (el) => {
  if (Array.isArray(el)) {
    el.forEach((e) => { e.classList.remove("hidden"); })
  } else {
    el.classList.remove("hidden");
  }
}

export const disable = (el) => {
  if (Array.isArray(el)) {
    el.forEach((e) => { e.disabled = true; })
  } else {
    el.disabled = true;
  }
}

export const enable = (el) => {
  if (Array.isArray(el)) {
    el.forEach((e) => { e.disabled = false; })
  } else {
    el.disabled = false;
  }
}


export const notifyBox = $t("notification");
notifyBox.allow = true;

notifyBox.show = function(msg, duration = 0, tapClose = true) {
  notifyBox.allow = tapClose;
  notifyBox.textContent = msg;
  notifyBox.classList.add("showing");
  if (duration > 0) {
    setTimeout(() => {
      notifyBox.close();
    }, duration)
  }
}

notifyBox.close = function() {
  notifyBox.classList.remove("showing");
  notifyBox.textContent = "";
}

on(notifyBox, "click", tapToClose);

function tapToClose() {
  if (notifyBox.allow) {
    notifyBox.close();
  }
  else {
    return;
  }
}

export function getTeams() {
  const homeTeam = G.game.home ? G.thisTeam : G.game.opponent;
  const awayTeam = G.game.home ? G.game.opponent : G.thisTeam;
  const fieldTeam = ((G.game.home && G.game.half === 1) || (G.game.away && G.game.half === 2)) ? G.thisTeam : G.game.opponent;
  const batTeam = fieldTeam === G.thisTeam ? G.game.opponent : G.thisTeam;
  return [homeTeam, awayTeam, fieldTeam, batTeam]
}

export const nextFrame = () => new Promise(r => requestAnimationFrame(r));

export function play(el, keyframes, opts) {
  const anim = el.animate(keyframes, { fill: 'forwards', ...opts });
  return anim.finished
    .then(() => { anim.commitStyles(); anim.cancel(); }) // bake the end state into inline style
    .catch(() => {});                                    // cancelled = resolve quietly
}

export const delay = ms => new Promise(r => setTimeout(r, ms));

export function caps(word) {
  return word.charAt(0).toUpperCase() + word.slice(1)
}
/*
import {$n, $t, $c, $a, $cl, on, randInt,findKey} from '../util.js'
*/
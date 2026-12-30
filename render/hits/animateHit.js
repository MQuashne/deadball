import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, play } from '../../util.js';
import { store } from '../../model/store.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import {throwTime,hitTime} from '../../model/times.js'
import { getRunnerByLocation, batter, getFielderByPosition } from '../../actions/game.js'
/*
SINGLES:
if an out, fielder gets there just before with enough time to get the ball and throw to get out.

need to know: hit  duration, if there's a throw, throw duration.

*/



// Per-hit-type tuning. Adjust these to taste.


export const HIT_TYPES = {
  G: { peakScale: 1.0, lift: 0, duration: 2500, noun: "ground ball", verb: "grounds" }, // ground ball: flat line
  L: { peakScale: 1.2, lift: 3.4, duration: 1600, noun: "line drive", verb: "lines" }, // line drive
  F: { peakScale: 2.0, lift: 14, duration: 4000, noun: "fly ball", verb: "flies" }, // fly ball
  P: { peakScale: 2.8, lift: 28, duration: 7000, caption: "pop fly", verb: "pops" }, // pop fly
  T: { peakScale: 1.1, lift: 1.5, duration: 2000, caption: "throw" }, // line drive
};

export const PLAY_TYPES = {
  "1B": "singles",
  "2B": "doubles",
  "3B": "triples",
  "HR": "homers"
}

export const BASE_LOCATIONS = {
  "1": { name: "first", short: "1st", loc: "1ST" },
  "2": { name: "second", short: "2nd", loc: "2ND" },
  "3": { name: "third", short: "3rd", loc: "3RD" },
}

export const RUNNER_LOCATIONS = {
  "1ST":1,
  "2ND":2,
  "3RD":3
}



const HOME = { left: 50, top: 90.824 }; // percent of #fielders
const SHADOW = { width: 2.4, height: 1, offsetY: 0.8, opacity: 0.5 }; // % of #fielders

export let ballAnim;
export let shadowAnim;

// Creates the shadow once, just before the ball so it sits underneath it.
function getShadow(ball) {
  let shadow = document.getElementById('ball-shadow');
  if (!shadow) {
    shadow = document.createElement('div');
    shadow.id = 'ball-shadow';
    Object.assign(shadow.style, {
      position: 'absolute',
      width: `${SHADOW.width}%`,
      height: `${SHADOW.height}%`,
      borderRadius: '50%',
      background: 'rgba(0, 0, 0, 1)',
      filter: 'blur(1px)',
      pointerEvents: 'none',
      left: `${HOME.left}%`,
      top: `${HOME.top + SHADOW.offsetY}%`,
      opacity: SHADOW.opacity,
      transform: 'translate(-50%, -50%)',
    });
    ball.parentElement.insertBefore(shadow, ball);
  }
  return shadow;
}

/**
 * @param {HTMLElement} ball   the #ball element
 * @param {number} x           target left, in % of #fielders
 * @param {number} y           target top, in % of #fielders
 * @param {'G'|'L'|'F'|'P'} type
 * @returns {Animation}
 */
export function animateHit(loc, type = 'G', out = false, dur = null) {
  const [x, y] = [locations[loc].x, locations[loc].y]
  const ball = $t("ball");
  const cfg = HIT_TYPES[type] || HIT_TYPES.G;
  const shadow = getShadow(ball);
  const steps = 40;
  const ballFrames = [];
  const shadowFrames = [];
  const ballBound = ball.getBoundingClientRect();
  //console.log(ballBound)
  const fieldersBound = $t("fielders").getBoundingClientRect();
  //console.log(fieldersBound)
  const START = { left: 100 * (ballBound.left - fieldersBound.left + ballBound.width / 2) / fieldersBound.width, top: 100 * (ballBound.top - fieldersBound.top + ballBound.height / 2) / fieldersBound.height };
  
  //const START = {left:catcher.x,top:catcher.y}
  
  const dist = Math.sqrt((START.left - x) ** 2 + (START.top - y) ** 2);
  
  const BASE_DIST = 60; // roughly plate to the outfield, in % units
  /*if (!dur) {
    if (type === "F" || type === "P") {
      dur = Math.max(cfg.duration * (dist / BASE_DIST), 0.400);
    } else if (type === "L") {
      dur = dist / 65;
    } else if (type === "G") {
      dur = dist / 40;
    } else {
      dur = dist / 60;
    }
  }*/

    if (!dur){
      if (type === "T") {
        dur = throwTime(ball.dataset.location,loc);
				console.log(dur)
      } else {
        dur = hitTime(type,loc);
      }
    }
  
  console.log(`from ${ball.dataset.location} to ${loc} in ${dur}`)


  //---------
  const ballTl = gsap.timeline();
  const p = { t: 0 };
  
  //ball
  ballTl.to(p, {
    t: 1,
    duration: dur,
    ease: "none",
    onUpdate: () => {
      const arc = 4 * p.t * (1 - p.t);
      ball.style.left = `${START.left + (x - START.left) * p.t}%`;
      ball.style.top = `${START.top + (y - START.top) * p.t - cfg.lift * arc}%`;
      ball.style.transform = `translate(-50%, -50%) scale(${1 + (cfg.peakScale - 1) * arc})`;
    }
  }, 0);
  
  
  //shadow
  ballTl.to(p, {
    t: 1,
    duration: dur ? dur : cfg.duration / 1000,
    ease: "none",
    onUpdate: () => {
      const arc = 4 * p.t * (1 - p.t);
      const height01 = cfg.lift ? arc : 0;
      const groundTop = START.top + (y - START.top) * p.t;
      shadow.style.left = `${START.left + (x - START.left) * p.t}%`;
      shadow.style.top = `${groundTop + SHADOW.offsetY}%`;
      shadow.style.opacity = SHADOW.opacity * (1 - 0.6 * height01),
        shadow.style.transform = `translate(-50%, -50%) scale(${1 - 0.4 * height01})`;
    }
  }, 0);
  
l
 ball.dataset.location = loc;
  return ballTl;
}

export function animateThrow(from, to, pos = null,dur = null) {
  const [x, y] = [locations[to].x, locations[to].y]
  const ball = $t("ball");
  const cfg = HIT_TYPES["T"];
  const shadow = getShadow(ball);
  const steps = 40;
  const ballFrames = [];
  const shadowFrames = [];
  const ballBound = ball.getBoundingClientRect();
  //console.log(ballBound)
  const fieldersBound = $t("fielders").getBoundingClientRect();
  //console.log(fieldersBound)
  const START = { left: locations[from].x, top: locations[from].y };
  
  //const START = {left:catcher.x,top:catcher.y}
  
  const dist = Math.sqrt((START.left - x) ** 2 + (START.top - y) ** 2);
  
  const BASE_DIST = 60; // roughly plate to the outfield, in % units
  /*if (!dur) {
    if (type === "F" || type === "P") {
      dur = Math.max(cfg.duration * (dist / BASE_DIST), 0.400);
    } else if (type === "L") {
      dur = dist / 65;
    } else if (type === "G") {
      dur = dist / 40;
    } else {
      dur = dist / 60;
    }
  }*/

    if (!dur){
        dur = throwTime(from,to,pos);
    }

  //---------
  const ballTl = gsap.timeline();
  const p = { t: 0 };
  
  //ball
  ballTl.to(p, {
    t: 1,
    duration: dur,
    ease: "none",
    onUpdate: () => {
      const arc = 4 * p.t * (1 - p.t);
      ball.style.left = `${START.left + (x - START.left) * p.t}%`;
      ball.style.top = `${START.top + (y - START.top) * p.t - cfg.lift * arc}%`;
      ball.style.transform = `translate(-50%, -50%) scale(${1 + (cfg.peakScale - 1) * arc})`;
    }
  }, 0);
  
  
  //shadow
  ballTl.to(p, {
    t: 1,
    duration: dur ? dur : cfg.duration / 1000,
    ease: "none",
    onUpdate: () => {
      const arc = 4 * p.t * (1 - p.t);
      const height01 = cfg.lift ? arc : 0;
      const groundTop = START.top + (y - START.top) * p.t;
      shadow.style.left = `${START.left + (x - START.left) * p.t}%`;
      shadow.style.top = `${groundTop + SHADOW.offsetY}%`;
      shadow.style.opacity = SHADOW.opacity * (1 - 0.6 * height01),
        shadow.style.transform = `translate(-50%, -50%) scale(${1 - 0.4 * height01})`;
    }
  }, 0);
  
 ball.dataset.location = to;
  return ballTl;
}


// Put the ball (and shadow) back at home plate
export function resetBall() {
  const ball = $t("ball");
  const shadow = getShadow(ball);
  ball.dataset.location = "HOME";
  [ball, shadow].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  
  ball.style.transition = 'none';
  ball.style.left = `${HOME.left}%`;
  ball.style.top = `${HOME.top}%`;
  ball.style.transform = 'translate(-50%, -50%)';
  ball.getBoundingClientRect(); // force style flush while transition is off
  ball.style.transition = '';
  
  // shadow has no CSS transition, so it's fine as is
  shadow.style.left = `${HOME.left}%`;
  shadow.style.top = `${HOME.top + SHADOW.offsetY}%`;
  shadow.style.opacity = SHADOW.opacity;
  shadow.style.transform = 'translate(-50%, -50%)';
  
}

// Usage:
// const ball = document.getElementById('ball');
// animateHit(ball, 30, 40, 'F');
// animateHit(ball, 62, 55, 'G').finished.then(() => console.log('landed'));

export const positions = {
  "P": { x: 50, y: 62.588 },
  "C": { x: 50, y: 96.176 },
  //"1B": { x: 80.59, y: 55.44 },
  "1B": {x:79.45,y:48.73},
  //"2B": { x: 70, y: 35 },
  "2B": {x:64.15,y:24.26},
  //"3B": { x: 19.41, y: 55.44 },
  "3B": {x:21.63,y:43.6},
  //"SS": { x: 30, y: 35 },
  "SS": {x:35.85,y:24.26},
  "LF": { x: 11, y: 14.5 },
  "CF": { x: 50, y: 8 },
  "RF": { x: 89, y: 14.5 },
  //"home": { x: 75, y: 80 }
  //"away": { x: 25, y: 80 }
}

export const bases = {
  "1ST": { x: 79.529, y: 61.059 },
  "2ND": { x: 50, y: 31.294 },
  "3RD": { x: 20.471, y: 61.059 },
  "HOME": { x: 50, y: 90.824 }
}

export const hitLocations = {
  "1": {
    "x": 50,
    "y": 60.82
  },
  "2": {
    "x": 50,
    "y": 82.82
  },
  "3": {
    "x": 85.35,
    "y": 48.69
  },
  "4": {
    "x": 64.62,
    "y": 43.01
  },
  "5": {
    "x": 14.65,
    "y": 48.69
  },
  "6": {
    "x": 35.38,
    "y": 43.01
  },
  "7": {
    "x": 8.5,
    "y": 18.94
  },
  "8": {
    "x": 50,
    "y": 7.82
  },
  "9": {
    "x": 91.5,
    "y": 18.94
  },
  "13": {
    "x": 60.26,
    "y": 62.63
  },
  "15": {
    "x": 39.74,
    "y": 62.63
  },
  "23": {
    "x": 59,
    "y": 75.24
  },
  "25": {
    "x": 41,
    "y": 75.24
  },
  "34": {
    "x": 77.5,
    "y": 43.19
  },
  "56": {
    "x": 22.5,
    "y": 43.19
  },
  "78": {
    "x": 25.73,
    "y": 11.45
  },
  "89": {
    "x": 74.27,
    "y": 11.45
  },
  "1S": {
    "x": 50,
    "y": 75.82
  },
  "2F": {
    "x": 50,
    "y": 95.82
  },
  "23F": {
    "x": 62.95,
    "y": 78.32
  },
  "25F": {
    "x": 37.05,
    "y": 78.32
  },
  "3D": {
    "x": 98.21,
    "y": 33.37
  },
  "3DF": {
    "x": 103.95,
    "y": 38.72
  },
  "3F": {
    "x": 89.56,
    "y": 52.62
  },
  "3S": {
    "x": 72.5,
    "y": 64.01
  },
  "34D": {
    "x": 87.5,
    "y": 25.87
  },
  "34S": {
    "x": 69,
    "y": 57.92
  },
  "4D": {
    "x": 71.93,
    "y": 19.1
  },
  "4M": {
    "x": 57.31,
    "y": 31.27
  },
  "4MD": {
    "x": 59.14,
    "y": 16.38
  },
  "4MS": {
    "x": 55.12,
    "y": 49.14
  },
  "4S": {
    "x": 61.69,
    "y": 52.57
  },
  "5D": {
    "x": 1.79,
    "y": 33.37
  },
  "5F": {
    "x": 10.44,
    "y": 52.62
  },
  "5S": {
    "x": 27.5,
    "y": 64.01
  },
  "56D": {
    "x": 12.5,
    "y": 25.87
  },
  "56S": {
    "x": 31,
    "y": 57.92
  },
  "6D": {
    "x": 28.07,
    "y": 19.1
  },
  "6M": {
    "x": 42.69,
    "y": 31.27
  },
  "6MD": {
    "x": 40.86,
    "y": 16.38
  },
  "6MS": {
    "x": 44.88,
    "y": 49.14
  },
  "6S": {
    "x": 38.31,
    "y": 52.57
  },
  "7D": {
    "x": 7,
    "y": 16.35
  },
  "7DH": {
    "x": 7,
    "y": -10
  },
  "7L": {
    "x": -3.35,
    "y": 27.24
  },
  "7LD": {
    "x": -5.28,
    "y": 24.94
  },
  "7LDH": {
    "x": -5.28,
    "y": -10
  },
  "7LDF": {
    "x": -11.86,
    "y": 31.08
  },
  "7LF": {
    "x": -9.71,
    "y": 33.17
  },
  "7LS": {
    "x": -0.78,
    "y": 30.31
  },
  "7LSF": {
    "x": -6.83,
    "y": 35.95
  },
  "7S": {
    "x": 10.5,
    "y": 22.41
  },
  "78D": {
    "x": 24.86,
    "y": 8.58
  },
  "78S": {
    "x": 26.9,
    "y": 15.28
  },
  "78XD": {
    "x": 23.98,
    "y": 5.71
  },
  "78DH": {
    "x": 23.98,
    "y": -10
  },
  "8D": {
    "x": 50,
    "y": 4.82
  },
  "8S": {
    "x": 50,
    "y": 11.82
  },
  "8XD": {
    "x": 50,
    "y": 1.82
  },
  "8DH": {
    "x": 50,
    "y": -10
  },
  "89D": {
    "x": 75.14,
    "y": 8.58
  },
  "89S": {
    "x": 73.1,
    "y": 15.28
  },
  "89XD": {
    "x": 76.02,
    "y": 5.71
  },
  "89DH": {
    "x": 76.02,
    "y": -10
  },
  "9D": {
    "x": 93,
    "y": 16.35
  },
  "9DH": {
    "x": 93,
    "y": -10
  },
  "9L": {
    "x": 103.35,
    "y": 27.24
  },
  "9LD": {
    "x": 105.28,
    "y": 24.94
  },
  "9LDH": {
    "x": 105.28,
    "y": -10
  },
  "9LDF": {
    "x": 111.86,
    "y": 31.08
  },
  "9LF": {
    "x": 109.71,
    "y": 33.17
  },
  "9LS": {
    "x": 100.78,
    "y": 30.31
  },
  "9LSF": {
    "x": 106.83,
    "y": 35.95
  },
  "9S": {
    "x": 89.5,
    "y": 22.41
  }
}

export const locations = { ...positions, ...bases, ...hitLocations }


const singleHits = {
  "1B": [
  {
    "hitLoc": "34",
    "hitType": "G",
    "p": 0.45,
    "throw": "",
    "del": "0.5"
  },
  {
    "hitLoc": "3S",
    "hitType": "G",
    "p": 0.83,
    "throw": "",
    "del": "0.5"
  },
  {
    "hitLoc": "34S",
    "hitType": "G",
    "p": 0.94,
    "throw": "",
    "del": "0.5"
  },
  {
    "hitLoc": "4",
    "hitType": "G",
    "p": 1,
    "throw": "",
    "del": "0"
  }],
  "2B": [
  {
    "hitLoc": "4D",
    "hitType": "G",
    "p": 0.31,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "34D",
    "hitType": "G",
    "p": 0.55,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "4MD",
    "hitType": "G",
    "p": 0.71,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "6M",
    "hitType": "G",
    "p": 0.86,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "6",
    "hitType": "G",
    "p": 0.89,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "4MS",
    "hitType": "G",
    "p": 0.91,
    "throw": "1ST",
    "del": "0.5"
  },
  {
    "hitLoc": "3S",
    "hitType": "G",
    "p": 0.93,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "6MS",
    "hitType": "G",
    "p": 0.95,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "34S",
    "hitType": "G",
    "p": 0.97,
    "throw": "1ST",
    "del": "0.5"
  },
  {
    "hitLoc": "89S",
    "hitType": "L",
    "p": 0.99,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "34D",
    "hitType": "L",
    "p": 1,
    "throw": "1ST",
    "del": "0"
  }],
  "3B": [
  {
    "hitLoc": "5D",
    "hitType": "G",
    "p": 0.25,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "56",
    "hitType": "G",
    "p": 0.48,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "15",
    "hitType": "G",
    "p": 0.67,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "56D",
    "hitType": "G",
    "p": 0.8,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "25",
    "hitType": "G",
    "p": 0.88,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "6",
    "hitType": "G",
    "p": 0.95,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "6S",
    "hitType": "G",
    "p": 1,
    "throw": "1ST",
    "del": "0"
  }],
  "SS": [
  {
    "hitLoc": "6D",
    "hitType": "G",
    "p": 0.44,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "56S",
    "hitType": "G",
    "p": 0.71,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "6MS",
    "hitType": "G",
    "p": 0.86,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "4M",
    "hitType": "G",
    "p": 0.93,
    "throw": "1ST",
    "del": "0"
  },
  {
    "hitLoc": "6S",
    "hitType": "G",
    "p": 1,
    "throw": "1ST",
    "del": "0"
  }],
  "LF": [
  {
    "hitLoc": "7L",
    "hitType": "G",
    "p": 0.24,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "7L",
    "hitType": "L",
    "p": 0.44,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "7",
    "hitType": "G",
    "p": 0.58,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "78",
    "hitType": "L",
    "p": 0.71,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "7S",
    "hitType": "L",
    "p": 0.82,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "7LD",
    "hitType": "L",
    "p": 0.88,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "7L",
    "hitType": "L",
    "p": 0.94,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "78",
    "hitType": "L",
    "p": 1,
    "throw": "2ND",
    "del": "0"
  }],
  "CF": [
  {
    "hitLoc": "8XD",
    "hitType": "L",
    "p": 0.23,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "8S",
    "hitType": "L",
    "p": 0.4,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "8",
    "hitType": "L",
    "p": 0.54,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "78",
    "hitType": "L",
    "p": 0.65,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "8D",
    "hitType": "L",
    "p": 0.72,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "8S",
    "hitType": "G",
    "p": 0.79,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "89",
    "hitType": "L",
    "p": 0.84,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "89D",
    "hitType": "L",
    "p": 0.89,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "78",
    "hitType": "L",
    "p": 0.94,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "78D",
    "hitType": "L",
    "p": 0.97,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "8XD",
    "hitType": "G",
    "p": 1,
    "throw": "2ND",
    "del": "0"
  }],
  "RF": [
  {
    "hitLoc": "89S",
    "hitType": "G",
    "p": 0.27,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "9S",
    "hitType": "L",
    "p": 0.43,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "89",
    "hitType": "L",
    "p": 0.54,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "9S",
    "hitType": "L",
    "p": 0.64,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "89S",
    "hitType": "G",
    "p": 0.73,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "9S",
    "hitType": "G",
    "p": 0.79,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "89D",
    "hitType": "L",
    "p": 0.85,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "9L",
    "hitType": "L",
    "p": 0.89,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "89S",
    "hitType": "L",
    "p": 0.93,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "9LS",
    "hitType": "L",
    "p": 0.97,
    "throw": "2ND",
    "del": "0"
  },
  {
    "hitLoc": "9LD",
    "hitType": "L",
    "p": 1,
    "throw": "2ND",
    "del": "0"
  }],
  "x": [
  {
    "hitLoc": "34",
    "hitType": "G",
    "p": 0.13,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "8",
    "hitType": "L",
    "p": 0.24,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "56",
    "hitType": "G",
    "p": 0.34,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "7",
    "hitType": "L",
    "p": 0.42,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "6M",
    "hitType": "G",
    "p": 0.5,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "9",
    "hitType": "L",
    "p": 0.58,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "4M",
    "hitType": "G",
    "p": 0.64,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "6",
    "hitType": "G",
    "p": 0.7,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "89",
    "hitType": "L",
    "p": 0.76,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "78",
    "hitType": "L",
    "p": 0.81,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "8D",
    "hitType": "L",
    "p": 0.87,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "9S",
    "hitType": "L",
    "p": 0.91,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "4",
    "hitType": "G",
    "p": 0.96,
    "throw": "3RD",
    "del": "0"
  },
  {
    "hitLoc": "7S",
    "hitType": "L",
    "p": 1,
    "throw": "3RD",
    "del": "0"
  }]
};

const doubleHits = {
  "1B": [
  {
    "hitType": "G",
    "hitLoc": "3",
    "p": 0.71
  },
  {
    "hitType": "L",
    "hitLoc": "3",
    "p": 0.82
  },
  {
    "hitType": "P",
    "hitLoc": "3",
    "p": 0.93
  },
  {
    "hitType": "F",
    "hitLoc": "3",
    "p": 1
  }],
  "2B": [
  {
    "hitType": "G",
    "hitLoc": "4",
    "p": 0.56
  },
  {
    "hitType": "G",
    "hitLoc": "34",
    "p": 0.78
  },
  {
    "hitType": "G",
    "hitLoc": "4M",
    "p": 0.89
  },
  {
    "hitType": "L",
    "hitLoc": "34",
    "p": 1
  }],
  "3B": [
  {
    "hitType": "G",
    "hitLoc": "5",
    "p": 0.71
  },
  {
    "hitType": "G",
    "hitLoc": "56",
    "p": 0.89
  },
  {
    "hitType": "L",
    "hitLoc": "5",
    "p": 1
  }],
  "SS": [
  {
    "hitType": "G",
    "hitLoc": "6",
    "p": 0.62
  },
  {
    "hitType": "G",
    "hitLoc": "6M",
    "p": 0.85
  },
  {
    "hitType": "G",
    "hitLoc": "56",
    "p": 1
  }],
  "LF": [
  {
    "hitType": "L",
    "hitLoc": "7LD",
    "p": 0.3
  },
  {
    "hitType": "L",
    "hitLoc": "7L",
    "p": 0.59
  },
  {
    "hitType": "L",
    "hitLoc": "78D",
    "p": 0.75
  },
  {
    "hitType": "L",
    "hitLoc": "7D",
    "p": 0.83
  },
  {
    "hitType": "F",
    "hitLoc": "78D",
    "p": 0.9
  },
  {
    "hitType": "F",
    "hitLoc": "7LD",
    "p": 0.97
  },
  {
    "hitType": "F",
    "hitLoc": "7D",
    "p": 1
  }],
  "CF": [
  {
    "hitType": "L",
    "hitLoc": "89D",
    "p": 0.29
  },
  {
    "hitType": "L",
    "hitLoc": "78D",
    "p": 0.58
  },
  {
    "hitType": "L",
    "hitLoc": "8D",
    "p": 0.73
  },
  {
    "hitType": "F",
    "hitLoc": "89D",
    "p": 0.83
  },
  {
    "hitType": "F",
    "hitLoc": "78D",
    "p": 0.93
  },
  {
    "hitType": "F",
    "hitLoc": "8D",
    "p": 1
  }],
  "RF": [
  {
    "hitType": "L",
    "hitLoc": "9L",
    "p": 0.29
  },
  {
    "hitType": "L",
    "hitLoc": "9LD",
    "p": 0.58
  },
  {
    "hitType": "L",
    "hitLoc": "89D",
    "p": 0.75
  },
  {
    "hitType": "L",
    "hitLoc": "9D",
    "p": 0.83
  },
  {
    "hitType": "F",
    "hitLoc": "9LD",
    "p": 0.9
  },
  {
    "hitType": "F",
    "hitLoc": "89D",
    "p": 0.96
  },
  {
    "hitType": "F",
    "hitLoc": "9D",
    "p": 1
  }],
  "x": [
  {
    "hitType": "L",
    "hitLoc": "78D",
    "p": 0.12
  },
  {
    "hitType": "L",
    "hitLoc": "89D",
    "p": 0.23
  },
  {
    "hitType": "L",
    "hitLoc": "7LD",
    "p": 0.33
  },
  {
    "hitType": "L",
    "hitLoc": "7L",
    "p": 0.42
  },
  {
    "hitType": "G",
    "hitLoc": "5",
    "p": 0.51
  },
  {
    "hitType": "L",
    "hitLoc": "9L",
    "p": 0.59
  },
  {
    "hitType": "L",
    "hitLoc": "9LD",
    "p": 0.67
  },
  {
    "hitType": "F",
    "hitLoc": "78D",
    "p": 0.72
  },
  {
    "hitType": "G",
    "hitLoc": "3",
    "p": 0.76
  },
  {
    "hitType": "F",
    "hitLoc": "89D",
    "p": 0.8
  },
  {
    "hitType": "L",
    "hitLoc": "8D",
    "p": 0.83
  },
  {
    "hitType": "L",
    "hitLoc": "7D",
    "p": 0.86
  },
  {
    "hitType": "L",
    "hitLoc": "9D",
    "p": 0.88
  },
  {
    "hitType": "F",
    "hitLoc": "7LD",
    "p": 0.9
  },
  {
    "hitType": "F",
    "hitLoc": "8D",
    "p": 0.92
  },
  {
    "hitType": "F",
    "hitLoc": "9LD",
    "p": 0.94
  },
  {
    "hitType": "F",
    "hitLoc": "7D",
    "p": 0.96
  },
  {
    "hitType": "F",
    "hitLoc": "9D",
    "p": 0.98
  },
  {
    "hitType": "F",
    "hitLoc": "7L",
    "p": 0.99
  },
  {
    "hitType": "L",
    "hitLoc": "78",
    "p": 1
  }]
}

const tripleHits = {
  "LF": [
  {
    "hitType": "F",
    "hitLoc": "78D",
    "p": 0.29
  },
  {
    "hitType": "L",
    "hitLoc": "78D",
    "p": 0.54
  },
  {
    "hitType": "G",
    "hitLoc": "7",
    "p": 0.65
  },
  {
    "hitType": "L",
    "hitLoc": "7LD",
    "p": 0.76
  },
  {
    "hitType": "F",
    "hitLoc": "7D",
    "p": 0.82
  },
  {
    "hitType": "L",
    "hitLoc": "7D",
    "p": 0.88
  },
  {
    "hitType": "L",
    "hitLoc": "7L",
    "p": 0.94
  },
  {
    "hitType": "F",
    "hitLoc": "7LD",
    "p": 1
  }],
  "CF": [
  {
    "hitType": "L",
    "hitLoc": "89D",
    "p": 0.29
  },
  {
    "hitType": "F",
    "hitLoc": "89D",
    "p": 0.48
  },
  {
    "hitType": "F",
    "hitLoc": "8D",
    "p": 0.64
  },
  {
    "hitType": "L",
    "hitLoc": "8D",
    "p": 0.79
  },
  {
    "hitType": "L",
    "hitLoc": "78D",
    "p": 0.91
  },
  {
    "hitType": "F",
    "hitLoc": "78D",
    "p": 1
  }],
  "RF": [
  {
    "hitType": "L",
    "hitLoc": "9LD",
    "p": 0.22
  },
  {
    "hitType": "G",
    "hitLoc": "9",
    "p": 0.39
  },
  {
    "hitType": "L",
    "hitLoc": "9L",
    "p": 0.56
  },
  {
    "hitType": "L",
    "hitLoc": "89D",
    "p": 0.72
  },
  {
    "hitType": "F",
    "hitLoc": "89D",
    "p": 0.86
  },
  {
    "hitType": "F",
    "hitLoc": "9LD",
    "p": 0.94
  },
  {
    "hitType": "F",
    "hitLoc": "9D",
    "p": 1
  }],
  "x": [
  {
    "hitType": "L",
    "hitLoc": "89D",
    "p": 0.17
  },
  {
    "hitType": "F",
    "hitLoc": "89D",
    "p": 0.3
  },
  {
    "hitType": "L",
    "hitLoc": "9LD",
    "p": 0.41
  },
  {
    "hitType": "G",
    "hitLoc": "9",
    "p": 0.5
  },
  {
    "hitType": "L",
    "hitLoc": "9L",
    "p": 0.59
  },
  {
    "hitType": "F",
    "hitLoc": "78D",
    "p": 0.67
  },
  {
    "hitType": "L",
    "hitLoc": "78D",
    "p": 0.75
  },
  {
    "hitType": "F",
    "hitLoc": "8D",
    "p": 0.8
  },
  {
    "hitType": "L",
    "hitLoc": "8D",
    "p": 0.85
  },
  {
    "hitType": "F",
    "hitLoc": "9LD",
    "p": 0.89
  },
  {
    "hitType": "F",
    "hitLoc": "9D",
    "p": 0.92
  },
  {
    "hitType": "G",
    "hitLoc": "7",
    "p": 0.94
  },
  {
    "hitType": "L",
    "hitLoc": "7LD",
    "p": 0.96
  },
  {
    "hitType": "L",
    "hitLoc": "9",
    "p": 0.98
  },
  {
    "hitType": "L",
    "hitLoc": "7D",
    "p": 1
  }]
}

const hrHits = {
  "x": [
  {
    "hitType": "F",
    "hitLoc": "7LDH",
    "p": 1 / 7
  },
  {
    "hitType": "F",
    "hitLoc": "7DH",
    "p": 2 / 7
  },
  {
    "hitType": "F",
    "hitLoc": "78DH",
    "p": 3 / 7
  },
  {
    "hitType": "F",
    "hitLoc": "8DH",
    "p": 4 / 7
  },
  {
    "hitType": "F",
    "hitLoc": "89DH",
    "p": 5 / 7
  },
  {
    "hitType": "F",
    "hitLoc": "9DH",
    "p": 6 / 7
  },
  {
    "hitType": "F",
    "hitLoc": "9LDH",
    "p": 1
  }]
};




const outHits = {
  "1B": [
  {
    "hitType": "G",
    "hitLoc": "3",
    "p": 0.31,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "3",
    "p": 0.46,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "34",
    "p": 0.58,
    "throw": "1ST"
  },
  {
    "hitType": "P",
    "hitLoc": "3F",
    "p": 0.67,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "34",
    "p": 0.74,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "3S",
    "p": 0.8,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "3S",
    "p": 0.85,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "3",
    "p": 0.89,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "3",
    "p": 0.92,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "34",
    "p": 0.94,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "3DF",
    "p": 0.96,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "34",
    "p": 0.98,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "34S",
    "p": 1,
    "throw": ""
  }],
  "2B": [
  {
    "hitType": "G",
    "hitLoc": "34",
    "p": 0.35,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "4",
    "p": 0.65,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "4D",
    "p": 0.69,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "4M",
    "p": 0.73,
    "throw": "1ST"
  },
  {
    "hitType": "P",
    "hitLoc": "4D",
    "p": 0.77,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "34D",
    "p": 0.8,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "4",
    "p": 0.83,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "4D",
    "p": 0.85,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "34",
    "p": 0.88,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "34D",
    "p": 0.9,
    "throw": "1ST"
  },
  {
    "hitType": "L",
    "hitLoc": "4",
    "p": 0.92,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "6M",
    "p": 0.93,
    "throw": "1ST"
  },
  {
    "hitType": "P",
    "hitLoc": "3D",
    "p": 0.94,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "4MD",
    "p": 0.96,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "4S",
    "p": 0.97,
    "throw": "1ST"
  },
  {
    "hitType": "L",
    "hitLoc": "4MD",
    "p": 0.98,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "4MD",
    "p": 0.99,
    "throw": "1ST"
  },
  {
    "hitType": "L",
    "hitLoc": "34",
    "p": 1,
    "throw": ""
  }],
  "3B": [
  {
    "hitType": "G",
    "hitLoc": "56",
    "p": 0.35,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "5",
    "p": 0.53,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "56S",
    "p": 0.64,
    "throw": "1ST"
  },
  {
    "hitType": "P",
    "hitLoc": "5F",
    "p": 0.7,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "6",
    "p": 0.75,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "6S",
    "p": 0.8,
    "throw": "1ST"
  },
  {
    "hitType": "P",
    "hitLoc": "56",
    "p": 0.84,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "5S",
    "p": 0.87,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "56",
    "p": 0.91,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "5D",
    "p": 0.93,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "5S",
    "p": 0.96,
    "throw": "1ST"
  },
  {
    "hitType": "L",
    "hitLoc": "5",
    "p": 0.98,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "5",
    "p": 1,
    "throw": ""
  }],
  "SS": [
  {
    "hitType": "G",
    "hitLoc": "6",
    "p": 0.5,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "6M",
    "p": 0.59,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "56",
    "p": 0.66,
    "throw": "1ST"
  },
  {
    "hitType": "P",
    "hitLoc": "6D",
    "p": 0.7,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "6",
    "p": 0.74,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "4M",
    "p": 0.77,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "6S",
    "p": 0.8,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "6D",
    "p": 0.83,
    "throw": "1ST"
  },
  {
    "hitType": "L",
    "hitLoc": "6",
    "p": 0.86,
    "throw": ""
  },
  {
    "hitType": "P",
    "hitLoc": "56",
    "p": 0.89,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "6D",
    "p": 0.91,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "6MS",
    "p": 0.93,
    "throw": "1ST"
  },
  {
    "hitType": "G",
    "hitLoc": "6MD",
    "p": 0.95,
    "throw": "1ST"
  },
  {
    "hitType": "P",
    "hitLoc": "6MD",
    "p": 0.96,
    "throw": ""
  },
  {
    "hitType": "G",
    "hitLoc": "4",
    "p": 0.98,
    "throw": "1ST"
  },
  {
    "hitType": "L",
    "hitLoc": "6MD",
    "p": 0.99,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "6D",
    "p": 1,
    "throw": ""
  }],
  "LF": [
  {
    "hitType": "F",
    "hitLoc": "7D",
    "p": 0.15,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "7",
    "p": 0.25,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "78",
    "p": 0.34,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "78D",
    "p": 0.43,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "7D",
    "p": 0.51,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "7S",
    "p": 0.58,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "7",
    "p": 0.65,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "7L",
    "p": 0.72,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "7LD",
    "p": 0.77,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "78XD",
    "p": 0.83,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "78S",
    "p": 0.88,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "78D",
    "p": 0.93,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "7LS",
    "p": 0.97,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "78",
    "p": 1,
    "throw": ""
  }],
  "CF": [
  {
    "hitType": "F",
    "hitLoc": "8XD",
    "p": 0.2,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "8D",
    "p": 0.34,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "8",
    "p": 0.44,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "8D",
    "p": 0.54,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "8XD",
    "p": 0.6,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "89XD",
    "p": 0.66,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "78XD",
    "p": 0.72,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "89D",
    "p": 0.77,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "78D",
    "p": 0.81,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "8",
    "p": 0.85,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "8S",
    "p": 0.89,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "89",
    "p": 0.92,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "89D",
    "p": 0.94,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "78",
    "p": 0.96,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "78D",
    "p": 0.98,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "89XD",
    "p": 0.99,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "78XD",
    "p": 1,
    "throw": ""
  }],
  "RF": [
  {
    "hitType": "F",
    "hitLoc": "9D",
    "p": 0.16,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "9",
    "p": 0.27,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "9D",
    "p": 0.35,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "89D",
    "p": 0.43,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "9",
    "p": 0.5,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "9S",
    "p": 0.57,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "89",
    "p": 0.64,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "9L",
    "p": 0.7,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "9LD",
    "p": 0.77,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "89XD",
    "p": 0.82,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "9LS",
    "p": 0.86,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "89D",
    "p": 0.9,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "89S",
    "p": 0.94,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "89",
    "p": 0.97,
    "throw": ""
  },
  {
    "hitType": "L",
    "hitLoc": "9L",
    "p": 0.99,
    "throw": ""
  },
  {
    "hitType": "F",
    "hitLoc": "9LSF",
    "p": 1,
    "throw": ""
  }]
}









export const positionHitTypes = {
  "1B": [
  {
    type: "G",
    p: 0.81
  },
  {
    type: "L",
    p: 0.86
  },
  {
    type: "F",
    p: 0.93
  },
  {
    type: "P",
    p: 1
  }],
  "2B": [
  {
    type: "G",
    p: 0.82
  },
  {
    type: "L",
    p: 0.86
  },
  {
    type: "F",
    p: 0.93
  },
  {
    type: "P",
    p: 1
  }],
  "3B": [
  {
    type: "G",
    p: 0.84
  },
  {
    type: "L",
    p: 0.89
  },
  {
    type: "F",
    p: 0.92
  },
  {
    type: "P",
    p: 1
  }],
  "SS": [
  {
    type: "G",
    p: 0.83
  },
  {
    type: "L",
    p: 0.86
  },
  {
    type: "F",
    p: 0.9
  },
  {
    type: "P",
    p: 1
  }],
  "LF": [
  {
    type: "L",
    p: 0.15
  },
  {
    type: "F",
    p: 0.99
  },
  {
    type: "P",
    p: 1
  }],
  "CF": [
  {
    type: "L",
    p: 0.14
  },
  {
    type: "F",
    p: 0.99
  },
  {
    type: "P",
    p: 1
  }],
  "RF": [
  {
    type: "L",
    p: 0.15
  },
  {
    type: "F",
    p: 0.99
  },
  {
    type: "P",
    p: 1
  }]
}

export const positionSacTypes = {
  "1B": [
  {
    type: "G",
    p: 0.81
  },
  {
    type: "L",
    p: 0.86
  },
  {
    type: "F",
    p: 0.93
  },
  {
    type: "P",
    p: 1
  }],
  "2B": [
  {
    type: "G",
    p: 0.82
  },
  {
    type: "L",
    p: 0.86
  },
  {
    type: "F",
    p: 0.93
  },
  {
    type: "P",
    p: 1
  }],
  "3B": [
  {
    type: "G",
    p: 0.84
  },
  {
    type: "L",
    p: 0.89
  },
  {
    type: "F",
    p: 0.92
  },
  {
    type: "P",
    p: 1
  }],
  "SS": [
  {
    type: "G",
    p: 0.83
  },
  {
    type: "L",
    p: 0.86
  },
  {
    type: "F",
    p: 0.9
  },
  {
    type: "P",
    p: 1
  }],
  "LF": [
  {
    type: "L",
    p: 0.15
  },
  {
    type: "F",
    p: 0.99
  },
  {
    type: "P",
    p: 1
  }],
  "CF": [
  {
    type: "L",
    p: 0.14
  },
  {
    type: "F",
    p: 0.99
  },
  {
    type: "P",
    p: 1
  }],
  "RF": [
  {
    type: "L",
    p: 0.15
  },
  {
    type: "F",
    p: 0.99
  },
  {
    type: "P",
    p: 1
  }]
}

const fcHits = {
  "1B": [
  {
    "hitType": "G",
    "hitLoc": "3",
    "p": 0.33,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "34",
    "p": 0.67,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "34S",
    "p": 0.83,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "3S",
    "p": 1,
    throw:"2ND"
  }],
  "2B": [
  {
    "hitType": "G",
    "hitLoc": "34",
    "p": 0.39,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "4",
    "p": 0.84,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "4M",
    "p": 0.91,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "4D",
    "p": 0.93,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "34D",
    "p": 0.94,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "6M",
    "p": 0.96,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "4MD",
    "p": 0.97,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "4MS",
    "p": 0.99,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "4S",
    "p": 1,
    throw:"2ND"
  }],
  "3B": [
  {
    "hitType": "G",
    "hitLoc": "56",
    "p": 0.52,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "5",
    "p": 0.71,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "56S",
    "p": 0.88,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "6",
    "p": 0.94,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "6S",
    "p": 0.97,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "5S",
    "p": 1,
    throw:"2ND"
  }],
  "SS": [
  {
    "hitType": "G",
    "hitLoc": "6",
    "p": 0.69,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "6M",
    "p": 0.82,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "56",
    "p": 0.88,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "6D",
    "p": 0.9,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "6S",
    "p": 0.94,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "4M",
    "p": 0.96,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "6MS",
    "p": 0.99,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "4",
    "p": 1,
    throw:"2ND"
  }],
  "LF": [
  {
    "hitType": "G",
    "hitLoc": "78",
    "p": 0.25,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "78S",
    "p": 0.63,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "7",
    "p": 0.75,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "7S",
    "p": 0.88,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "7LS",
    "p": 1,
    throw:"2ND"
  }],
  "CF": [
  {
    "hitType": "G",
    "hitLoc": "8S",
    "p": 0.75,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "8D",
    "p": 1,
    throw:"2ND"
  }],
  "RF": [
  {
    "hitType": "G",
    "hitLoc": "9",
    "p": 0.38,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "9S",
    "p": 0.75,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "9",
    "p": 0.88,
    throw:"2ND"
  },
  {
    "hitType": "G",
    "hitLoc": "89",
    "p": 1,
    throw:"2ND"
  }]
}

const sacHits = {
  "1B": [{
    hitType: "G",
    hitLoc: "3S",
    p: 0.5,
    throw:""
  },
  {
    hitType: "G",
    hitLoc: "34S",
    p: 1,
    throw:""
  }],
  "2B": [
  {
    hitType: "G",
    hitLoc: "34S",
    p: .33,
    throw:"1ST"
  },
  {
    hitType: "G",
    hitLoc: "4S",
    p: .66,
    throw:"1ST"
  }, {
    hitType: "G",
    hitLoc: "4MS",
    p: 1,
    throw:"1ST"
  }],
  "SS": [
  {
    hitType: "G",
    hitLoc: "56S",
    p: .33,
    throw:"1ST"
  },
  {
    hitType: "G",
    hitLoc: "6S",
    p: .66,
    throw:"1ST"
  }, {
    hitType: "G",
    hitLoc: "6MS",
    p: 1,
    throw:"1ST"
  }],
  "3B": [{
    hitType: "G",
    hitLoc: "56S",
    p: 0.5,
    throw:"1ST"
  },
  {
    hitType: "G",
    hitLoc: "5S",
    p: 1,
    throw:"1ST"
  }],
  "LF": [
  {
    hitType: "P",
    hitLoc: "7LD",
    p: .33,
    throw:"2ND"
  },
  {
    hitType: "P",
    hitLoc: "7D",
    p: .66,
    throw:"2ND"
  }, {
    hitType: "P",
    hitLoc: "78D",
    p: 1,
    throw:"2ND"
  }],
  "CF": [
  {
    hitType: "P",
    hitLoc: "78D",
    p: .33,
    throw:"2ND"
  },
  {
    hitType: "P",
    hitLoc: "8D",
    p: .66,
    throw:"2ND"
  }, {
    hitType: "P",
    hitLoc: "89D",
    p: 1,
    throw:"2ND"
  }],
  "RF": [
  {
    hitType: "P",
    hitLoc: "9LD",
    p: .33,
    throw:"2ND"
  },
  {
    hitType: "P",
    hitLoc: "9D",
    p: .66,
    throw:"2ND"
  }, {
    hitType: "P",
    hitLoc: "89D",
    p: 1,
    throw:"2ND"
  }],
  
}

const dpHits = {
  "1B": [
    {
      "hitLoc": "3",
      "hitType": "G",
      "f2": "SS",
      "f3": "1B",
      "p": 0.37
    },
    {
      "hitLoc": "3",
      "hitType": "G",
      "f2": "SS",
      "f3": "P",
      "p": 0.64
    },
    {
      "hitLoc": "3S",
      "hitType": "G",
      "f2": "SS",
      "f3": "1B",
      "p": 0.84
    },
    {
      "hitLoc": "34",
      "hitType": "G",
      "f2": "SS",
      "f3": "P",
      "p": 1
    }
  ],
  "2B": [
    {
      "hitLoc": "4",
      "hitType": "G",
      "f2": "SS",
      "f3": "1B",
      "p": 0.5
    },
    {
      "hitLoc": "34",
      "hitType": "G",
      "f2": "SS",
      "f3": "1B",
      "p": 0.9
    },
    {
      "hitLoc": "4",
      "hitType": "G",
      "f2": "2B",
      "f3": "1B",
      "p": 1
    }
  ],
  "3B": [
    {
      "hitLoc": "56",
      "hitType": "G",
      "f2": "2B",
      "f3": "1B",
      "p": 0.62
    },
    {
      "hitLoc": "5",
      "hitType": "G",
      "f2": "2B",
      "f3": "1B",
      "p": 0.83
    },
    {
      "hitLoc": "56S",
      "hitType": "G",
      "f2": "2B",
      "f3": "1B",
      "p": 1
    }
  ],
  "SS": [
    {
      "hitLoc": "6",
      "hitType": "G",
      "f2": "2B",
      "f3": "1B",
      "p": 0.76
    },
    {
      "hitLoc": "6M",
      "hitType": "G",
      "f2": "SS",
      "f3": "1B",
      "p": 0.95
    },
    {
      "hitLoc": "6M",
      "hitType": "G",
      "f2": "2B",
      "f3": "1B",
      "p": 1
    }
  ]
}

export const hitList = {
  "1B": singleHits,
  "2B": doubleHits,
  "3B": tripleHits,
  "HR": hrHits,
  "out": outHits,
  "fc": fcHits,
  "sac": sacHits,
  "dp": dpHits
}
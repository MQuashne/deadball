//need an initial swing render state

//then each subsequent button will do the next roll and show the next card at the same time





import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../util.js'
//import { modal } from '../main.js'
import { G } from '../model/game.js'
import { store } from '../model/store.js'
import { batters } from '../model/batters.js'
import { pitchers } from '../model/pitchers.js'
import { DICE } from '../dice/dice.js'
import { teams } from '../model/teams.js'
import { teamUnis, teamNames, leagueNames, evergreenJerseys } from '../dice/assets/teamColors.js'
//import { swingTable } from '../model/tables.js'
import { buildPitchDie, buildBatterSkill, batterUp, advanceRunners, processSwingOutcome, processHitOutcome, processDefOutcome, nextBatter, runScored, processErrorResult, playerOut } from '../actions/game.js'
import { calculateTable, errorPositions } from '../actions/tables.js'
import { renderTable } from './renderTables.js'
import { animateHit, resetBall, positions, ballAnim, hitList, hitLocations, HIT_TYPES, positionHitTypes, animateThrow } from '././animateHit.js'
import { hits } from '../model/tables.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, updatePeople } from '../../actions/game.js';



import {renderSideColors} from './game/renderSideColors.js'
import {renderScorebar} from './game/renderScorebar.js'
import {renderPitcher} from './game/renderPitcher.js'
import {renderFielders} from './game/renderFielders.js'
import {renderRunners} from './game/renderRunners.js'

//=============================
// DOM AND CONSTANTS
//=============================


// --score bug


const pitcherSurface = $t('pitcher-surface');
const runnerLayer = $t("runners");
const fielderLayer = $t("fielders");

const gameRoller = $t("gameRoller");
export const box = new DICE.dice_box(gameRoller);

const hrButton = $t('hr-btn');
const mainRollBtn = $t("main-roll-btn");
const continueBtn = $t("continue-btn");

const nextTableBox = $t("table-box-next");
const nowTableBox = $t("table-box-now");
const nextTableTab = $t("table-tab-next");
const nowTableTab = $t("table-tab-now");

const rollResult = $t('roll-result');

const rollCalc = $t("roll-calc");
const rollResultText = $t("roll-result-text");

const nowTable = $t("table-box-now");

const ball = $t("ball");

const trait_map = {
  "P+": "Power Hitter",
  "P++": "Elite Power Hitter",
  "C+": "Contact Hitter",
  "S+": "Speedy Runner",
  "D+": "Great Defender",
  "T+": "Tough Player",
  "P-": "Weak Hitter",
  "P--": "Extra Weak Hitter",
  "C-": "Free Swinger",
  "S-": "Slow Runner",
  "D-": "Poor Defender",
  "K+": "Strikeout Artist",
  "GB+": "Ground Ball Machine",
  "CN+": "Control Pitcher",
  "ST+": "Great Stamina",
  "CN-": "Wild"
}

const pd_map = {
  0: "-D20",
  1: "-D12",
  2: "-D8",
  3: "-D4",
  4: "D4",
  5: "D8",
  6: "D12",
  7: "D20"
}

const visible_map = {
  "swing:roll": [mainRollBtn],
  "swing:outcome": [rollCalc, continueBtn]
}

const roll_text_map = {
  swing: "SWING",
  hit: "HIT ROLL",
  def: "DEFENSE ROLL",
  steal: "STEAL",
  oddity: "EVENT",
  injury: "INJURY",
  endAB: "NEXT BATTER",
  critHit: "CRIT HIT ROLL",
  error: "OUTCOME ROLL"
}

const outcome_map = {
  swing: (roll) => processSwingOutcome(roll),
  critHit: (roll) => processHitOutcome(roll),
  hit: (roll) => processHitOutcome(roll),
  def: (roll) => processDefOutcome(roll),
  error: (roll) => processErrorResult(roll)
}

let activeTransitions = 0;
let chooseHit;


//=============================
// RENDERERS
//=============================
/*let homeTeam = G.thisTeam;
let awayTeam = G.game.opponent;
let battingTeam = G.thisTeam;
let fieldingTeam = G.game.opponent;
*/

export function initBoard() {
  
  //Buttons
  //-------------------
  // DOM SETUP
  //-------------------
  //----- RESIZING OBSERVER FOR DICE BOX 
  const ro = new ResizeObserver(entries => {
    for (const entry of entries) {
      const width = entry.contentRect.width;
      const height = entry.contentRect.height;
      runnerLayer.style.setProperty('--runner-scale', width / 100);
    }
  });
  ro.observe(runnerLayer);
  
  on(hrButton, "click", () => console.log(G));
  on($t("3b-btn"), "click", () => {
    moveFielders();
  })
  on($t("2b-btn"), "click", () => {
    G.game.runners[0].el.remove();
  })
  
  store.on("runner:out", (rloc) => {
    console.log(rloc);
  })
  
  
  on(mainRollBtn, 'click', () => {
    box.clear();
    if (G.game.process === "endAB") {
      nextBatter();
      return;
    }
    box.start_throw(() => {
      hide([...$a("roll-el")]);
      
      // hide(rollCalc);
      //  hide(rollResultText);
      if (G.game.process === "swing") {
        //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
        //const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
        const d100 = Math.floor(batter.tempBT / 10);
        const d10 = batter.tempBT - (d100 * 10) - 3
        return [d100, d10, 1];
      } else if (G.game.process === "def") {
        nextTableTab.click();
        //return [12];
      } else {
        nextTableTab.click();
        return [6];
      }
      
    }, (notation) => outcome_map[G.game.process](notation.result));
  });
  
  on(nextTableTab, 'click', () => {
    hide(nowTableBox);
    nowTableTab.classList.add("inactive");
    show(nextTableBox);
    nextTableTab.classList.remove("inactive");
  });
  
  on(nowTableTab, 'click', () => {
    hide(nextTableBox);
    nextTableTab.classList.add("inactive");
    show(nowTableBox);
    nowTableTab.classList.remove("inactive");
  });
  
  
  //RUNNER EVENT LISTENERS
  on(runnerLayer, "transitionend", (event) => {
    activeTransitions--;
    const runner = G.game.runners.find((r) => r.player.personId === event.target.dataset.pid);
    if (activeTransitions === 0) {
      mainRollBtn.textContent = "Next Batter"
      show(mainRollBtn);
    }
    if (event.target.dataset.location >= "4") {
      runScored(runner);
      notifyBox.close();
      notifyBox.show(`${runner.player.first[0]}. ${runner.player.last} scores!`.toUpperCase(), 3500);
    }
  });
  
  on(runnerLayer, "transitionstart", (event) => {
    hide(mainRollBtn);
    activeTransitions++;
  })
  
  on(pitcherSurface, "click", (event) => {
    const stat = event.target.closest('.popup');
    if (!stat) return;
    console.log(stat.getBoundingClientRect());
  })
  
  
  //Subscribers
  store.on("process:changed", () => {
    renderBoard();
  })
  
  store.on("run:scored", () => {
    renderScorebug();
  })
  
  
  //Start Game (temp)
  batterUp();
}



function renderRoller() {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  
  //mainRollBtn.textContent = roll_text_map[`${G.game.process}`];
  renderRoll();
  if (G.game.process !== "swing") {
    renderOutcome();
  } else {
    hide([...$a("roll-el")]);
    mainRollBtn.textContent = "SWING";
    show(mainRollBtn);
  }
  
  $t("roll-surface").style.backgroundImage = `linear-gradient(90deg,oklch(from ${homeTeam.td} calc(l - 0.12) c h / 0.75),oklch(from ${homeTeam.td} calc(l - 0.12) c h / 0.75)),url("public/assets/logos/${homeTeam.tpLogo}.svg"), url("public/assets/felt.jpeg")`;
}



function renderRoll() {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  //const pitcher = fieldTeam.lineup.pitcher;
  show($t("main-roll-btn"));
  switch (G.game.process) {
    case "swing":
      box.setDice(`1d100+1d10+1${pitcher.tempPD.toLowerCase()}`);
      box.setPalettes([batTeam.uni, batTeam.uni, fieldTeam.uni]);
      break;
    case "critHit":
    case "hit":
      box.setDice(`1d20`);
      box.setPalettes([batTeam.uni]);
      break;
    case "def":
    case "error":
      box.setDice(`1d12`);
      box.setPalettes([fieldTeam.uni]);
      break;
    case "steal":
      box.setDice(`1d8`);
      box.setPalettes([batTeam.uni]);
      break;
    default:
      box.setDice(`1d20`);
      box.setPalettes([batTeam.uni]);
      break;
  }
}



function renderOutcome() {
 // const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  //const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  const roll = G.game.roll;
  
  
  //GET THE TABLE AND RESULT ROW 
  const resultTable = calculateTable[G.game.lastProcess]();
  const resultRow = resultTable.find(res => res.min <= G.game.result & res.max >= G.game.result);
  //SHOW CALCULATION FOR SWING ROLL
  if (G.game.lastProcess === "swing") {
    rollCalc.textContent = `MSS: ${roll[0]} + ${roll[1]} ${fieldTeam.lineup.pitcher.tempPdValue>3 ? "+" : "-"} ${roll[2]} = ${G.game.result}`;
    show(rollCalc);
  } else {
    hide(rollCalc);
  }
  
  //MAIN RESULT TEXT ON ROLLER
  if (G.game.process === "def") {
    rollResultText.textContent = `Hit to ${resultRow.def} (${resultRow.outcome})`;
  } else if (G.game.process === "error") {
    rollResultText.textContent = `CLOSE PLAY TO  ${G.game.fielder.fieldPos}`;
    setTimeout(() => { notifyBox.show(`${batter.first[0]}. ${batter.last} hits it to ${G.game.fielder.first[0]}. ${G.game.fielder.last} at ${G.game.fielder.fieldPos}...`, 4000) }, 1000);
  } else {
    rollResultText.textContent = resultRow.outcome.toUpperCase();
  }
  show(rollResultText);
  show(rollResult);
  
  //Roll Button 
  mainRollBtn.textContent = roll_text_map[G.game.process];
  show(mainRollBtn);
  
  //Ball animation 
  
  if (G.game.lastProcess !== "error") {
    resetBall();
  }
  if (G.game.process === "endAB") {
    if (G.game.outcome === "out" || G.game.outcome === "sac") {
      animateHit(positions[G.game.fielder.fieldPos].x, positions[G.game.fielder.fieldPos].y, positionHitTypes[G.game.fielder.fieldPos].find(h => h.p >= Math.random()));
      /*ballAnim.finished.then(() => {
        setTimeout(() => { animateHit(positions["1B"].x, positions["1B"].y, "L") }, 250);
      })*/
    } else if (G.game.outcome === "errorOut") {
      animateThrow(1, true);
    } else if (G.game.outcome === "error") {
      animateHit(125, 50, "L");
      
    } else if (G.game.outcome !== "walk" && G.game.outcome !== "error") {
      chooseHit = hitList[resultRow.stat][G.game.fielder.fieldPos ? G.game.fielder.fieldPos : "x"].find(h => h.p >= Math.random());
      const hitCoords = hitLocations[chooseHit.hitLoc];
      setTimeout(() => { notifyBox.show(`${hits[resultRow.stat].text.toUpperCase()} ON A ${HIT_TYPES[chooseHit.hitType].caption.toUpperCase() } ${hitLocations[chooseHit.hitLoc].caption.toUpperCase() }`, 4000) }, 1000);
      animateHit(hitCoords.x, hitCoords.y, chooseHit.hitType);
    }
  }
  else if (G.game.process === "error") {
    chooseHit = hitList["1B"][G.game.fielder.fieldPos].find(h => h.p >= Math.random());
    console.log(chooseHit);
    const hitLoc = hitLocations[chooseHit.hitLoc];
    animateHit(hitLoc.x, hitLoc.y, chooseHit.hitType);
    const fielderEl = $t(`field-${G.game.fielder.fieldPos}`);
    fielderEl.style.left=`${hitLoc.x}%`;
    fielderEl.style.top=`${hitLoc.y}%`;
  }
  ball.classList.remove("hidden");
}



function renderBatter() {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  //const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  //const pitcher = fieldTeam.lineup.pitcher;
  
  buildBatterSkill(batter);
  $t("batter-last").textContent = batter.last;
  $t("batter-first").textContent = batter.first;
  $t("bat-logo").src = `public/assets/logos/${batTeam.tpLogo}.svg`;
  $t("batter-num").textContent = `#${batter.num}`;
  $t("batter-pos").textContent = batter.fieldPos;
  $t("batter-hand").textContent = batter.hand;
  $t("bt-value").textContent = batter.tempBT;
  $t("obt-value").textContent = batter.tempOBT;
  $t("bt-old").textContent = batter.BT === batter.tempBT ? "" : batter.BT;
  $t("obt-old").textContent = batter.OBT === batter.tempOBT ? "" : batter.OBT;
  $t("batter-traits").replaceChildren();
  batter.traitsLong.forEach((tr) => {
    const trait = $n("div", "stat-trait", $t("batter-traits"));
    trait.textContent = [tr];
  });
}



function renderBoardLineup() {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  for (let i = 1; i <= 9; i++) {
    const lineupEl = document.querySelector(`.board-lineup-name[data-order="${i}"]`);
    lineupEl.textContent = `${batTeam.lineup.order[i - 1].last} • ${batTeam.lineup.order[i - 1].hand}`;
    if (batTeam.currentBatterIndex === (i - 1)) {
      lineupEl.classList.add("active");
    } else {
      lineupEl.classList.remove("active");
    }
  }
}



function renderResultTable(result = null) {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  //const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  //const pitcher = fieldTeam.lineup.pitcher;
  
  function updateTables(nowTabName, nowTabTable, nextTabName = null, nextTabTable = null) {
    $t('table-box-now').replaceChildren(nowTabTable);
    $t('table-box-now').classList.remove("hidden");
    $t("table-tab-now").textContent = nowTabName;
    $t("table-tab-now").classList.remove("inactive", "hidden");
    
    $t('table-box-next').classList.add("hidden");
    $t("table-tab-next").classList.add("inactive", "hidden");
    
    if (nextTabTable && nextTabName) {
      $t('table-box-next').replaceChildren(nextTabTable);
      $t("table-tab-next").textContent = nextTabName;
      $t('table-tab-next').classList.remove("hidden");
    }
  }
  
  
  function highlightResult() {
    const resultRow = calculateTable[G.game.lastProcess]().findIndex(res => res.min <= G.game.result & res.max >= G.game.result);
    
    nowTable.querySelectorAll("tr")[resultRow + 1].classList.add("result");
  }
  
  
  function getNowTable() {
    switch (G.game.process) {
      case "swing":
        return [renderTable[G.game.process].label, renderTable[G.game.process].build()];
      default:
        return [renderTable[G.game.lastProcess].label, renderTable[G.game.lastProcess].build()];
    }
  }
  
  function getNextTable() {
    switch (G.game.process) {
      case "swing":
        return [];
      case "endAB":
        return [];
      default:
        return [renderTable[G.game.process].label, renderTable[G.game.process].build()];
    }
  }
  updateTables(...getNowTable(), ...getNextTable());
  if (G.game.process !== "swing") highlightResult();
}



export function renderBoard() {
  updatePeople();
  renderSideColors();
  renderScorebar();
  renderPitcher();
  renderFielders();
  renderRunners();
  renderRoller();
  renderBatter();
  renderBoardLineup();
  renderResultTable();
}






function moveFielders() {
  const fielders = $a("fielder");
  const boxWidth = parseFloat(window.getComputedStyle($t("fielders")).width);
  const speed = 6 / 42;
  const moveTo = [
  {
    left: 59.729,
    top: 55.449
  },
  {
    left: 59.156,
    top: 88.534
  },
  {
    left: 77.469,
    top: 59.456
  },
  {
    left: 50,
    top: 31.294
  },
  {
    left: 26.423,
    top: 48.237
  },
  {
    left: 24.019,
    top: 24.654
  },
  {
    left: 8.339,
    top: 12.977
  },
  {
    left: 33.748,
    top: 9.085
  },
  {
    left: 85.938,
    top: 30.836
  }, ]
  for (let i = 0; i < 9; i++) {
    
    const startLeft = parseFloat(window.getComputedStyle(fielders[i]).left) * 100 / boxWidth;
    const startTop = parseFloat(window.getComputedStyle(fielders[i]).top) * 100 / boxWidth;
    const dist = Math.sqrt((startLeft - moveTo[i].left) ** 2 + (startTop - moveTo[i].top) ** 2);
    console.log((startLeft - moveTo[i].left) ** 2);
    fielders[i].style.transition = `all ${speed * dist*(1+(Math.random()-.5)/5)}s ease-out`;
    fielders[i].style.left = `${moveTo[i].left}%`;
    fielders[i].style.top = `${moveTo[i].top}%`;
  }
}




/*
//STARTING
const leadoffCover = $t("lead-off-cover");
const scoreboardCover = $t("scoreboard-cover");
const scoreboardNextBtn = $t("scoreboard-next-btn")


// SURFACES
const batterSurface = $t("batter-surface");
const orderSurface = $t("order-surface");

//DISPLAYS
// --debug
const processMode = $t("process-mode");

// --due up
const dueUp = $t("due-up");




// --scoreboard
const scDiceCount = $t("scoreboard-dice-count");
const scRerollCount = $t("scoreboard-reroll-count");
const scModCount = $t("scoreboard-mod-count");
const scInningNum = $t("inning-num");
const scInningTop = $t("inning-top");
const scInningBottom = $t("inning-bottom");

// --inning-scoreboard
const scoreboard = $t("scoreboard-con");

// --rolling
const rollDisplay = $t('roll-display');

// --substitute
const subCover = $t("sub-cover");

// BUTTONS
// --glass buttons
const outcomeDisplay = $t('roll-outcome');
const offerReroll = $t('offer-reroll');
const offerModifier = $t('offer-modifier');
const offerPitcher = $t("offer-pitcher");
const mainRollBtn = $t("main-roll-btn");
const outButton = $t('main-out-btn');
const rollBackBtn = $t("roll-back");
const offerBases = $t("offer-bases");
const continueBtn = $t("continue-btn");

// --action bar buttons
const bbButton = $t('bb-btn');
const sacButton = $t('sac-btn');
const singleButton = $t('1b-btn');
const doubleButton = $t('2b-btn');
const tripleButton = $t('3b-btn');
const hrButton = $t('hr-btn');
const subButton = $t('sub-btn');
const coachDieButton = $t('coach-die-btn');

// --other buttons
const scheduleNav = $t('schedule-nav');
const gameBack = $t("game-back");
const rollFix = $t("roll-fix");

// COMPONENTS
// --dice input
const diceInput = $t("dice-input-border");
const diceCount = $t("dice-input-count");
const diceUp = $t("dice-up");
const diceDown = $t("dice-down");

// --dice rolling
const gameRoller = $t('gameRoller');
export const gamebox = new DICE.dice_box(gameRoller);

// --mods
const modOverlay = $t("mod-overlay");

// --baserunning
const runnerChoiceOverlay = $t("runner-choice-overlay");

// --notification
//const notifyBox = $t("notification");

// ELEMENTS
// --cards
const pitcherCard = $t("pitcher-card");
const oppCard = $t("opp-card");

export const plays = {
  "out": "Out",
  "BB": "Walk",
  "1B": "Single",
  "2B": "Double",
  "3B": "Triple",
  "HR": "Home Run",
  "SAC": "Sacrifice",
  "safe": "Safe"
}

//=============================
// LOOKUPS
//=============================

const VIEW_CONFIG = {
  "start:roll": { visible: [mainRollBtn] },
  "start:outcome": { visible: [outcomeDisplay] },
  
  "hit:roll": { visible: [mainRollBtn, outButton, diceInput] },
  "hit:outcome": { visible: [outcomeDisplay, offerReroll, offerModifier] },
  "hit:mod": { visible: [outcomeDisplay, rollBackBtn, modOverlay] },
  "hit:reroll": { visible: [mainRollBtn, rollBackBtn] },
  "hit:run": { visible: [offerBases, continueBtn] },
  "hit:sub": { visible: [subCover] },
  
  "run:roll": { visible: [mainRollBtn, rollBackBtn, diceInput] },
  "run:outcome": { visible: [outcomeDisplay, offerReroll, offerModifier] },
  "run:out": { visible: [outcomeDisplay, runnerChoiceOverlay] },
  "run:mod": { visible: [outcomeDisplay, rollBackBtn, modOverlay] },
  "run:reroll": { visible: [mainRollBtn, rollBackBtn] },
  
  "field:roll": { visible: [mainRollBtn, pitcherCard, oppCard, diceInput] },
  "field:sub": { visible: [subCover, pitcherCard, oppCard] },
  "field:outcome": { visible: [outcomeDisplay, pitcherCard, oppCard, offerPitcher] },
  "field:remove": { visible: [outcomeDisplay, pitcherCard, oppCard] },
  "field:mod": { visible: [outcomeDisplay, rollBackBtn, modOverlay, pitcherCard, oppCard] },
  "field:reroll": { visible: [mainRollBtn, rollBackBtn, pitcherCard, oppCard] },
  "field:target": { visible: [outcomeDisplay, pitcherCard, oppCard, offerPitcher, offerModifier, offerReroll] },
  
  "pitch:reroll": { visible: [mainRollBtn, rollBackBtn, pitcherCard, oppCard] },
  "pitch:mod": { visible: [outcomeDisplay, rollBackBtn, modOverlay, pitcherCard, oppCard] },
  "pitch:add": { visible: [mainRollBtn, rollBackBtn, pitcherCard, oppCard] },
  "pitch:outcome": { visible: [outcomeDisplay, pitcherCard, oppCard] },
  
  "008:roll": { visible: [mainRollBtn, outButton, diceInput] },
  "009:roll": { visible: [mainRollBtn, outButton, diceInput] },
  "009:outcome": { visible: [outcomeDisplay, offerReroll] },
  //"009:reroll": { visible: [mainRollBtn, rollBackBtn] },
  "011:roll": { visible: [mainRollBtn] },
  "012:roll": { visible: [mainRollBtn] },
  "013:roll": { visible: [mainRollBtn] },
  "015:roll": { visible: [mainRollBtn, diceInput, outButton] },
}

const ROLL_MAP = {
  "hit:roll": () => batterThrow(getBatter()),
  "hit:reroll": () => reThrow(),
  "run:roll": () => batterThrow(getBatter()),
  "run:reroll": () => reThrow(),
  "field:roll": () => opponentThrow(),
  "pitch:reroll": () => reThrow(),
  "field:reroll": () => reThrow(),
  "start:roll": () => throwLeadoff(),
  
}

const OUTCOME_MAP = {
  "hit:outcome": () => batterOutcome(),
  "hit:mod": () => modOutcome(),
  "run:outcome": () => runOutcome(),
  "run:out": () => runOut(),
  "run:mod": () => modOutcome(),
  "field:remove": () => oppOutcome(),
  "field:outcome": () => oppOutcome(),
  "pitch:outcome": () => oppOutcome(),
  "pitch:mod": () => modOutcome(),
  "field:mod": () => modOutcome(),
  "start:outcome": () => startInning()
  
}

//=============================
// STATE
//=============================

let lastPlay = "";
export let selectedDice = [];
let rollResult = [];
let newResult = [];
let totalChange = 0;
let mods = G.game.mods;
let mode = "roll";
let homeTeam = {};
let awayTeam = {};
export let oppTeam = {};
let defThrow = 0;
let pitcherRemove = false;
let batter;
let selectedRunner;

//=============================
// INITIALIZE
//=============================

export function initGame() {
  
  //-------------------
  // DOM SETUP
  //-------------------
  //----- RESIZING OBSERVER FOR DICE BOX 
  const ro = new ResizeObserver(entries => {
    for (const entry of entries) {
      const width = entry.contentRect.width;
      runnerLayer.style.setProperty('--runner-scale', width / 100);
    }
  });
  ro.observe(runnerLayer);
  
  //-------------------
  // TEAM SETUP
  //-------------------
  
  //------INITIALIZE TEAMS
  
  
  //-------------------
  // INITIAL VISIBILITIES
  //-------------------
  
  
  
  //-------------------
  // BUILD BOARD
  //-------------------
  
  
  
  on(pitcherCard, "click", () => {
    viewCard(G.lineup.pitcher);
  });
  
  
  //=====================
  // BASIC ROLLING
  //=====================
  //-------SCREEN NAV
  //CH:BUTTONS
  on(gameBack, "click", () => scheduleNav.click())
  
  //-------DICE INPUT   
  on(diceUp, "click", () => {
    diceCount.textContent++;
    updateGameButtons();
  })
  on(diceDown, "click", () => {
    diceCount.textContent--;
    updateGameButtons();
  })
  
  //-----ROLL STUFF
  on(mainRollBtn, 'click', () => {
    //action map for offense, defense, reroll
    //
    const key = `${G.game.process}:${G.game.mode}`;
    ROLL_MAP[key]?.();
  });
  
  //--------BACK BUTTON FUNCTIONS
  on(rollBackBtn, "click", () => {
    //Exit [this thing]
    //Enter (this thing)
    if (G.game.mode === "mod") {
      exitMod();
      changeMode("outcome");
    } else if (G.game.mode === "reroll") {
      exitReroll()
      changeMode("outcome");
    } else {
      if (G.game.process === "run") {
        exitRun();
      }
    }
    renderGame();
  })
  
  function exitMod() {
    const sels = $a("overlay-select-group");
    sels.forEach((sel) => {
      gamebox.apply_mod(Number(sel.dataset.id), -sel.dataset.change)
    });
    gamebox.line_up_dice({ y_fraction: 0.72 });
    modOverlay.replaceChildren();
    rollDisplay.classList.remove("mod-shift");
  }
  
  function exitReroll() {
    mainRollBtn.classList.remove("display-shift");
    rollDisplay.classList.remove("mod-shift");
    gamebox.dices.forEach(d => { gamebox.set_dice_selected(d, false) });
    selectedDice.splice(0, selectedDice.length);
  }
  
  function exitRun() {
    changeProcess("hit");
    changeMode("run")
  }
  
  function exitSteal() {
    
  }
  
  
  
  //CH:OUTCOMEBUTTONS
  //-----------ACCEPT OUTCOME  
  on(outcomeDisplay, "click", () => {
    const key = `${G.game.process}:${G.game.mode}`;
    OUTCOME_MAP[key]?.();
  });
  
  on(outButton, "click", () => {
    playerOut(getBatter());
  });
  
  on(continueBtn, "click", () => {
    changeMode("roll");
    nextBatter();
  })
  
  on(offerBases, "click", () => {
    changeProcessMode("run", "roll");
    rollBackBtn.classList.remove("display-shift");
    diceCount.textContent = 0;
    updateGameButtons();
    renderGame();
  });
  
  on(rollFix, "click", () => {
    renderGame();
    console.log("refreshed")
  })
  //-------TESTING BUTTONS
  on(bbButton, "click", () => {
    advanceRunners("BB");
  });
  
  
  on(sacButton, "click", () => {
    advanceRunners("SAC");
  });
  
  on(singleButton, "click", () => {
    advanceRunners("1B");
  });
  on(doubleButton, "click", () => {
    advanceRunners("2B");
  });
  
  on(tripleButton, "click", () => {
    //rollResult holds the originals
    //$t("notification").classList.add("showing");
    store.emit("game:started")
  });
  
  on(hrButton, "click", () => {
    console.log(G)
  });
  
  on(subButton, "click", () => {
    changeMode("sub");
    G.game.process === "hit" ? subCard(getBatter()) : subCard(G.lineup.pitcher)
  });
  
  on(coachDieButton, "click", () => {
    addCoachDie();
  });
  
  on(scoreboardNextBtn, "click", () => {
    hide(scoreboardCover);
    $t("scoreboard").remove();
    if (!G.game.inprogress) {
      endGame();
      $t("gameday-cover").classList.remove("hidden");
      $t("gameplay-content").classList.add("hidden")
      renderApp();
    }
  })
  
  //------DEFENSE BUTTONS
  
  store.on("game:startedz", () => {
    
    rollerMyTeam();
    [...$a('roll-el')].forEach(el => { hide(el); });
    mainRollBtn.classList.remove("hidden");
    show(leadoffCover);
  })
  
  
  //CH:ROLLSUBS
  store.on("game:started", () => {
    homeTeam = G.game.home === true ? G.thisTeam : teams.find(t => t.code === G.game.opponent.code);
    awayTeam = G.game.home === false ? G.thisTeam : teams.find(t => t.code === G.game.opponent.code);
    oppTeam = teams.find(t => t.code === G.game.opponent.code)
    $t("roll-surface").style.backgroundImage = `url("public/assets/logos/${homeTeam.code}.svg"), linear-gradient(90deg,oklch(from ${homeTeam.ts} calc(l - 0.12) c h),oklch(from ${homeTeam.ts} calc(l - 0.12) c h)) `;
    
    lastPlay = "";
    selectedDice = [];
    rollResult = [];
    newResult = [];
    totalChange = 0;
    mods = G.game.mods;
    mode = "roll";
    defThrow = 0;
    pitcherRemove = false;
    
    diceCount.textContent = 0;
    addBatter();
    //firstBatter(getBatter());
    addOrder();
    addPitcher();
    initMods();
    initReroll();
    initOpp();
    initPitcher();
    
    if (G.game.atBat) {
      startOffHalf();
    } else {
      startDefHalf();
    }
    renderGame();
  })
  
  store.on("process:changed", () => {
    renderGame();
  });
  
  store.on("mode:changed", () => {
    renderGame();
  })
  //----------ROLL OUTCOME SUBSCRIBER
  store.on("offense:rolled", () => {
    (G.game.rerolls > 0) ? enable(offerReroll): disable(offerReroll);
    (G.game.mods > 0) ? enable(offerModifier): disable(offerModifier);
    scDiceCount.classList.remove("bat-coach");
    diceCount.classList.remove("bat-coach");
    renderGame();
  })
  
  store.on("defense:rolled", () => {
    renderGame();
    G.game.pitchesLeft > 0 ? enable(offerPitcher) : disable(offerPitcher)
    //show(offerPitcher)
  })
  
  store.on("coachDie:added", () => {
    scDiceCount.classList.add("bat-coach");
    diceCount.classList.add("bat-coach");
    renderGame();
  })
  
  //=======================
  // BASIC OUTCOME SUBSCRIBERS
  //=======================
  //CH:BATRUNMOVE
  
  store.on("player:out", (outplayer) => {
    if (outplayer === getBatter()) { notify("Batter Out") }
    renderGame();
  });
  
  store.on("batter:changed", () => {
    const bCard = batterSurface.querySelector(".lineup-card");
    const oCard = orderSurface.querySelector(".lineup-card");
    const transition = document.startViewTransition(() => {
      orderSurface.append(bCard);
      batterSurface.append(oCard);
    });
    diceCount.textContent = 0;
    renderGame();
  });
  
  store.on("runners:advanced", ({ lastPlay }) => {
    if (lastPlay !== "SAC") {
      renderGame()
    };
  })
  
  //===================
  // GAME FLOW SUBSCRIBERS/HANDLERS
  //===================
  //CH:INNINGCHANGE
  
  store.on("inning:offense", () => {
    rollerMyTeam();
    diceCount.textContent = 0;
    gamebox.clear();
    renderGame();
  });
  
  store.on("inning:defense", () => {
    defenseHalf();
  });
  
  store.on("half:end", (result) => {
    scoreboardCover.prepend(scoreboardTable(homeTeam, awayTeam));
    show(scoreboardCover);
  });
  
  store.on("game:finished", (win) => {
    scoreboardCover.prepend(scoreboardTable(homeTeam, awayTeam));
    scoreboardCover.append(`${G.thisTeam.name} ${win ? "WIN!" : "LOSE"} `)
    show(scoreboardCover);
  })
  
  store.on("pitcher:sub", () => {
    addPitcher();
  })
  
  store.on("batter:sub", () => {
    addBatter();
  })
  
  //just updates the scoreboard for now, need end of game win logic for walk-offs
  store.on("run:scored", () => renderGame())
  
  //==============================
  // ROLL CHANGES
  //==============================
  
  //--------------------
  // REROLL
  //--------------------
  //CH:REROLL
  
  
  on(offerReroll, "click", () => {
    selectedDice = [];
    changeMode("reroll");
    rerollScreen();
  })
  
  //--------------------
  // MODIFY
  //--------------------
  //CH:MODIFY
  // #region MODIFY
  on(offerModifier, "click", () => {
    changeMode("mod");
    modScreen(rollResult);
  })
  // #endregion
  
  G.game.mode = "roll";
  //renderGame();
}

//======================
//======================
//
// Start new game
//
//======================
//======================

export function newGame() {
  
}

//======================
//======================
//
// Render game
//
//======================
//======================


export function renderGame() {
  processMode.textContent = `${G.game.process}:${G.game.mode}`;
  renderScorebug();
  renderScoreboard();
  updateGameButtons();
  renderRunners();
  renderRoller();
}

function renderScorebug() {
  
}

function renderScoreboard() {
  scDiceCount.textContent = G.game.dice;
  scRerollCount.textContent = G.game.rerolls;
  scModCount.textContent = G.game.mods;
  scInningNum.textContent = G.game.inning;
  G.game.half === 1 ? scInningTop.classList.remove("hidden") : scInningTop.classList.add("hidden")
  
  G.game.half === 1 ? scInningBottom.classList.add("hidden") : scInningBottom.classList.remove("hidden")
  
  
  if (G.game.atBat) {
    hide(pitcherCard, oppCard);
  } else {
    show(pitcherCard, oppCard);
  }
}



function renderRoller() {
  //Eddie Campbell just rolls, only looks strange. 
  // if (G.game.process === "hit" && getBatter().condition !== "roll" && getBatter().id!=="015") {
  const keySpecial = `${ getBatter().id }:${G.game.mode}`;
  const keyDefault = `${G.game.process}:${G.game.mode}`;
  // }
  let config;
  if (G.game.atBat) {
    config = VIEW_CONFIG[keySpecial] ?? VIEW_CONFIG[keyDefault];
    
  } else {
    config = VIEW_CONFIG[keyDefault];
  }
  [...$a('roll-el')].forEach(el => {
    config.visible.includes(el) ? show(el) : hide(el);
  });
  
  if (G.game.must && (G.game.process === "field" || G.game.process === "pitch") && G.game.mode === "outcome") {
    show([offerReroll, offerModifier]);
    enable(offerReroll);
    enable(offerModifier);
    outcomeDisplay.disabled = !hasSet(G.game.currentRoll, G.game.must);
  }
  
  outcomeDisplay.textContent = (G.game.atBat && !outcomeDisplay.classList.contains("hidden")) ? plays[G.game.currentOutcome].toUpperCase() : `${G.game.currentOutcome} RUNS`;
  
}


export function updateGameButtons() {
  if (G.game.atBat) {
    if (getBatter().id === "008") {
      diceCount.textContent = 3;
      disable(diceUp);
      disable(diceDown);
    } else {
      diceCount.textContent < G.game.dice ? diceUp.disabled = false : diceUp.disabled = true;
      diceCount.textContent > 0 ? diceDown.disabled = false : diceDown.disabled = true;
    }
    
    //if (getBatter().condition==="auto") hide(outButton);
  } else {
    //Rolling for opponent
    let oppDiceCount = Number(G.game.opponent.dice.split("d")[0]);
    
    if (G.game.opponent.result.test === "placeRoll") {
      diceCount.textContent < oppDiceCount ? diceUp.disabled = false : diceUp.disabled = true;
      diceCount.textContent > 0 ? diceDown.disabled = false : diceDown.disabled = true;
    } else {
      diceUp.disabled = true;
      diceDown.disabled = true;
      diceCount.textContent = oppDiceCount;
    }
  }
  
  subButton.disabled = ((G.game.process !== "hit" && G.game.process !== "field") || G.game.mode !== "roll");
  coachDieButton.disabled = (G.game.batCoachUsed || !G.game.atBat || G.game.mode !== "roll");
  outcomeDisplay.disabled = (G.game.pitchAdd && selectedDice.length < 1) ? true : false;
  updateRollButton();
}

function updateRollButton() {
  //Check for special batter conditions
  if (G.game.atBat) {
    mainRollBtn.textContent = getBatter().rollText ?? "Roll";
    if (diceInput.classList.contains("hidden") || diceCount.textContent < 1) {
      mainRollBtn.disabled = false;
    }
  }
  
  //Curtis Garcia
  if (getBatter().id === "011" && G.game.process === "hit") {
    const runnerCount = G.game.runners.length - 1;
    if (G.game.runners.find(r => r.location === 1)) {
      mainRollBtn.textContent = `+${runnerCount}D, Out`
    } else { mainRollBtn.textContent = `+${runnerCount}D, Walk` };
    mainRollBtn.disabled = false;
  }
  
  if (G.game.process === "field") {
    mainRollBtn.textContent = "Roll"
  }
  
}


//===============
// ROLL FUNCTIONS
//========++++++=
function batterThrow(batter) {
  
  //Default throw actions
  function defaultThrow() {
    gamebox.setDice(`${Number(diceCount.textContent)}d6`);
    gamebox.start_throw(
      () => hide([diceInput, ...[...$a("main-roll")]]),
      (notation) => {
        if (G.game.process === "hit") {
          if (batter.condition === "roll" || batter.condition == "sp-ec" || batter.condition == "sp-kw") endOffenseRoll(notation.result);
        } else if (G.game.process === "run") {
          endOffenseRoll(notation.result);
        }
      }
    )
  }
  //Special throw actions
  
  
  //Check for special cases by batter and fall back to the default.
  specialBatterThrow[batter.id] ? specialBatterThrow[batter.id]() : defaultThrow();
}


function reThrow() {
  //batter = getBatter();
  mainRollBtn.classList.remove("display-shift");
  rollDisplay.classList.remove("mod-shift");
  
  gamebox.reroll(selectedDice, () => hide([diceInput, ...[...$a("main-roll")]]),
    (notation) => {
      if (G.game.process === "hit") {
        //if (batter.condition === "roll" || batter.condition == "sp-kw") 
        endOffenseRoll(notation.result);
      } else if (G.game.process === "run") {
        // if (batter.condition === "roll") 
        endOffenseRoll(notation.result);
      } else if (G.game.process === "pitch") {
        fatiguePitcher();
        endDefenseRoll(notation.result);
      } else if (G.game.process === "field") {
        endDefenseRoll(notation.result);
      }
      selectedDice = [];
    }
  );
}

function throwLeadoff() {
  gamebox.setDice("1d10");
  gamebox.start_throw(() => hide([...$a("main-roll")]), (notation) => {
    setLeadoff(Math.max(notation.result[0], 2) - 2);
    showDueUp();
    //outcomeDisplay.textContent = "PLAY BALL";
    //show(outcomeDisplay)
  });
}

//================
// OUTCOME FUNCTIONS
//================

function batterOutcome() {
  changeMode("roll");
  diceCount.textContent = 0;
  if (G.game.currentOutcome === "out") {
    getBatter().id === "015" ? allRunnersOut() : playerOut(getBatter());
  } else {
    advanceRunners(G.game.currentOutcome);
  }
  gamebox.clear();
  renderGame();
}

function modOutcome() {
  rollDisplay.classList.remove("mod-shift");
  applyMods(getBatter(), modResult, modsUsed);
  changeMode("outcome");
  gamebox.line_up_dice({ y_fraction: 0.72 });
}

function runOutcome() {
  diceCount.textContent = 0;
  if (G.game.currentOutcome === "out") {
    changeMode("out");
    renderRunnerChoice();
  } else {
    changeMode("roll");
    advanceRunners("extraBases");
  }
  gamebox.clear();
  renderGame();
}

function oppOutcome() {
  if (G.game.mode === "remove") {
    endDefHalf(remainingPlay);
  } else if (G.game.mode === "mod") {
    rollDisplay.classList.remove("mod-shift");
    gamebox.line_up_dice({ y_fraction: 0.72 });
    endDefHalf(getOpponentOutcome(modResult))
  } else {
    endDefHalf(G.game.currentOutcome)
  }
  notifyBox.close();
  gamebox.clear();
}

function startInning() {
  hide(leadoffCover);
  gamebox.clear();
  store.emit("game:started");
}

function renderRunnerChoice() {
  runnerChoiceOverlay.replaceChildren();
  for (let i = 0; i < G.game.runners.length - 1; i++) {
    const runnerChoice = $n("div", "runner-choice", runnerChoiceOverlay);
    runnerChoice.textContent = G.game.runners[i].player.number;
    on(runnerChoice, "click", () => {
      $a("runner-choice").forEach(rc => { rc.classList.remove("chosen") });
      runnerChoice.classList.add("chosen");
      selectedRunner = G.game.runners[i].player;
      outcomeDisplay.textContent = `#${selectedRunner.number} Out`;
    });
  }
}

function runOut() {
  playerOut(selectedRunner);
}

//=============================
// CARD LAYOUT FUNCTIONS
//=============================

function addBatter() {
  batter = getBatter();
  batterSurface.replaceChildren();
  const batterCard = $n("div", ["lineup-card", "card"], batterSurface);
  batterCard.dataset.pid = batter.id
  batterCard.style.viewTransitionName = `lc-${G.game.currentBatterIndex}`;
  batterCard.append(buildCard(batter));
  on(batterCard, "click", () => {
    viewCard(batter)
  })
}

function addOrder() {
  orderSurface.replaceChildren();
  for (let i = 1; i < 9; i++) {
    const orderNum = G.game.currentBatterIndex + i > 8 ? G.game.currentBatterIndex + i - 9 : G.game.currentBatterIndex + i;
    const orderCard = $n("div", ["lineup-card", "card"], orderSurface);
    orderCard.dataset.pid = G.lineup.order[orderNum].id;
    orderCard.style.viewTransitionName = `lc-${orderNum}`;
    orderCard.append(buildCard(G.lineup.order[orderNum]));
    on(orderCard, "click", () => {
      viewCard(G.lineup.order[orderNum]);
    });
  }
}

function addPitcher() {
  pitcherCard.replaceChildren();
  pitcherCard.append(buildCard(G.lineup.pitcher));
}

function getBatter() {
  return G.lineup.order[G.game.currentBatterIndex]
}

const hasSet = (array, must) => {
  const counts = {};
  for (const item of array) {
    counts[item] = (counts[item] || 0) + 1;
    if (counts[item] === must) return true; // Found X identical items!
  }
  return false;
};

function rollerMyTeam() {
  let uni = evergreenJerseys[G.thisTeam.league][G.thisTeam.code][G.thisTeam.uni];
  DICE.set_color('dice', uni.jersey);
  DICE.set_color('label', uni.text);
  DICE.set_color('stripe', uni.stripe ||= uni.jersey);
  DICE.set_color('outline', uni.outline ||= uni.jersey);
  diceInput.querySelector(".die-box").classList.remove("opp-die");
  $t("roll-surface").style.backgroundImage = `url("public/assets/logos/${G.thisTeam.code}.svg"), linear-gradient(90deg,oklch(from ${G.thisTeam.ts} calc(l - 0.12) c h),oklch(from ${G.thisTeam.ts} calc(l - 0.12) c h)) `;
}

function showDueUp() {
  console.log("shown")
  for (let i = 0; i < 3; i++) {
    const orderNum = G.game.currentBatterIndex + i > 8 ? G.game.currentBatterIndex + i - 8 : G.game.currentBatterIndex + i;
    const playerBar = buildBar(G.lineup.order[orderNum]);
    playerBar.querySelector(".lineup-buttons").classList.add("hidden");
    dueUp.append(playerBar);
  }
  const startInningBtn = $n("button", ["btn", "btn-team", "btn-pulse"], dueUp);
  startInningBtn.textContent = "START INNING";
  on(startInningBtn, "click", () => {
    startInning();
    hide(dueUp);
    $t("roll-surface").style.zIndex = 0;
    dueUp.replaceChildren();
  });
  show(dueUp);
}
*/
import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox } from '../util.js'
//import { modal } from '../main.js'
import { G } from '../model/game.js'
import { valueFromHit, hitFromValue, hits, positions, defaultSwingTable, defaultHitTable, defaultCritHitTable, defaultDefenseTable, defaultErrorTable, defaultOutTable } from '../model/tables.js'
import {getFielderByPosition, getRunnerByLocation } from './game.js';

export const calculateTable = {
  swing: () => calculateSwingTable(),
  critHit: () => calculateCritHitTable(),
  hit: () => calculateHitTable(),
  def: () => calculateDefenseTable(),
  close: () => calculateErrorTable(),
  out: (pitcher, outcome) => calculateOutTable(pitcher, outcome)
}

export function calculateSwingTable() {
  const swingTable = structuredClone(defaultSwingTable);
  const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  const runnerOnFirst = getRunnerByLocation(1) !== undefined;
  const runnerOnLeft = (getRunnerByLocation(2) !== undefined || getRunnerByLocation(3) !== undefined);
  const anyOn = (runnerOnFirst || runnerOnLeft);
  
 
  
  swingTable[3].max = batter.tempBT;
  swingTable[4].min = batter.tempBT + 1;
  swingTable[4].max = batter.tempOBT;
  swingTable[5].min = batter.tempOBT + 1;
  swingTable[5].max = batter.tempOBT + 5;
  swingTable[6].min = batter.tempOBT + 6;
  
  if (!anyOn) {
    swingTable[8].min = batter.tempOBT + 6;
    swingTable.splice(6,2);
  } else if (!runnerOnFirst) {
    swingTable[8].min = 50;
    swingTable.splice(7,1);
  }
  
  //remove sacrifice if nobody on base: out
  //remove fc if nobody on base: out
  //fc is sacrifice if runners on 2nd or 3rd but not 1st
  
  
  
  return swingTable;
}



export function calculateCritHitTable() {
  const critHitTable = structuredClone(defaultCritHitTable);
  const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  
  const pwrAdd = batter.P === "P++" ? 2 : batter.P === "P+" ? 1 : null;
  
  if (pwrAdd) {
    critHitTable.forEach((row) => {
      row.min = row.min === 1 ? 1 : row.min -= pwrAdd;
      row.max = row.max === 20 ? 20 : row.max -= pwrAdd;
    });
  }
  
  if (batter.S === "S+") {
    critHitTable.splice(0, 0, { min: 1, max: 1, def: "", runAdvance: 3, stat: "3B", outcome: "Triple", code: "endAB" });
    critHitTable.splice(1, 0, { min: 2, max: 2, def: "", runAdvance: 3, stat: "HR", outcome: "In-Park HR", code: "endAB" });
    critHitTable[2].min = 3;
  }
  return critHitTable;
}

export function calculateHitTable() {
  const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  const hitTable = structuredClone(defaultHitTable);
  const pwrMap = {
    "P++": 2,
    "P+": 1,
    "P-": -1,
    "P--": -2,
    "": 0
  }
  const pwrAdd = pwrMap[batter.P];
  
  if (pwrAdd) {
    hitTable.forEach((row) => {
      row.min -= pwrAdd;
      row.max -= pwrAdd;
    });
    hitTable.splice(0, hitTable.length, ...hitTable.filter((row) => row.max >= 1 && row.min <= 20));
    hitTable[0].min = 1;
    hitTable[hitTable.length - 1].max = 20;
  }
  
  if (batter.S === "S+" || batter.C === "C+") {
    const speedRows = [
      { min: 1, max: 1, def: "", runAdvance: 2, stat: "2B", outcome: "Double", code: "endAB" },
      { min: 2, max: 2, def: "", runAdvance: 3, stat: "3B", outcome: "Triple", code: "endAB" }
    ];
    const contactRow = { min: 1, max: 2, def: "", runAdvance: 2, stat: "2B", outcome: "Double", code: "endAB" }
    
    const firstRowToKeep = hitTable.findIndex((row) => row.max >= 3);
    hitTable[firstRowToKeep].min = 3;
    if (batter.S === "S+") {
      hitTable.splice(0, firstRowToKeep, ...speedRows)
    } else {
      hitTable.splice(0, firstRowToKeep, contactRow)
    }
  }
  return hitTable
}

export function calculateDefenseTable() {
  
  const fielder = G.game.fielder;
  const stat = G.game.lastStat;
  const runAdvance = G.game.runAdvance;
  const defenseTable = structuredClone(defaultDefenseTable);
  const defAdd = fielder.D === "D+" ? 1 : fielder.D === "D-" ? -1 : 0;
  defenseTable[0].stat = stat;
  defenseTable[0].outcome = `E${positions[fielder.fieldPos].num} ${hits[stat].text} (Run+${runAdvance+1})`;
  defenseTable[0].runAdvance = runAdvance + 1;
  
  defenseTable[1].stat = stat;
  const runDif1 = runAdvance !== hits[stat].runnerBases ? ` (Runners +${runAdvance})` : "";
  defenseTable[1].outcome = `${hits[stat].text}${runDif1}`
  defenseTable[1].runAdvance = runAdvance;
  
  defenseTable[2].stat = valueFromHit[stat] === 1 ? stat : hitFromValue[valueFromHit[stat] - 1];
  defenseTable[2].runAdvance = runAdvance === 1 ? 1 : runAdvance - 1;
  const runDif2 = defenseTable[2].runAdvance !== hits[defenseTable[2].stat].runnerBases ? ` (Runners +${defenseTable[2].runAdvance})` : "";
  defenseTable[2].outcome = `${hits[defenseTable[2].stat].text}${runDif2}`;
  
  if (defAdd) {
    defenseTable.forEach((row) => {
      row.min -= defAdd;
      row.max -= defAdd;
    });
    defenseTable.splice(0, defenseTable.length, ...defenseTable.filter((row) => row.max >= 1 && row.min <= 12));
    defenseTable[0].min = 1;
    defenseTable[defenseTable.length - 1].max = 12;
  }
  return defenseTable
}

export function calculateErrorTable() {
  const fielder = G.game.fielder
  const errorTable = structuredClone(defaultErrorTable);
  const defAdd = fielder.D === "D+" ? 1 : fielder.D === "D-" ? -1 : 0;
  
  if (defAdd) {
    errorTable.forEach((row) => {
      row.min -= defAdd;
      row.max -= defAdd;
    });
    errorTable[0].min = 1;
    errorTable[errorTable.length - 1].max = 12;
  }
  return errorTable
}

export function calculateOutTable(pitcher, outcome) {
  const outTable = structuredClone(defaultOutTable);
  
  //pitcher.GB = "GB+"
  
  if (outcome === "sac" || outcome === "fc" || outcome === "close") {
    outTable["0"] = { def: "SS", outcome: "Out", code: "endAB", stat: "" };
    outTable["1"] = { def: "SS", outcome: "Out", code: "endAB", stat: "" };
    outTable["2"] = { def: "2B", outcome: "Out", code: "endAB", stat: "" };
  } else {
    if (pitcher.K === "K+") {
      outTable["3"] = { digit: 1, def: "", outcome: "Strikeout - ꓘ", code: "endAB", stat: "ꓘ" };
    }
  }
  if (pitcher.GB === "GB+" && getRunnerByLocation(1)) {
    outTable["2"] = { def: "SS", outcome: "Out", code: "endAB", stat: "GIDP" };
  }
  return outTable;
}

export const errorPositions = {
  "0": "SS",
  "1": "SS",
  "2": "2B",
  "3": "1B",
  "4": "2B",
  "5": "3B",
  "6": "SS",
  "7": "LF",
  "8": "CF",
  "9": "RF"
}

function getTeams() {
  const homeTeam = G.game.home ? G.thisTeam : G.game.opponent;
  const awayTeam = G.game.home ? G.game.opponent : G.thisTeam;
  const fieldTeam = ((G.game.home && G.game.half === 1) || (G.game.away && G.game.half === 2)) ? G.thisTeam : G.game.opponent;
  const batTeam = fieldTeam === G.thisTeam ? G.game.opponent : G.thisTeam;
  return [homeTeam, awayTeam, fieldTeam, batTeam]
}
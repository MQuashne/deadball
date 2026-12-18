import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox } from '../util.js'
//import { modal } from '../main.js'
import { G } from '../model/game.js'
import { calculateSwingTable, calculateCritHitTable, calculateTable } from '../actions/tables.js'



function fragmentFromString(htmlString) {
  const template = document.createElement('template');
  template.innerHTML = htmlString;
  return template.content; // This is a DocumentFragment
}



export const renderTable = {
  swing: {
    build: () => renderSwingTable(),
    label: "Swing"
  },
  critHit: {
    build: () => renderHitTable("critHit"),
    label: "Crit Hit"
  },
  hit: {
    build: () => renderHitTable("hit"),
    label: "Hit"
  },
  def: {
    build: () => renderDefenseTable(),
    label: "Defense"
  },
  close: {
    build: () => renderErrorTable(),
    label: "Close"
  }
}

export function renderSwingTable() {
  const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  const tableFragment = fragmentFromString(`<table id="swing-table" class="result-table"><th class="roll-col">Roll</th><th class="result-col">Result</th></table>`);
  
  //const swingTable = calculateSwingTable(batter);
  const swingTable = G.game.swingTable//calculateTable["swing"]()
  const swingTableHtml = tableFragment.querySelector("table");
  swingTableHtml.querySelector(".roll-col").textContent = "MSS";
  swingTable.forEach((res, index) => {
    const newRow = $n("tr", "", swingTableHtml)
    const rollCell = $n("td", "roll-col", newRow);
    const roll = (() => {
      switch (index) {
        case 0:
          return "<1";
        case 10:
          return "100+";
        default:
          return `${res.min}${res.max-res.min>0 ? `-${res.max}` : ""}`;
      }
    });
    rollCell.textContent = roll();
    const outcomeCell = $n("td", "", newRow);
    outcomeCell.textContent = res.outcome;
  });

  return swingTableHtml;
}



export function renderHitTable(table) {
  const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  const tableFragment = fragmentFromString(`<table id="swing-table" class="result-table"><th class="roll-col">Roll</th><th class="result-col">Result</th></table>`);
  
  const critHitTable = calculateTable[table]();
  const critHitTableHtml = tableFragment.querySelector("table");
  
  critHitTable.forEach((res, index) => {
    const newRow = $n("tr", "", critHitTableHtml)
    const rollCell = $n("td", "roll-col", newRow);
    const roll = `${res.min}${res.max-res.min>0 ? `-${res.max}` : ""}`;
    rollCell.textContent = roll;
    const outcomeCell = $n("td", "", newRow);
    const runnerAdvance = ((res.stat === "1B" && res.runAdvance > 1) || (res.stat === "2B" && res.runAdvance > 2)) ? ` (Runners +${res.runAdvance})` : "";
    const def = res.def ? `, DEF(${res.def})` : ""
    outcomeCell.textContent = `${res.outcome}${runnerAdvance}${def}`;
  });
  return critHitTableHtml;
}



export function renderDefenseTable() {
  const fielder = G.game.fielder;
  const stat = G.game.lastStat;
  const runAdvance = G.game.runAdvance;
  const tableFragment = fragmentFromString(`<table id="swing-table" class="result-table"><th class="roll-col">Roll</th><th class="result-col">Result</th></table>`);
  
  const defenseTable = calculateTable["def"]();
  const defenseTableHtml = tableFragment.querySelector("table");
  
  defenseTable.forEach((res, index) => {
    const newRow = $n("tr", "", defenseTableHtml)
    const rollCell = $n("td", "roll-col", newRow);
    const roll = `${res.min}${res.max-res.min>0 ? `-${res.max}` : ""}`;
    rollCell.textContent = roll;
    const outcomeCell = $n("td", "", newRow);
    outcomeCell.textContent = `${res.outcome}`;
  });
  return defenseTableHtml;
}



function renderErrorTable() {
  const tableFragment = fragmentFromString(`<table id="swing-table" class="result-table"><th class="roll-col">Roll</th><th class="result-col">Result</th></table>`);
  
  const errorTable = calculateTable["close"]();
  const errorTableHtml = tableFragment.querySelector("table");
  
  errorTable.forEach((res, index) => {
    const newRow = $n("tr", "", errorTableHtml)
    const rollCell = $n("td", "roll-col", newRow);
    const roll = `${res.min}${res.max-res.min>0 ? `-${res.max}` : ""}`;
    rollCell.textContent = roll;
    const outcomeCell = $n("td", "", newRow);
    outcomeCell.textContent = `${res.outcome}`;
  });
  return errorTableHtml;
}



function getTeams() {
  const homeTeam = G.game.home ? G.thisTeam : G.game.opponent;
  const awayTeam = G.game.home ? G.game.opponent : G.thisTeam;
  const fieldTeam = ((G.game.home && G.game.half === 1) || (G.game.away && G.game.half === 2)) ? G.thisTeam : G.game.opponent;
  const batTeam = fieldTeam === G.thisTeam ? G.game.opponent : G.thisTeam;
  return [homeTeam, awayTeam, fieldTeam, batTeam]
}
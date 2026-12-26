import { store } from '../model/store.js'
import { teams } from '../model/teams.js'
import { G } from '../model/game.js'
import { calculateSwingTable, calculateCritHitTable, calculateTable, errorPositions } from '../actions/tables.js'
import {swingTable} from '../model/tables.js'
import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox } from '../util.js'
import { resetBall } from '../render/hits/animateHit.js'
import { renderRunners } from '../render/game/renderRunners.js'
import { Runner } from '../control/gameObjects/runner.js'
import { Fielder } from '../control/gameObjects/fielder.js'
import { playHit } from '../render/hits/hit.js'

const pd_map = {
  0: "-D20",
  1: "-D12",
  2: "-D8",
  3: "-D4",
  4: "D4",
  5: "D8",
  6: "D12",
  7: "D20"
};

const ADVANCE_BY = { "1B": 1, "2B": 2, "3B": 3, "HR": 4 };

export let homeTeam;
export let awayTeam;
export let fieldTeam;
export let batTeam;
export let batter;
export let pitcher;


export function updatePeople() {
  [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  pitcher = fieldTeam.lineup.pitcher;
}

store.on("player:out", () => {
  if (pitcher.type !== "SP") {
    const pitcherOuts = pitcher.gameStats.reduce((sum, item) => sum += item.outs, 0);
    pitcher.pdImpacts.rpThreeOuts = Math.floor(pitcherOuts / 3);
  }
});

store.on("run:scored", () => {
  pitcherStat().R++;

  //three plus run inning
  if (pitcherStat().R >= 3) {
    pitcher.pdImpacts.threeRunInning++;
    G.game.oneInningSkip = true;
  }

  //runs over four
  const pitcherRuns = pitcher.gameStats.reduce((sum, item) => sum += item.R, 0);

  pitcher.pdImpacts.runsOverFour = Math.max(pitcherRuns - 4, 0);

  //four run two innings
  if (pitcher.ip >= 1 && !G.game.twoInningSkip) {
    const twoInningRuns = pitcher.gameStats.find(s => s.inning === G.game.inning).R + pitcher.gameStats.find(s => s.inning === G.game.inning - 1).R;
    if (twoInningRuns >= 4) {
      pitcher.pdImpacts.fourRunTwoInning++;
      G.game.twoInningSkip = true;
    } else {
      G.game.twoInningSkip = false
    };
  } else {
    G.game.twoInningSkip = false
  }

  //reliever runs
  if (pitcher.type !== "SP") {
    const pitcherOuts = pitcher.gameStats.reduce((sum, item) => sum += item.outs, 0);
    pitcher.pdImpacts.rpRuns = pitcherRuns;
    pitcher.pdImpacts.rpThreeOuts = Math.floor(pitcherOuts / 3);
  }

})

export function resetField() {
  let opp = teams[Math.floor(Math.random() * 30)].code;
  store.update((state) => {
    state.game = {
      opponent: teams.find((t) => t.code === opp),
      home: true,
      process: "swing",
      mode: "roll",
      lastProcess: "",
      roll: [],
      outcome: "",
      jamOpportunity: false,
      immaculateOpportunity: true,
      twoInningSkip: false,
      inning: 1,
      half: 1,
      atBat: false,
      inProgress: true,
      outs: 0,
      score: [0, 0],
      runners: [
        /*{
                location: 1,
                player: G.game.opponent.lineup.order[5]
              }, {
                location: 2,
                player: G.game.opponent.lineup.order[7]
              },
              {
                location: 3,
                player: G.game.opponent.lineup.order[6]
              }*/
      ],
      fielders: [],
      scoreboard: [
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ],
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ],
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ],
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ],
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ],
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ],
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ],
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ],
        [
          { hits: 0, runs: 0, errors: 0 },
          { hits: 0, runs: 0, errors: 0 }
        ]
      ]
    }
    resetTeams();
  }, ["field:reset"]);
}

function resetTeams() {
  store.update((state) => {
    [...state.thisTeam.lineup.rotation, ...state.thisTeam.lineup.bullpen, ...state.thisTeam.lineup.pitcherReserve, ...state.game.opponent.lineup.rotation, ...state.game.opponent.lineup.bullpen, ...state.game.opponent.lineup.pitcherReserve].forEach((pi) => {
      pi.ip = 0;
      pi.handBonus = false;
      pi.gameStats = [];
      pi.pdImpacts = {
        threeScoreless: 0,
        jamEscape: 0,
        threeRunInning: 0,
        fourRunTwoInning: 0,
        inningsOverSix: 0,
        threeUpDown: 0,
        runsOverFour: 0,
        rpRuns: 0,
        rpThreeOuts: 0,
        gbLoaded: 0,
        handBonus: 0
      };
      pi.scoreless = 0;
      pi.inningK = 0;
    });

    state.thisTeam.lineup.pitcher = state.thisTeam.lineup.rotation[state.thisTeam.currentRotationIndex];
    state.thisTeam.lineup.pitcher.gameStats.push(addPitcherInning(1));

    state.game.opponent.lineup.pitcher = state.game.opponent.lineup.rotation[state.game.opponent.currentRotationIndex];
    state.game.opponent.lineup.pitcher.gameStats.push(addPitcherInning(1));

    for (let i = 1; i <= 2; i++) {
      const primer = new Runner(state.game.opponent.lineup.order[9 - i]);
      primer.location = i;
      primer.moveTo();
      state.game.runners.push(primer);
    }


  }, ["players:reset"])
}

function addPitcherInning(inn = G.game.inning) {
  const stats = {
    inning: inn,
    outs: 0,
    K: 0,
    R: 0,
    ER: 0,
    BB: 0,
    BF: 0,
    H: 0,
    "1B": 0,
    "2B": 0,
    "3B": 0,
    HR: 0,
    WP: 0,
    BK: 0,
    GB: 0,
    FB: 0,
    E: 0,
  };

  return stats;
}



function addBatterInning(inn) {
  const stats = {
    inning: inn,
    PA: 0,
    AB: 0,
    H: 0,
    R: 0,
    K: 0,
    BB: 0,
    HBP: 0,
    IBB: 0,
    "1B": 0,
    "2B": 0,
    "3B": 0,
    HR: 0,
    RBI: 0,
    SB: 0,
    CS: 0,
    PO: 0,
    A: 0,
    E: 0,
    play: "",
    lastBase: 0,
    basePlayers: {
      2: "",
      3: "",
      4: ""
    },
    hitLoc: ""
  };
  return stats;
}

export function buildFielders() {
  fieldTeam.lineup.order.filter(r => r.fieldPos !== "DH").forEach((fielder) => {
    store.update((state) => {
      state.game.fielders.push(new Fielder(fielder));
    });
  });
  store.update((state) => {
    state.game.fielders.push(new Fielder(pitcher, "P"));
  });
}

export function buildPitchDie(pitcher) {

  //pitcher will have stats by inning,
  pitcher.tempPdValue = pitcher.pdValue;
  pitcher.tempPD = pd_map[pitcher.pdValue];
  //Handedness

  if (pitcher.GB === "GB+" && G.game.runners.length === 4) {
    pitcher.pdImpacts.gbLoaded = 1;
  } else {
    pitcher.pdImpacts.gbLoaded = 0;
  }

  const dieUpgrade = pitcher.pdImpacts.jamEscape + pitcher.pdImpacts.threeUpDown + pitcher.pdImpacts.threeScoreless + pitcher.pdImpacts.gbLoaded;

  const dieDowngrade = pitcher.pdImpacts.threeRunInning + pitcher.pdImpacts.fourRunTwoInning + pitcher.pdImpacts.runsOverFour + pitcher.pdImpacts.inningsOverSix + pitcher.restNeeded;

  pitcher.tempPdValue = Math.max(0, Math.min(pitcher.pdValue + dieUpgrade - dieDowngrade, 7));

  if (pitcher.hand === batTeam.lineup.order[batTeam.currentBatterIndex].hand && pitcher.type === "SP" && pitcher.tempPdValue < 6) {
    pitcher.pdImpacts.handBonus = 1;
    pitcher.tempPdValue++;
  }
  pitcher.tempPD = pd_map[pitcher.tempPdValue];

}

export function batterUp() {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  //const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  resetBall();
  batter = batTeam.lineup.order[batTeam.currentBatterIndex];

  store.update((state) => {
    state.game.runners.push(new Runner(batter));
    if (state.game.runners.length === 4 && state.game.outs === 0) {
      state.game.jamOpportunity = true;
    }
    batter.gameStats.push(addBatterInning(G.game.inning));
  })
  G.game.fielder = {};

}

export function buildBatterSkill(batter) {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  //const pitcher = fieldTeam.lineup.pitcher;
  [batter.tempBT, batter.tempOBT] = [batter.BT, batter.OBT];
  if (pitcher.K === "K+") batter.tempBT--;
  if (pitcher.CN === "CN+") batter.tempOBT -= 2;
  if (pitcher.CN === "CN-") batter.tempOBT += 3;
  if (G.game.runners.find(r => r.location > 1) && batter.C === "C-") {
    batter.tempOBT -= 3;
    batter.tempBT -= 3;
  };
}

export function nextBatter() {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  G.game.runners.filter(r => r.out).forEach(ru => ru.remove());
  batTeam.currentBatterIndex = batTeam.currentBatterIndex === 8 ? 0 : batTeam.currentBatterIndex + 1;
  G.game.fielders.map(f => f.reset());
  batterUp();
  changeMode("roll");
  changeProcess("swing");
}

//=============================
// RUNNER ADVANCEMENT
//=============================

//Pass runadvance as [#,#,#,#] for B, 1, 2, 3. If value is negative that means they are out before reaching that base. if the value is an integer then it applies to all except the better.
export async function advanceRunners(lastPlay, runAdvance = null) {
  if (Array.isArray(lastPlay)) {
    await advanceIndividual(lastPlay);
  } else {
    store.update(async (state) => {
      const runners = state.game.runners;
      const batter = runners.find(r => r.location === 0);
      if (lastPlay === "BB") {
        await advanceOnWalk(runners, batter);
      } else if (lastPlay === "SAC") {
        await advanceOnSac(runners);
      } else if (lastPlay === "FC") {
        await advanceOnFc(runners);
      } else if (lastPlay === "GIDP") {
        await advanceOnDp(runners);
      } else {
        //It's a hit
        await advanceOnHit(state, runners, lastPlay, runAdvance);
      }
    }, [
      ["runners:advanced", { lastPlay }]
    ]);
  }
}

function advanceIndividual(moves) {
  for (let i = 0; i < 4; i++) {
    const runner = G.game.runners.find(r => r.location === (3 - i));

    if (runner) {
      runner.advance(moves[3 - i]);
    }
  }
  //renderRunners();
}

async function advanceOnWalk(runners, batter) {
  const B = getRunnerByLocation(0);
  const FB = getRunnerByLocation(1);
  const SB = getRunnerByLocation(2);
  const TB = getRunnerByLocation(3);
  batter.advance(1);
  // batter.moveTo();
  if (FB) {
    FB.advance(1);
    //FB.moveTo();
    if (SB) {
      SB.advance(1);
      //SB.moveTo();
      if (TB) {
        await TB.advance(1);

      }

    }
  }
}

function advanceOnSac(runners) {
  const batter = getRunnerByLocation(0);
  const FB = getRunnerByLocation(1);
  const SB = getRunnerByLocation(2);
  const TB = getRunnerByLocation(3);
  //out field vs infield vs runners
  if (["LF", "CF", "RF"].includes(G.game.fielder.position)) {
    console.log("yes")
    if (SB) SB.advance(1);
    if (TB) TB.advance(1);
  } else if (["1B", "2B"].includes(G.game.fielder.position)) {
    if (SB) SB.advance(1);
    if (TB) TB.advance(1);
    if (FB) FB.advance(1);
  } else {
    if (FB) {
      FB.advance(1);
      if (SB) {
        SB.advance(1);
        if (TB) {
          TB.advance(1);
        }
      }
    }
  }
  batter.advance(-1);
}

function advanceOnFc(runners) {
  const batter = getRunnerByLocation(0);
  const FB = getRunnerByLocation(1);
  const SB = getRunnerByLocation(2);
  const TB = getRunnerByLocation(3);
  //out field vs infield vs runners


  if (["LF", "CF", "RF"].includes(G.game.fielder.position)) {
    batter.advance(-1);
    SB.advance(1);
    TB.advance(1);
  } else if (["1B", "2B"].includes(G.game.fielder.position)) {
    SB.advance(1);
    TB.advance(1);
    if (FB) {
      FB.advance(-1);
      batter.advance(1);
    } else {
      batter.advance(-1);
    }
  } else {
    if (FB) {
      batter.advance(1);
      FB.advance(-1);
      if (SB) {
        SB.advance(1);
        if (TB) {
          TB.advance(1);
        }
      }
    } else {
      batter.advance(-1);
    }
  }
}


function advanceOnDp(runners) {
  const batter = getRunnerByLocation(0);
  const FB = getRunnerByLocation(1);
  const SB = getRunnerByLocation(2);
  const TB = getRunnerByLocation(3);
  
  batter.advance(-1);
  FB.advance(-1);
  if (SB) {
    SB.advance(1);
    if (TB) {
      TB.advance(1);
    }
  }
}

function advanceOnHit(state, runners, lastPlay, runAdvance = null) {
  const batterAdvanceBy = ADVANCE_BY[lastPlay];

  runners.forEach((rn) => {
    if (rn.location === 0) {
      rn.advance(batterAdvanceBy)
    } else {
      rn.advance(runAdvance)
    }
  });
}

function advanceOnOut(runners) {
  const batter = getRunnerByLocation(0);
  const FB = getRunnerByLocation(1);
  const SB = getRunnerByLocation(2);
  const TB = getRunnerByLocation(3);
  //out field vs infield vs runners
  if (["1B", "2B"].includes(G.game.fielder.position)) {
    if (SB) SB.advance(1);
    if (TB) TB.advance(1);
    if (FB) FB.advance(1);
  } else {
    if (FB) {
      FB.advance(1);
      if (SB) {
        SB.advance(1);
        if (TB) {
          TB.advance(1);
        }
      }
    }
  }
  batter.advance(-1);
}



export function runScored(runner) {
  /*
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  const runnerIndex = G.game.runners.findIndex(r => r === runner);
  pitcherStat().R++;
  if (runner.earned) {
    pitcherStat(runner.earned).ER++;
  }
  if (runnerIndex < 0) return;
  store.update(state => {
    state.game.runners.splice(runnerIndex, 1);
    if (state.game.half === 2) {
      state.game.scoreboard[G.game.inning - 1][1].runs++;
      state.game.score[1]++
    } else {
      state.game.scoreboard[G.game.inning - 1][0].runs++;
      state.game.score[0]++
    }
    state.game.jamOpportunity = false;
  }, ["run:scored"]);
  
  
  //const gameEnd = checkGameEnd(false);
  //if (gameEnd) { return; }
  */
}



export function playerOut(outPlayer) {
  const runnerIndex = G.game.runners.findIndex(r => r.player === outPlayer);
  const runnerLocation = G.game.runners[runnerIndex].location;
  store.update(state => {
    state.game.runners.splice(runnerIndex, 1);
    state.game.outs++;
  }, ["player:out", outPlayer]);

  if (G.game.outs <= 3) {
    //nextBatter();
    changeProcess("endAB");
  }

  if (G.game.outs >= 3) {
    //endOffHalf();
  }
}

store.on("player:out", () => {
  if (G.game.outs >= 3) changeProcess("endInning");
})

//=============================
// MODE/PROCESS STATE
//=============================

export function changeMode(mode) {
  store.update(state => {
    state.game.mode = mode;
  }, ["mode:changed"]);
}



export function changeProcess(process) {
  store.update(state => {
    state.game.process = process;
    console.log("process: " + process)
  }, ["process:changed"]);
}



export function changeProcessMode(process, mode) {
  store.update(state => {
    state.game.process = process;
    state.game.mode = mode;
  }, [
    ["process:changed"],
    ["mode:changed"]
  ]);
}



export function processSwingOutcome(roll) {
  //const [homeTeam, awayTeam, fieldTeam, batTeam] = getTeams();
  const mss = roll[0] + roll[1] + (fieldTeam.lineup.pitcher.tempPdValue > 3 ? 1 : -1) * roll[2];
  //const batter = batTeam.lineup.order[batTeam.currentBatterIndex];
  const swingTable = calculateTable["swing"]();
  let outcome = swingTable.find(res => res.min <= mss & res.max >= mss).code;
  const outRow = calculateTable["out"](pitcher, outcome)[mss % 10];
  console.log(outRow)

  store.update((state) => {
    state.game.lastProcess = "swing";
    state.game.roll = roll;
    state.game.result = mss;
    state.game.outcome = outcome;

    switch (outcome) {
      case "hit":
      case "critHit":
        changeProcess(state.game.outcome);
        break;
      case "walk":
        pitcherStat().BB++;
        getRunnerByLocation(0).earned = pitcher.personId;
        advanceRunners("BB");
        changeProcess("endAB");
        break;
      case "sac":
        state.game.fielder = getFielderByPosition(outRow.def);
        state.game.fielder.pulse();
        if (outRow.stat === "GIDP" && getRunnerByLocation(1)) {
          advanceRunners("GIDP")
          state.game.outcome = "gidp";
          changeProcess("endAB");
        } else {
          advanceRunners("SAC");
          changeProcess("endAB");
        }
        break;
      case "fc":
        state.game.fielder = getFielderByPosition(outRow.def);
        state.game.fielder.pulse();
        if (outRow.stat === "GIDP" && getRunnerByLocation(1)) {
          advanceRunners("GIDP");
          state.game.outcome = "gidp";
          changeProcess("endAB");
        } else {
          getRunnerByLocation(0).earned = pitcher.personId;
          advanceRunners("FC");
          changeProcess("endAB");
        }
        break;
      case "close":
        state.game.fielder = getFielderByPosition(errorPositions[mss % 10]);
        state.game.fielder.pulse();
        changeProcess("close");
        break;
      case "out":
        state.game.fielder = getFielderByPosition(outRow.def);
        if (!state.game.fielder) {
          state.game.outType = outRow.stat;
          pitcherStat().K++;
          changeProcess("endAB");
        } else if (getRunnerByLocation(1) && ["1B", "2B", "SS", "3B"].includes(outRow.def)) {
          state.game.immaculateOpportunity = false;
          if (getRunnerByLocation(1)) {
            advanceRunners([-1, -1, 1, 1]);
          } else {
            advanceRunners([-1, 0, 1, 1]);
          }
          state.game.outcome === "gidp"
          changeProcess("endAB");
        } else {
          state.game.immaculateOpportunity = false;
          advanceRunners([-1, 0, 0, 0]);
          changeProcess("endAB");
        }
        break;
    }
    //pitcher.gameStats[pitcher.gameStats.length - 1].BF++;
    pitcherStat().BF++;
  }, [
    [`process:${G.game.outcome}`],
    [`swing:outcome`]
  ]);
}



export async function processHitOutcome(roll) {

  const resultTable = calculateTable[G.game.process]();
  const resultRow = resultTable.find(res => res.min <= roll[0] & res.max >= roll[0]);

  if (resultRow.code !== "def") {
    pitcherStat().H++;
    pitcherStat()[resultRow.stat]++;
    getRunnerByLocation(0).earned = pitcher.personId;
    await advanceRunners(resultRow.stat, resultRow.runAdvance);


    //playHit(resultRow.stat);
  }

  store.update((state) => {
    state.game.lastProcess = G.game.process;
    state.game.roll = roll;
    state.game.result = roll[0];
    state.game.outcome = resultRow.stat;
    state.game.lastStat = state.game.outcome
    if (resultRow.def) {
      state.game.fielder = getFielderByPosition(resultRow.def);
      state.game.runAdvance = resultRow.runAdvance;
      state.game.fielder.pulse();
    } else {
      state.game.fielder = {};
    }
    changeProcess(resultRow.code);
  }, [
    [`process:${resultRow.code}`],
    [`critHit:outcome`]
  ]);
}

export function processDefOutcome(roll) {
  const resultTable = calculateTable[G.game.process]();
  const resultRow = resultTable.find(res => res.min <= roll[0] & res.max >= roll[0]);

  store.update((state) => {
    state.game.lastProcess = G.game.process;
    state.game.roll = roll;
    state.game.result = roll[0];
    state.game.lastStat = state.game.outcome
    state.game.outcome = resultRow.stat;
  });

  if (resultRow.stat !== "out") {
    if (resultRow.play !== "E") {
      pitcherStat().H++;
      pitcherStat()[resultRow.stat]++;
      getRunnerByLocation(0).earned = pitcher.personId;
    } else {
      getRunnerByLocation(0).earned = null;
    }
    advanceRunners(resultRow.stat, resultRow.runAdvance);

    changeProcess(resultRow.code);
  } else {
    advanceRunners([-1, 0, 0, 0]);
    changeProcess("endAB");
    //playHit(state.game.lastStat,G.game.fielder.fieldPos);
  }
}



export function processOutResult(roll) {
  //COMING FROM SWING TABLE
  const resultTable = calculateTable[G.game.process]();
  const resultRow = resultTable.find(res => res.min <= roll[0] & res.max >= roll[0]);
  //could go to error, sac, fc, out, critOut
}

export function processErrorResult(roll) {
  const resultTable = calculateTable[G.game.process]();
  const resultRow = resultTable.find(res => res.min <= roll[0] & res.max >= roll[0]);

  store.update((state) => {
    state.game.lastProcess = G.game.process;
    state.game.roll = roll;
    state.game.result = roll[0];
    state.game.outcome = resultRow.stat;
  });
  if (resultRow.stat !== "out") {
    advanceRunners("1B", 1);
    changeProcess(resultRow.code);
  } else if (resultRow.stat === "gidp") {
    advanceRunners([-1, -1, 0, 0]);
    changeProcess("endAB");
  } else {
    advanceRunners([-1, 0, 0, 0]);
    changeProcess("endAB");
  }
}

//=============================
// INNING MANAGEMENT
//=============================
export async function inningChange() {
  //Process stats
  pitcher.ip += pitcherStat().outs / 3;

  //add to scoreless tally
  if (G.game.scoreboard[G.game.inning - 1][G.game.half - 1].runs === 0) {
    pitcher.scoreless++;
  } else {
    pitcher.scoreless = 0;
  }

  //three consecutive scoreless
  if (pitcher.scoreless === 3) {
    pitcher.pdImpacts.threeScoreless++;
    pitcher.scoreless = 0;
  }

  //3 strikeout innings
  if (G.game.immaculateOpportunity) {
    pitcher.pdImpacts.threeUpDown++;
  }

  //escaped bases loaded 0 out situation
  if (G.game.jamOpportunity) {
    pitcher.pdImpacts.jamEscape++;
  }
  G.game.jamOpportunity = false;

  //innings over 6
  pitcher.pdImpacts.inningsOverSix = Math.max(0, pitcher.ip - 5 - (pitcher.ST === "ST+" ? 1 : 0));

  //reliever runs
  if (pitcher.type !== "SP") {
    const pitcherOuts = pitcher.gameStats.reduce((sum, item) => sum += item.outs, 0);
    pitcher.pdImpacts.rpRuns = pitcherRuns;
    pitcher.pdImpacts.rpThreeOuts = Math.floor(pitcherOuts / 3);
  }

  //next inning
  const gameEnd = checkGameEnd(true);
  if (gameEnd) return;
  [...G.game.runners].forEach(r => r.remove());
  [...G.game.fielders].forEach(r => r.remove());

  store.update((state) => {
    if (state.game.half === 2) {
      state.game.inning++;
    }
    state.game.half = 3 - G.game.half;
    state.game.outs = 0;
  });

  updatePeople();
  buildFielders();
  batterUp();
  addPitcherInning(G.game.inning)
  changeMode("roll");
  changeProcess("swing");

}



export function checkGameEnd(inningEnd = true) {

  //Bottom of the 9th or extras
  const lastOut = inningEnd ? (G.game.half === 2 && G.game.inning >= 9 && G.game.score[0] !== G.game.score[1]) : false;

  //Top of 9th or extras home lead
  const homeWin = inningEnd ? (G.game.half === 1 && G.game.inning >= 9 && G.game.score[1] > G.game.score[0]) : false;

  //Walk off in bottom of 9th
  const walkOff = (G.game.half === 2 && G.game.inning >= 9 && G.game.score[1] > G.game.score[0]);

  if (lastOut || homeWin || walkOff) {
    win = ((G.game.home && G.game.score[1] > G.game.score[0]) || (!G.game.home && G.game.score[0] > G.game.score[1]));
    store.emit("game:finished", win);

    return true;
  } else {
    return false;
  }

}




//playerOut(batter);

//When the result of the swing is possible error, check the out table for a fielder (0 and 1 are SS, 2 is 2B). Roll for defense, need updated defense table and functions?

//single table with 2 possible outcomes, change based on great/poor defender


function getTeams() {
  const homeTeam = G.game.home ? G.thisTeam : G.game.opponent;
  const awayTeam = G.game.home ? G.game.opponent : G.thisTeam;
  const fieldTeam = ((G.game.home && G.game.half === 1) || (G.game.away && G.game.half === 2)) ? G.thisTeam : G.game.opponent;
  const batTeam = fieldTeam === G.thisTeam ? G.game.opponent : G.thisTeam;
  return [homeTeam, awayTeam, fieldTeam, batTeam]
}

const runnerMovement = {
  "1B": [1, 1, 1, 1],
  "2B": [2, 2, 2, 2],
  "3B": [3, 3, 3, 3]
}

export function getFielderByPosition(pos) {
  const fielder = G.game.fielders.find((f) => f.position === pos);
  return fielder;
}

export function getRunnerByLocation(loc, out = false) {
  const runner = G.game.runners.find((r) => (r.location === loc && r.out === out));
  return runner;
}

export function pitcherStat(pid = pitcher.personId) {
  const targPitcher = [...fieldTeam.lineup.rotation, ...fieldTeam.lineup.bullpen, ...fieldTeam.lineup.pitcherReserve].find(p => p.personId === pid);
  return targPitcher.gameStats[targPitcher.gameStats.length - 1]
}

/* PITCH DIE ADJUSTMENTS
Handed: +1 up to d12 for sp, d20 for rp

add for...
3  consecutive scoreless
3K inning
escape bases loaded no out with no runs

subtract for...
3+ run inning
4+ run 2 innings
every run over 4
every inning past 6

RELIEVERS:
subtract for...
every run
every 3 outs


*/






/*
PROCESSES 
hit
run
steal
field
pitch

MODE
roll
outcome
mod
reroll

extra die:
- always available, never sent back
handling:
1) offer with button "coach die" <- ugh... this one
2) min dice pool is 1 [last used]
 batter gives 1, have 2. use 2, 1 remains. batter gives 3, have 4. batter gives 2, have 6. use 5, have 1. that die is only used when the whole pool is.
 3) 1 die discount on everything and start with 1... [first used]
 start with 1, batter gives 1, have 2. use 2, have 1. batter gives 3, have 4. batter gives 2, have 6. use 5, have 2. 

let win;
//=============================
// GAME LIFECYCLE
//=============================

export function playBall() {
  const gameEvent = G.schedule.find(e => e.id === `G${G.gameNum}`);
  const thisGame = {
    home: gameEvent.home,
    opponent: G.opponents[G.gameNum - 1],
    order: [...G.lineup.order],
    inning: 7,
    half: 2,
    mode: "roll",
    process: "hit",
    currentRoll: [],
    currentOutcome: "out",
    atBat: gameEvent.home,
    inProgress: true,
    outs: 0,
    dice: 0,
    rerolls: 0,
    rerollAllowed: 99,
    mods: 0,
    modAllowed: 99,
    modsUsed: 0,
    score: [0, 0],
    currentBatterIndex: 0,
    pitcher: G.lineup.pitcher,
    pitchAdd: "",
    pitchesLeft: 0,
    oppTokensUsed: 0,
    must: false,
    batCoachUsed: false,
    runners: [],
    scoreboard: [
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ],
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ],
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ],
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ],
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ],
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ],
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ],
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ],
      [
        { hits: 0, runs: 0, errors: 0 },
        { hits: 0, runs: 0, errors: 0 }
      ]
    ]
  }
  store.update(state => {
    state.game = thisGame;
    state.game.mode = "roll";
    //state.game.process = G.game.home ? "hit" : "field";
    state.game.process = "start";
    state.lineup.bench.forEach(pl => pl.available = true);
    state.lineup.bullpen.forEach(pl => pl.available = true);
    state.lineup.order.forEach(pl => pl.available = false);
    state.lineup.pitcher.available = false;
    state.game.pitchesLeft = G.lineup.pitcher.fatigue > 10 ? 1 : G.lineup.pitcher.fatigue - G.lineup.pitcher.used;
    if (G.difficulty === "Rookie") {
      state.game.dice = 1;
      state.game.rerolls = 1;
      state.game.mods = 1;
    }
    $t("roll-surface").style.zIndex = 100;
  }, ["game:startedz"]);
  //firstBatter(getBatter());
  /*if (G.game.home) {
    store.emit("inning:offense");
  } else {
    store.emit("inning:defense");
  }
  
}

export function checkGameEnd(inningEnd = true) {
  //Bottom of the 9th or extras
  const lastOut = inningEnd ? (G.game.half === 2 && G.game.inning >= 9 && G.game.score[0] !== G.game.score[1]) : false;
  console.log("lastout check " + lastOut)
  
  //Top of 9th or extras home lead
  const homeWin = inningEnd ? (G.game.half === 1 && G.game.inning >= 9 && G.game.score[1] > G.game.score[0]) : false;
  console.log("homeWin check " + homeWin)
  
  //Walk off in bottom of 9th
  const walkOff = (G.game.half === 2 && G.game.inning >= 9 && G.game.score[1] > G.game.score[0]);
  console.log("walkOff check " + walkOff)
  
  if (lastOut || homeWin || walkOff) {
   win = ((G.game.home && G.game.score[1]>G.game.score[0]) || (!G.game.home && G.game.score[0]>G.game.score[1]));
   store.emit("game:finished",win);
   
    return true;
  } else {
    return false;
  }
}

export function endGame() {
  const thisEvent = G.schedule.find(ev => ev.status === "active");
  const nextEvent = G.schedule[G.schedule.findIndex(ev => ev.status === "active")+1];
  if (win){
    thisEvent.num < 3 ? G.seasonPoints++ : G.seasonPoints+=2;
    G.wins++;
  } else {
    G.losses++;
  }
  thisEvent.status="past";
  thisEvent.result = win ? "W" : "L";
  nextEvent.status="active";
  if (nextEvent.type==="game") G.gameNum++;
  G.game.inProgress=false;
  //make event past
  //set event result
  //determine next event
  //activate next event (next game for now)
  //reset gameboard
}


//=============================
// BATTER MANAGEMENTppppnnx_
//=============================

export function setLeadoff(i) {
  store.update(state => {
    state.game.currentBatterIndex = i;
    state.game.mode = "outcome";
  });
}

export function firstBatter(player) {
  /* store.update(state => {
     state.game.runners.push({ player: player, location: 0 });
     state.game.dice += player.dice;
     state.game.rerolls += player.reroll;
     state.game.mods += player.modifier;
     state.game.mode = "roll";
   });
}

export function subBatter(subOut, subIn) {
  store.update(state => {
    const batIdx = state.lineup.order.indexOf(subOut);
    const benchIdx = state.lineup.bench.indexOf(subIn);
    state.game.runners[state.game.runners.length - 1].player = subIn;
    state.game.dice += (subIn.dice - subOut.dice);
    state.game.rerolls += (subIn.reroll - subOut.reroll);
    state.game.mods += (subIn.modifier - subOut.modifier);
    [state.lineup.order[batIdx], state.lineup.bench[benchIdx]] = [state.lineup.bench[benchIdx], state.lineup.order[batIdx]];
    subOut.available = false;
    changeMode("roll");
  }, ["batter:sub"]);
}

export function nextBatter() {
  let batter;
  store.update(state => {
    state.game.currentBatterIndex < 8 ? state.game.currentBatterIndex++ : state.game.currentBatterIndex = 0;
    batter = state.lineup.order[state.game.currentBatterIndex];
    state.game.runners.push({ player: batter, location: 0 });
    state.game.dice += batter.dice;
    state.game.rerolls += batter.reroll;
    state.game.mods += batter.modifier;
    state.game.mode = "roll";
  }, ["batter:changed"]);
}

function getBatter() {
  return G.lineup.order[G.game.currentBatterIndex]
}



function maybeEnterRunMode(state, lastPlay) {
  const isHit = lastPlay !== "extraBases" && lastPlay !== "BB" && lastPlay !== "SAC";
  const runnersOnBase = state.game.runners.filter(r => r.location < 4).length;
  if (isHit && runnersOnBase >= 2) {
    state.game.mode = "run";
  } else if (lastPlay !== "SAC") {
    setTimeout(() => nextBatter(), 1000);
  }
}

//=============================
// OUTS AND SCORING
//=============================



export function allRunnersOut() {
  const playerCount = G.game.runners.length;
  if (G.game.outs + playerCount < 3) {
    store.update(state => {
      state.game.runners = [];
      state.game.outs += playerCount;
    }, ["batter:out"]);
    nextBatter();
  } else {
    nextBatter();
    endOffHalf();
  }
}



//=============================
// ROLLS AND OUTCOMES
//=============================

export function endOffenseRoll(dice) {
  //Charges resources and locks in result from getBatterOutcome 
  switch (G.game.mode) {
    case "reroll":
      store.update(state => {
        state.game.rerolls--;
        state.game.mode = "outcome";
      }, ["offense:re-rolled"]);
      break;
    case "roll":
      store.update(state => {
          state.game.dice -= dice.length;
          state.game.mode = "outcome";
        },
        ["offense:main-rolled"]
      );
      break;
  }
  const outcome = G.game.process === "run" ? getRunnerOutcome(dice) : getBatterOutcome(G.lineup.order[G.game.currentBatterIndex], dice);
  store.update(state => {
      state.game.currentRoll = dice;
      state.game.currentOutcome = outcome;
      state.game.batCoachUsed = false;
    },
    ["offense:rolled"]
  );
}

export function endDefenseRoll(dice) {
  store.update(state => {
    
    if (G.game.opponent.result.test === "mustThree") {
      state.game.must = 3
    } else if (G.game.opponent.result.test === "mustFour") {
      state.game.must = 4
    } else { state.game.must = false }
    
    if (state.game.process === "field" && state.game.mode === "reroll") state.game.oppTokensUsed++;
    
    const outcome = state.game.must ? G.game.oppTokensUsed : getOpponentOutcome(dice);
    
    state.game.currentRoll = dice;
    state.game.currentOutcome = outcome;
    state.game.mode = G.game.pitchAdd ? "remove" : "outcome";
    state.game.process = "field";
  }, ["defense:rolled"]);
}

export function getBatterOutcome(batter, dice) {
  //Shows the potential outcome based on dice and batter 
  const outcomes = batter.outcomes;
  let pass = false;
  let outcome;
  for (let i = 0; i < outcomes.length; i++) {
    const result = rollTests[outcomes[i].type](dice, outcomes[i].count, outcomes[i].target);
    if (result === true) {
      outcome = outcomes[i].play;
      pass = true;
      break;
    }
  }
  if (pass === false) {
    outcome = "out";
  }
  return outcome
}

export function getRunnerOutcome(dice) {
  const result = G.game.outs < 2 ? dice.filter(d => d === 6).length > 0 : dice.filter(d => d >= 5).length > 0;
  return result ? "safe" : "out";
}

export function applyMods(player, dice, modCount) {
  store.update(state => {
    state.game.currentDice = dice;
    switch (G.game.process) {
      case 'hit':
        state.game.currentOutcome = getBatterOutcome(player, dice)
        state.game.mods -= modCount;
        break;
      case 'run':
        state.game.currentOutcome = getRunnerOutcome(dice);
        state.game.mods -= modCount;
        break;
      case 'pitch':
        state.game.currentOutcome = getOpponentOutcome(dice);
        state.game.process = "field";
        break;
      case 'field':
        state.game.oppTokensUsed += modCount;
        state.game.currentOutcome = state.game.oppTokensUsed;
      default:
        // Tab to edit
    }
  }, ["mods:applied"]);
}

export function fatiguePitcher() {
  store.update(state => {
    if (G.lineup.pitcher.fatigue < 10) {
      state.lineup.pitcher.used++;
      state.game.pitchesLeft = G.lineup.pitcher.fatigue - G.lineup.pitcher.used;
    } else {
      state.game.pitchesLeft = 0;
    }
  })
}

export function getOpponentOutcome(dice) {
  const result = oppTests[G.game.opponent.result.test](dice);
  return result;
}

export function addCoachDie() {
  store.update(state => {
    state.game.batCoachUsed = true;
    state.game.dice++;
  }, ["coachDie:added"]);
}

//=============================
// MODE/PROCESS STATE
//=============================

export function changeMode(mode) {
  store.update(state => {
    state.game.mode = mode;
  }, ["mode:changed"]);
}
export function changeProcess(process) {
  store.update(state => {
    state.game.process = process;
  }, ["process:changed"]);
}
export function changeProcessMode(process, mode) {
  store.update(state => {
    state.game.process = process;
    state.game.mode = mode;
  }, [
    ["process:changed"],
    ["mode:changed"]
  ]);
}


//=============================
// SPECIAL CASES
//=============================

export const specialBatterThrow = {
  "008": () => {
    store.update(state => {
      state.game.currentOutcome = "SAC";
      state.game.dice -= 3;
      advanceRunners("SAC");
    })
  },
  "011": () => {
    store.update(state => {
      state.game.dice += state.game.runners.length - 1;
    });
    if (G.game.runners.find(r => r.location === 1)) {
      playerOut(getBatter());
    } else {
      advanceRunners("BB");
    };
  },
  "012": () => {
    store.update(state => {
      state.lineup.pitcher.fatigue = Math.max(state.lineup.pitcher.fatigue - 1, 0);
      advanceRunners("SAC");
    })
  },
  "013": () => {
    store.update(state => {
      state.game.dice = 0;
      state.game.rerolls = 0;
      state.game.mods = 0;
    });
    advanceRunners("1B");
  }
}*/
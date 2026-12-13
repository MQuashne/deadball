import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js';
import { PlayText } from '../pbp.js';

/*
ball will be in infield
throws will be to 2nd and 1st
need to figure out who's on second... if target is 3b or ss then 2b, else ss

*/


export async function playDp(pos = "x") {
    const ball = ut.$t("ball");
    const first = getFielderByPosition("1B");
    const second = getFielderByPosition("2B");
    const third = getFielderByPosition("3B");
    const short = getFielderByPosition("SS");
    const catcher = getFielderByPosition("C");
    const pitcher = getFielderByPosition("P");
    const mainRollBtn = ut.$t("main-roll-btn");
    const batter = getRunnerByLocation(1, true);
    let hit;
    let aPos;
    const leadRunner = getRunnerByLocation(2, true);
    
    const randomFielder = () => {
        ut.randFrom(["1B", "2B", "3B", "SS", "LF", "CF", "RF"])
    }
    let target;
    let hitSpeed;
    let transferSpeed;
    let throwTime;
    let fielderTime;
    let onSecond;
    const SPEED_MULT = 0.9;
    const REAX_TIME = 0.5;
    
    function prepareHit() {
        aPos = pos === "x" ? randomFielder() : pos;
        //const playHitList = anim.hitList[G.game.lastStat] ?? anim.hitList["out"];
        const playHitList = anim.hitList["out"];
        hit = playHitList[aPos].find(h => h.p >= Math.random());
        
        //Set default moves
        first.location = "1ST";
        third.location = "3RD";
        catcher.location = "HOME";
        
        if (["RF", "2B", "1B"].includes(aPos)) {
            short.location = "2ND";
            second.location = "2B";
            onSecond = short;
        } else {
            short.location = "SS";
            second.location = "2ND";
            onSecond = second;
        }
        
        //Move target fielder to the ball
        target = getFielderByPosition(aPos);
        target.location = hit.hitLoc;
        
        hitSpeed = eventTimes[hit.hitLoc][hit.hitType];
        
        transferSpeed = transferTimes[target.position][hit.hitType] + Number(hit.del ? hit.del : 0);
        
        throwTime = hit.throw ? eventTimes[hit.hitLoc]["2ND"] : 0;
        fielderTime = eventTimes[hit.hitLoc][target.position] / SPEED_MULT;
        console.log("origFielder: " + fielderTime)
        fielderTime = fielderTime < hitSpeed ? hitSpeed + 0.1 : fielderTime;
        target.dur = fielderTime;
        /*if (hit.throw && target.position === "1B") {
            pitcher.dur = eventTimes["3S"]["PI"];
            pitcher.location = "1ST";
        }*/
        console.log(hit);
        console.log("hit: " + String(hitSpeed));
        console.log("transfer: " + String(transferSpeed));
        console.log("throw: " + String(throwTime));
        console.log("total: " + String(hitSpeed + transferSpeed + throwTime));
        console.log("fielder: " + String(fielderTime));
        
        const message = new PlayText(`${batter.player.name} ${anim.HIT_TYPES[hit.hitType].verb} reaches on a fielder's choice.`);
    }
    
    // remember: if ground ball throw to first
    async function playOutcome() {
        ut.disable(mainRollBtn);
        try {
            await ut.nextFrame();
            
            async function checkThrow() {
                if (hit.throw) {
                    let throwParams = { loc: "1ST", dur: throwTime * 1000, transfer: transferSpeed };
                    await target.throwTo(throwParams);
                    if (target.position !== "1B") {
                        const message = new PlayText(`${ut.caps(positions[target.position].name)} ${target.player.name} to ${positions["1B"].name} ${getFielderByPosition("1B").player.name}.`);
                    } else {
                        const message = new PlayText(`${ut.caps(positions[target.position].name)} ${target.player.name} to ${positions["P"].name} ${getFielderByPosition("P").player.name}.`)
                    }
                } else if (target.position === "1B") {
                    target.location = "1ST";
                    await target.moveTo(null, true);
                }
            }
            //Hit, runners, ALL fielders go on hit
            
            let params = { loc: hit.hitLoc, type: hit.hitType, out: false, dur: hitSpeed * 1000 }
            
            const hitP = anim.animateHit(params);
            
            const runnerP = Promise.all(G.game.runners.map(async r => {
                await r.moveTo();
                if (r.location >= 4) r.score();
            }));
            
            await ut.delay(REAX_TIME * 1000);
            const fielderP = Promise.all(G.game.fielders.map(f => f.moveTo(f.dur * 1000)));
            
            //wait for ball and fielders to be in place
            const fielded = await Promise.all([hitP, fielderP]);
            
            let throwParams = { loc: "2ND", dur: throwTime * 1000, transfer: transferSpeed * 1000 };
            console.log(throwParams)
            await target.throwTo(throwParams);
            leadRunner.runningOut()
            first.location = "1ST";
            first.moveTo();
            
            throwParams = { loc: "1ST", dur: 690, transfer: transferTimes[onSecond.position]["T"]*1000 };
            await onSecond.throwTo(throwParams);
            batter.runningOut();
            
        } finally {
            ut.enable(mainRollBtn);
        }
    }
    
    await prepareHit();
    playOutcome();
}
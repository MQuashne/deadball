import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js';
import { PlayText } from '../pbp.js'


/*
 
F8S handled by CF

3.87 s to location
cf there in 2.2 sec, no problem.


L89xd by center fielder
4.12 ball
 4.27 run
 
 get hit duration and if throw.
 speed up fielder to 0.5 s before for no throw and 0.5s after for throw
 
 no throw outs: get fielder there at least 0.5s before ball arrives

*/

export async function playOut(pos = "x") {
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
    
    const randomFielder = () => {
        ut.randFrom(["1B", "2B", "3B", "SS", "LF", "CF", "RF"])
    }
    let target;
    let hitSpeed;
    let transferSpeed;
    let throwTime;
    let fielderTime;
    
    function prepareHit() {
        aPos = pos === "x" ? randomFielder() : pos;
        //const playHitList = anim.hitList[G.game.lastStat] ?? anim.hitList["out"];
        const playHitList = anim.hitList["out"];
        hit = playHitList[aPos].find(h => h.p >= Math.random());
        
        //Set default moves
        first.location = "1ST";
        second.location = "2ND";
        third.location = "3RD";
        catcher.location = "HOME";
        
        if (["RF", "2B", "1B"].includes(aPos)) {
            short.location = "2ND";
            second.location = "2B";
        } else {
            short.location = "SS";
            second.location = "2ND"
        }
        
        //Move target fielder to the ball
        target = getFielderByPosition(aPos);
        target.location = hit.hitLoc;
        
        hitSpeed = eventTimes[hit.hitLoc][hit.hitType];
        transferSpeed = transferTimes[target.position][hit.hitType] + Number(hit.del ? hit.del : 0);
        throwTime = hit.throw ? eventTimes[hit.hitLoc]["1ST"] : 0;
        fielderTime = eventTimes[hit.hitLoc][target.position] / .9;
        console.log("origFielder: " + fielderTime)
        fielderTime = fielderTime > hitSpeed ? hitSpeed - 0.2 : fielderTime;
        target.dur = fielderTime;
        if (hit.throw && target.position === "1B") {
            pitcher.dur = eventTimes["3S"]["PI"];
            pitcher.location = "1ST";
        }
        console.log(hit);
        console.log("hit: " + String(hitSpeed));
        console.log("transfer: " + String(transferSpeed));
        console.log("throw: " + String(throwTime));
        console.log("total: " + String(hitSpeed + transferSpeed + throwTime));
        console.log("fielder: " + String(fielderTime));
        
        const message = new PlayText(`${batter.player.name} ${anim.HIT_TYPES[hit.hitType].verb} out to ${positions[target.position].name} ${target.player.name}.`);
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
            
            const fielderP = Promise.all(G.game.fielders.map(f => f.moveTo(f.dur * 1000)));
            
            //wait for ball and fielders to be in place
            const fielded = Promise.all([hitP, fielderP]);
            
            //then throw to first
            fielded.then(async () => {
                await checkThrow();
                batter.runningOut();
            })
            
            
        } finally {
            ut.enable(mainRollBtn);
        }
    }
    
    await prepareHit();
    playOutcome();
}
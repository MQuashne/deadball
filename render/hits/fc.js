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

export async function playFc(pos = "x") {
    const ball = ut.$t("ball");
    const first = getFielderByPosition("1B");
    const second = getFielderByPosition("2B");
    const third = getFielderByPosition("3B");
    const short = getFielderByPosition("SS");
    const catcher = getFielderByPosition("C");
    const pitcher = getFielderByPosition("P");
    const mainRollBtn = ut.$t("main-roll-btn");
    const batter = getRunnerByLocation(1, false);
    const leadRunner = getRunnerByLocation(2, true);
    let hit;
    let aPos;
    let onSecond;
    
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
        const playHitList = anim.hitList["sac"];
        hit = playHitList[aPos].find(h => h.p >= Math.random());
        
        //Set default moves
        first.location = "1ST";
        second.location = "2ND";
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
        throwTime = eventTimes[hit.hitLoc]["2ND"] + 0.25;
        fielderTime = eventTimes[hit.hitLoc][target.position] / .9;
        console.log("orig fielder: " + String(fielderTime))
        if (hit.hitType !== "G") {
            fielderTime = fielderTime > hitSpeed ? hitSpeed - 0.2 : fielderTime;
        }
        target.dur = fielderTime;
        console.log(hit);
        console.log("hit: " + String(hitSpeed));
        console.log("transfer: " + String(transferSpeed));
        console.log("throw: " + String(throwTime));
        console.log("total: " + String(hitSpeed + transferSpeed + throwTime));
        console.log("fielder: " + String(fielderTime));
        console.log(batter)
        const message = new PlayText(`${batter.player.name} reaches on a fielder's choice. ${leadRunner.player.name} out at second.`);
    }
    
    // remember: if ground ball throw to first
    async function playOutcome() {
        ut.disable(mainRollBtn);
        try {
            await ut.nextFrame();
            
            //Hit, runners, ALL fielders go on hit
            
            let params = { loc: hit.hitLoc, type: hit.hitType, out: false, dur: hitSpeed * 1000 }
            
            const hitP = anim.animateHit(params);
            
            const runnerP = Promise.all(G.game.runners.map(async r => {
                await r.moveTo();
                if (r.location >= 4 && G.game.outs<2) r.score();
            }));
            const fielderP = Promise.all(G.game.fielders.map(f => f.moveTo(f.dur * 1000)));
            
            //wait for ball and fielders to be in place
            const fielded = Promise.all([hitP, fielderP]);
            
            //then throw to first
            fielded.then(async () => {
                let throwParams = { loc: "2ND", dur: eventTimes[hit.hitLoc]["2ND"] * 1000 + 250, transfer: transferTimes[aPos][hit.hitType] * 1000 };
                await target.throwTo(throwParams);
                const throwMessage = new PlayText(`${ut.caps(positions[target.position].name)} ${target.player.name} to ${positions[onSecond.player.fieldPos].name} ${onSecond.player.name}. `);
                leadRunner.runningOut();
            })
        } finally {
            ut.enable(mainRollBtn);
        }
    }
    
    await prepareHit();
    playOutcome();
}
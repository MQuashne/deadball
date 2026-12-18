import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js'

export async function playError(pos = "x") {
    const ball = ut.$t("ball");
    const first = getFielderByPosition("1B");
    const second = getFielderByPosition("2B");
    const short = getFielderByPosition("SS");
    const third = getFielderByPosition("3B");
    const catcher = getFielderByPosition("C");
    const mainRollBtn = ut.$t("main-roll-btn");
    const batter = getRunnerByLocation(1, false);
    let hit;
    let aPos;
    let target;
    let onSecond;
    
    const randomFielder = () => {
        ut.randFrom(["1B", "2B", "3B", "SS", "LF", "CF", "RF"])
    }
    
    let hitSpeed;
    let transferSpeed;
    let throwTime;
    let fielderTime;
    
    function prepareHit() {
        aPos = pos === "x" ? randomFielder() : pos;
        hit = anim.hitList["1B"][aPos].find(h => h.p >= Math.random());
        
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
        if (hit.hitType !== "G") {
            fielderTime = fielderTime > hitSpeed ? hitSpeed - 0.2 : fielderTime;
        }
        target.dur = fielderTime;
        const message = `${batter.player.name} reaches on an error by  ${positions[target.position].name} ${target.player.name}.`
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
                if (r.location >= 4 && !r.out) r.score();
            }));
            const fielderP = Promise.all(G.game.fielders.map(f => f.moveTo()));
            
            //wait for ball and fielders to be in place
            const fielded = Promise.all([hitP, fielderP]);
            
            //then throw to first
            
            await Promise.all([hitP, fielderP]);
            let throwParams = { loc: "3F", dur: eventTimes[hit.hitLoc]["1ST"] * 1000 + 250, transfer: transferTimes[aPos][hit.hitType] * 1000 };
            await target.throwTo(throwParams);
            
            /*fielded.then(async () => {
                await getFielderByPosition(aPos).throwTo("3F");
            })
            */
        } finally {
            getFielderByPosition(aPos).stopPulse()
            ut.enable(mainRollBtn);
        }
    }
    
    await prepareHit();
    playOutcome();
}
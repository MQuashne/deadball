import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js';
import { PlayText } from '../pbp.js';

gsap.registerPlugin(CustomEase)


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

let hitSpeed;
let transferSpeed;
let throwTime;
let fielderTime;
const SPEED_MULT = 0.8;
let REAX_TIME = 1;
let tl = gsap.timeline();
let totalField;
let totalRun;

export async function playOut(pos = "x") {
    const ball = ut.$t("ball");
    const first = getFielderByPosition("1B");
    const second = getFielderByPosition("2B");
    const third = getFielderByPosition("3B");
    const short = getFielderByPosition("SS");
    const catcher = getFielderByPosition("C");
    const mainRollBtn = ut.$t("main-roll-btn");
    const batterObj = G.game.runners.find(r => r.player === batter);
    let hit;
    let aPos;
    let target;
    
    // 1) First to second, standing stop
    CustomEase.create("standUp", "M0,0 C0.04,0 0.08,0.024 0.12,0.057 0.197,0.121 0.273,0.218 0.35,0.319 0.455,0.458 0.56,0.607 0.665,0.757 0.777,0.915 0.888,1 1,1");
    
    // 2) First to second, slide
    CustomEase.create("slide", "M0,0 C0.04,0 0.08,0.02 0.12,0.05 0.197,0.106 0.273,0.193 0.35,0.285 0.501,0.465 0.651,0.667 0.802,0.866 0.868,0.953 0.934,1 1,1");
    
    // 3) Home to first, reaction then run through
    CustomEase.create("runThrough", "M0,0 C0.041,0 0.082,0 0.123,0 0.182,0 0.241,0.045 0.3,0.102 0.384,0.182 0.468,0.289 0.552,0.398 0.701,0.591 0.851,0.796 1,1");
    
    const randomFielder = () => {
        ut.randFrom(["1B", "2B", "3B", "SS", "LF", "CF", "RF"])
    }
    
    function prepareHit() {
        aPos = pos === "x" ? randomFielder() : pos;
        //const playHitList = anim.hitList[G.game.lastStat] ?? anim.hitList["out"];
        hit = anim.hitList[type][aPos].find(h => h.p >= Math.random());
        hit.x = anim.locations[hit.hitLoc].x;
        hit.y = anim.locations[hit.hitLoc].y;
        if (type === "2B") { hit.throw = "2ND" }
        if (type === "1B") { hit.throw = "1ST" }
        if (type === "3B") { hit.throw = "3RD" }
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
        hitSpeed = eventTimes[hit.hitLoc][hit.hitType];
        
        //Move target fielder to the ball
        target = getFielderByPosition(aPos);
        target.location = hit.hitLoc;
        
        fielderTime = eventTimes[hit.hitLoc][target.position];
        
        if (hit.throw) {
            transferSpeed = transferTimes[target.position][hit.hitType] + Number(hit.del ? hit.del : 0); // hit.throw ? transferTimes[target.position][hit.hitType] : 0;
            throwTime = eventTimes[hit.hitLoc][hit.throw] + (["LF", "CF", "RF"].includes(target.position) ? 0.5 : 0);
        } else {
            transferSpeed = 0;
            throwTime = 0;
        }
        totalField = fielderTime + throwTime + transferSpeed + REAX_TIME;
        totalRun = 0.3 + (batterObj.location - batterObj.el.dataset.location) * 4;
        
        if (hit.throw && totalField > totalRun) {
            const diff = totalField - totalRun + 0.1;
            const mult = 1 - diff / totalField;
            fielderTime *= mult;
            throwTime *= mult;
            transferSpeed *= mult;
            REAX_TIME *= mult;
            totalField = fielderTime + throwTime + transferSpeed + REAX_TIME;
            console.warn("diff fixed");
        }
        
        console.table({
            "hit type": hit.hitType,
            "hit loc": hit.hitLoc,
            "hit lands": hitSpeed,
            "fielder starts": REAX_TIME,
            "fielder arrives": fielderTime + REAX_TIME,
            "transfer": transferSpeed,
            "throw": throwTime,
            "total": fielderTime + throwTime + transferSpeed + REAX_TIME,
            "runner leaves": 0.3,
            "runner arrives": 0.3 + (batterObj.location - batterObj.el.dataset.location) * 4,
            "throw too early": (fielderTime + throwTime + transferSpeed + REAX_TIME) < (0.3 + (batterObj.location - batterObj.el.dataset.location) * 4)
        })
        
        //------
        hitSpeed = eventTimes[hit.hitLoc][hit.hitType];
        transferSpeed = transferTimes[target.position][hit.hitType];
        if (hit.del) {
            transferSpeed += hit.del;
            console.log("delay: " + hit.del)
        }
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
                    let throwParams = { loc: "1ST", dur: throwTime * 1000, transfer: transferSpeed * 1000 };
                    console.log("DISPATCH THROW");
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
            console.log("FIELDED")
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
import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js'
import { PlayText } from '../pbp.js'
gsap.registerPlugin(CustomEase)

/*


ball hit
runner go
fielders move
target delay -> target move.

on target move and ball hit finished:
handling delay
throw


1s delay before fielder moves
divide target fielder run time by 0.8 
add 1s to  outfield transfer time
consider cutoff... or slow throw by 0.7s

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

export async function playHit(type, pos = "x") {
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
    
    function prepareHit() {
        //Picks a fielder if none is given
        
        if (pos === "x") {
            if (type === "1B") {
                aPos = ut.randFrom(["1B", "2B", "3B", "SS", "LF", "CF", "RF"])
            } else if (type !== "HR") {
                aPos = ut.randFrom(["LF", "CF", "RF"])
            } else {
                aPos = "x";
            }
        } else {
            aPos = pos;
        }
        
        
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
        
        
        //Move target fielder to the ball
        hitSpeed = eventTimes[hit.hitLoc][hit.hitType];
        if (type !== "HR") {
            target = getFielderByPosition(aPos);
            target.location = hit.hitLoc;
            
            
            transferSpeed = transferTimes[target.position][hit.hitType] + Number(hit.del ? hit.del : 0); // hit.throw ? transferTimes[target.position][hit.hitType] : 0;
throwTime = eventTimes[hit.hitLoc][hit.throw] + (["LF", "CF", "RF"].includes(target.position) ? 0.5 : 0); //hit.throw ? eventTimes[hit.hitLoc]["1ST"] : 0;
//console.log("throw: " + throwTime)
fielderTime = eventTimes[hit.hitLoc][target.position];

totalField = fielderTime + throwTime + transferSpeed + REAX_TIME;
totalRun = 0.3 + (batterObj.location - batterObj.el.dataset.location) * 4;
            if (totalField < totalRun) {
                const diff = totalRun - totalField + 0.1;
                const mult = 1 + diff / totalField;
                fielderTime *= mult;
                throwTime *= mult;
                transferSpeed *= mult;
                REAX_TIME *= mult;
                totalField = fielderTime + throwTime + transferSpeed + REAX_TIME;
                console.warn("diff fixed");
            }
            //console.log(hit.hitType + hit.hitLoc)
            //console.log("hit: " + hitSpeed);
            //console.log("fielder: " + fielderTime);
            //console.log("transfer: " + transferSpeed);
            //console.log("throw: " + throwTime);
            //console.log("total: " + (fielderTime + throwTime + transferSpeed))
            console.table({
                "hit type": hit.hitType,
                "hit loc": hit.hitLoc,
                "hit lands": hitSpeed,
                "fielder starts": REAX_TIME,
                "fielder arrives": fielderTime + REAX_TIME,
                "fielder too early": fielderTime + REAX_TIME < hitSpeed,
                "transfer": transferSpeed,
                "throw": throwTime,
                "total": fielderTime + throwTime + transferSpeed + REAX_TIME,
                "runner leaves": 0.3,
                "runner arrives": 0.3 + (batterObj.location - batterObj.el.dataset.location) * 4,
                "throw too early": (fielderTime + throwTime + transferSpeed + REAX_TIME) < (0.3 + (batterObj.location - batterObj.el.dataset.location) * 4)
            })
            
            //fielderTime = fielderTime < hitSpeed ? hitSpeed + 0.5 : fielderTime;
            //console.log("transfer: " + transferSpeed);
            //target.dur = fielderTime;
        }
        
        
        
    }
    
    async function playOutcome() {
        ut.disable(mainRollBtn);
        
        tl.add(() => { anim.animateHit(hit.hitLoc, hit.hitType, false, hitSpeed) }, 0);
        tl.add("hitLanded", hitSpeed);
        const runnersTl = gsap.timeline();
        G.game.runners.forEach(r => {
            runnersTl.to(
                r.el,
                {
                    offsetDistance: `${r.location * 25}%`,
                    duration: (r.location - r.el.dataset.location) * (r.out ? 5.5 : 4),
                    ease: r.location === 1 ? "runThrough" : totalField - 0.6 < totalRun ? "slide" : "standUp"
                }, 0
            );
            if (r.location===4) runnersTl.add(() => r.score(),">");
        });
        tl.add(runnersTl, "<0.3")
        tl.add("runnersArrive", ">");
        tl.add(() => {
            if (type !== "HR") {
                const message = new PlayText(`${ut.caps(batter.name)} ${anim.PLAY_TYPES[type]} on a ${anim.HIT_TYPES[hit.hitType].noun} to ${positions[target.position].name} ${target.player.name}.`);
            } else {
                const message = new PlayText(`${ut.caps(batter.name)} ${anim.PLAY_TYPES[type]}.`);
            }
        }, '<');
        
        const fieldersTl = gsap.timeline();
        G.game.fielders.filter(f => f.position !== aPos).forEach(f => fieldersTl.add(() => { f.moveTo() }, 0));
        tl.add(fieldersTl, `${REAX_TIME}`);
        tl.add("fieldersOnBase");
        tl.to(getFielderByPosition(aPos).el, { left: `${hit.x}%`, top: `${hit.y}%`, duration: fielderTime }, `${REAX_TIME}`);
        tl.add("fielderArrives", ">");
        tl.add(() => { anim.animateHit(hit.throw, "T", false, throwTime) }, `>${transferSpeed}`);
        tl.add("throwSent", "<");
        tl.add("throwArrives", `>${throwTime}`);
        tl.add(() => { console.log(`hit landed: ${tl.time()}`) }, "hitLanded")
        tl.add(() => { console.log(`runners arrive: ${tl.time()}`) }, "runnersArrive")
        tl.add(() => { console.log(`fielder arrives: ${tl.time()}`) }, "fielderArrives");
        tl.add(() => { console.log(`throw sent: ${tl.time()}`) }, "throwSent");
        tl.add(() => { console.log(`throw arrives: ${tl.time()}`) }, "throwArrives");
        /*
        try {
            await ut.nextFrame();
            
            if (type !== "HR") {
                const message = new PlayText(`${ut.caps(batter.name)} ${anim.PLAY_TYPES[type]} on a ${anim.HIT_TYPES[hit.hitType].noun} to ${positions[target.position].name} ${target.player.name}.`);
            } else {
                const message = new PlayText(`${ut.caps(batter.name)} ${anim.PLAY_TYPES[type]}.`);
            }
            
            async function checkThrow() {
                if (target.position === "1B") {
                    target.location = "1ST";
                    await ut.delay(transferSpeed * 1000);
                    await target.moveTo((fielderTime) * 1000, true);
                } else if (hit.throw) {
                    console.log(transferSpeed * 1000)
                    let throwParams = { loc: hit.throw, dur: throwTime * 1000, transfer: transferSpeed * 1000 };
                    await target.throwTo(throwParams);
                    if (target.position !== "1B") {
                        const message = new PlayText(`${ut.caps(positions[target.position].name)} ${target.player.name} to ${positions["1B"].name} ${getFielderByPosition("1B").player.name}.`);
                    } else {
                        const message = new PlayText(`${ut.caps(positions[target.position].name)} ${target.player.name} to ${positions["P"].name} ${getFielderByPosition("P").player.name}.`)
                    }
                }
            }
            
            const hitP = anim.animateHit({ loc: hit.hitLoc, type: hit.hitType, out: false, dur: hitSpeed * 1000 });
            
            const runnerP = Promise.all(G.game.runners.map(async r => {
                await r.moveTo();
                if (r.location >= 4) r.score();
            }));
            
            const fielderP = Promise.all(G.game.fielders.filter(f => f.position !== aPos).map(f => f.moveTo()));
            
            const positionP = (async () => {
                if (type === "HR") return;
                await ut.delay(REAX_TIME*1000);
                await getFielderByPosition(aPos).moveTo(fielderTime * 1000);
                await checkThrow();
                
            });
            
            await Promise.all([hitP, runnerP, fielderP, positionP()]);
            
        } finally {
            
            ut.enable(mainRollBtn);
        }
        */
    }
    
    await prepareHit();
    playOutcome();
}
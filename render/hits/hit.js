import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js'
import { PlayText } from '../pbp.js'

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
const REAX_TIME = 0.75;

export async function playHit(type, pos = "x") {
    const ball = ut.$t("ball");
    const first = getFielderByPosition("1B");
    const second = getFielderByPosition("2B");
    const third = getFielderByPosition("3B");
    const short = getFielderByPosition("SS");
    const catcher = getFielderByPosition("C");
    const mainRollBtn = ut.$t("main-roll-btn");
    let hit;
    let aPos;
    let target;
    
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
        console.log(hit);
        console.log(eventTimes[hit.hitLoc])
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
        if (type !== "HR") {
            target = getFielderByPosition(aPos);
            target.location = hit.hitLoc;
        }
        hitSpeed = eventTimes[hit.hitLoc][hit.hitType];
        transferSpeed = transferTimes[target.position][hit.hitType] + Number(hit.del ? hit.del : 0); // hit.throw ? transferTimes[target.position][hit.hitType] : 0;
        throwTime = eventTimes[hit.hitLoc][hit.throw] + (["LF", "CF", "RF"].includes(target.position) ? 0.5 : 0); //hit.throw ? eventTimes[hit.hitLoc]["1ST"] : 0;
        console.log("throw: " + throwTime)
        fielderTime = eventTimes[hit.hitLoc][target.position] / SPEED_MULT;
        /*console.log(hit)
        //console.log(hit.hitType + hit.hitLoc)
        console.log("hit: " + hitSpeed);
        console.log("transfer: " + transferSpeed);
        console.log("throw: " + throwTime);
        console.log("fielder: " + fielderTime);
        console.log("total: " + (fielderTime + throwTime + transferSpeed))
        */
        //fielderTime = fielderTime < hitSpeed ? hitSpeed + 0.5 : fielderTime;
        console.log("transfer: " + transferSpeed);
        target.dur = fielderTime;
        
    }
    
    async function playOutcome() {
        ut.disable(mainRollBtn);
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
    }
    
    await prepareHit();
    playOutcome();
}
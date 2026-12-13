import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js'
import { PlayText } from '../pbp.js'

/*
4 pieces

1: ball movement
2: runner movement
3: fielder movement
4: throw movement
*/

export async function playFc(pos = "x") {
    const ball = ut.$t("ball");
    const first = getFielderByPosition("1B");
    const second = getFielderByPosition("2B");
    const third = getFielderByPosition("3B");
    const catcher = getFielderByPosition("C");
    const mainRollBtn = ut.$t("main-roll-btn");
    const lead = getRunnerByLocation(2, true);
    let hit;
    let aPos;
    let target;
    let secondThrow;
    
    function prepareHit() {
        //Picks a fielder if none is given
        
        if (pos === "x") {
            aPos = ut.randFrom(["1B", "2B", "3B", "SS", "LF", "CF", "RF"])
        } else {
            aPos = pos;
        }
        
        hit = anim.hitList["1B"][aPos].find(h => h.p >= Math.random());
        
        //Set default moves
        first.location = "1ST";
        second.location = "2ND";
        third.location = "3RD";
        catcher.location = "HOME";
        
        //Move target fielder to the ball
        
        target = getFielderByPosition(aPos);
        target.location = hit.hitLoc;
        
        
    }
    
    async function playOutcome() {
        
        async function checkThrow(thrower, loc) {
            await thrower.throwTo(loc);
            if (loc === "2ND") {
                const message2 = new PlayText(`${lead.player.name} out at second`);
                const message = new PlayText(`${positions[target.position].name.charAt(0).toUpperCase() + positions[target.position].name.slice(1)} ${target.player.name} to ${positions["2B"].name} ${getFielderByPosition("2B").player.name}.`);
                
            }
        }
        
        ut.disable(mainRollBtn);
        try {
            await ut.nextFrame();
            
            const hitP = anim.animateHit(hit.hitLoc, hit.hitType, false);
            const message = new PlayText(`${batter.name} reaches on a fielder's choice.`);
            const runnerP = Promise.all(G.game.runners.map(async r => {
                await r.moveTo();
                if (r.location >= 4) r.score();
            }));
            const fielderP = Promise.all(G.game.fielders.filter(f => f.position !== aPos).map(f => f.moveTo()));
            
            const positionP = hitP.then(() =>
                getFielderByPosition(aPos).moveTo()
            );
            
            const throwsP = (async () => {
                    await Promise.all([hitP, fielderP, positionP]);
                    await checkThrow(target, "2ND");
                    lead.runningOut(); 
                    await ut.delay(500); 
                    await checkThrow(getFielderByPosition("2B"), "1ST");
                    return true;
            })();
        
        await Promise.all([runnerP, throwsP]);
        
    } finally {
        ut.enable(mainRollBtn);
    }
}

await prepareHit();
playOutcome();
}
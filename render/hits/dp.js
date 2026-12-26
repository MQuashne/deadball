import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js';
import { PlayText } from '../pbp.js';

gsap.registerPlugin(CustomEase);
gsap.registerPlugin(GSDevTools);

export async function playDp(pos = "x") {
    let tl = gsap.timeline();
    const ball = ut.$t("ball");
    const first = getFielderByPosition("1B");
    const second = getFielderByPosition("2B");
    const third = getFielderByPosition("3B");
    const short = getFielderByPosition("SS");
    const catcher = getFielderByPosition("C");
    const mainRollBtn = ut.$t("main-roll-btn");
    const batterObj = G.game.runners.find(r => r.player === batter);
    const runner_reax = 0.3;
    const fielder_reax = 0.3;
    const hit_slow = 1.2;
    const target_fast = 0.8;
    let hit;
    let aPos;
    let target;
    let hitSpeed;
    let v;
    console.log("running now gidp");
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
        target = getFielderByPosition(aPos);
        hit = anim.hitList["fc"][aPos].find(h => h.p >= Math.random());

        target.location = hit.hitLoc;

        //Timeline Math

        v = {
            hitDur: eventTimes[hit.hitLoc][hit.hitType] * hit_slow,
            runnerDur: (batterObj.location - batterObj.el.dataset.location) * 5, //5 seconds per base for out
            targetDur: eventTimes[hit.hitLoc][target.position] * target_fast,
            fielderDur: eventTimes["3S"]["1B"],
            transferDur: transferTimes[target.position][hit.hitType],
            throwDur: eventTimes[hit.hitLoc]["2ND"],
            transfer2Dur: transferTimes["2B"]["T"],
            throw2Dur: eventTimes["4M"]["1ST"],
            returnDur: target.position === "1B" ? eventTimes[hit.hitLoc]["1B"] * target_fast : 0
        }
        v.hx = v.hitDur;
        v.r0 = runner_reax;
        v.r1 = v.r0 + v.runnerDur;
        v.f0 = fielder_reax;
        v.fa = v.f0 + v.fielderDur;
        v.fl = v.f0 + v.targetDur;
        v.fx = Math.max(v.hx, v.fl);
        v.fy = v.fx + v.transferDur;
        v.fz = v.fy + v.returnDur;
        v.p0 = Math.max(v.fy, v.fa);
        v.p1 = v.p0 + v.throwDur;

        hit.x = anim.locations[hit.hitLoc].x;
        hit.y = anim.locations[hit.hitLoc].y;

        //Move target fielder to the ball

        if (!hit.throw && hit.hitType !== "G" && v.fl > v.hx) {
            v.fl = v.hx - 0.1;
            console.warn("diff fixed");
        }

        console.table(v)

        //------

    }

    // remember: if ground ball throw to first
    async function playOutcome() {
        console.log("paying dp outcome")
        await prepareHit();
        ut.disable(mainRollBtn);

        tl.add(() => {
            anim.animateHit(hit.hitLoc, hit.hitType, false, v.hitDur);
        }, 0);

        const runnersTl = gsap.timeline();
        G.game.runners.forEach(r => {
            runnersTl.to(
                r.el,
                {
                    offsetDistance: `${r.location * 25}%`,
                    duration: (r.location - r.el.dataset.location) * (r.out ? 4.5 : 4),
                    ease: "slide"
                }, 0
            );
            runnersTl.add(() => {
                if (r.location === 4) {
                    r.score();
                    const scoreMessage = new PlayText(`${r.player.name} scores`);

                } else if (!r.out && r.location !== r.el.dataset.location && r !== batterObj) {
                    const runnerMessage = new PlayText(`${r.player.name} to ${anim.BASE_LOCATIONS[r.location].short}.`);
                }
            }, ">");
        });
        tl.add(runnersTl, `<${v.runner_reax}`);

        tl.add(() => {
            const message = new PlayText(`${batterObj.player.name} ${anim.HIT_TYPES[hit.hitType].verb} out to ${positions[target.position].name} ${target.player.name}.`);
        }, "<");

        const fieldersTl = gsap.timeline();
        G.game.fielders.filter(f => f.position !== aPos).forEach(f => fieldersTl.add(() => { f.moveTo() }, 0));
        tl.add(fieldersTl, fielder_reax);
        tl.to(target.el, { left: `${hit.x}%`, top: `${hit.y}%`, duration: v.targetDur }, fielder_reax);
        tl.add(() => {
            anim.animateHit("2ND", "T", false, v.throwDur);
            first.location = "1ST";
            first.moveTo();
        }, v.p0);
        tl.add(() => {
            getRunnerByLocation(2, true).runningOut();
        }, `>${v.throwDur}`);
        tl.add(() => {
            anim.animateHit("1ST","T", false, v.throw2Dur / 1.5);
        },`>${v.transfer2Dur / 2}`);
        tl.add(() => {
            batterObj.runningOut();
        },`>${v.throw2Dur / 1.5}`);

        //else
        //    tl.add(() => { const tMessage = target.position === "1B" ? new PlayText(`${ut.caps(positions[target.position].name)} ${target.player.name} to Pitcher ${getFielderByPosition("P").player.name}.`) : false }, "<");


        tl.add(() => { ut.enable(mainRollBtn) }, v.rx);
    }
    playOutcome();

}
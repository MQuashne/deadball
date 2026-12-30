
import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js';
import { PlayText } from '../pbp.js';
import { hitTime, runTime, throwTime } from '../../model/times.js';

gsap.registerPlugin(CustomEase)


export async function playHit(type = "1B", pos = "x") {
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
    const hit_slow = 0.8;
    const target_fast = 1.2;
    let hit;
    let aPos;
    let target;
    let hitSpeed;
    let v;
    let easeType;
    console.log("running now 12p");
    //Set default moves
    first.location = "1ST";
    second.location = "2ND";
    third.location = "3RD";
    catcher.location = "HOME";

    // 1) First to second, standing stop
    CustomEase.create("standUp", "M0,0 C0.04,0 0.08,0.024 0.12,0.057 0.197,0.121 0.273,0.218 0.35,0.319 0.455,0.458 0.56,0.607 0.665,0.757 0.777,0.915 0.888,1 1,1");

    // 2) First to second, slide
    CustomEase.create("slide", "M0,0 C0.04,0 0.08,0.02 0.12,0.05 0.197,0.106 0.273,0.193 0.35,0.285 0.501,0.465 0.651,0.667 0.802,0.866 0.868,0.953 0.934,1 1,1");

    // 3) Home to first, reaction then run through
    CustomEase.create("runThrough", "M0,0 C0.041,0 0.082,0 0.123,0 0.182,0 0.241,0.045 0.3,0.102 0.384,0.182 0.468,0.289 0.552,0.398 0.701,0.591 0.851,0.796 1,1");

    const randomFielder = () => {
        return ut.randFrom(["1B", "2B", "3B", "SS", "LF", "CF", "RF"])
    }

    function prepareHit() {
        aPos = pos === "x" ? randomFielder() : pos;
        target = getFielderByPosition(aPos);
        if (["RF", "2B", "1B"].includes(aPos)) {
            short.location = "2ND";
            second.location = "2B";
        } else {
            short.location = "SS";
            second.location = "2ND"
        }
        console.log(pos)
        console.log(aPos)
        hit = anim.hitList[type][aPos].find(h => h.p >= Math.random());

        //handle forced runners
        const FB = getRunnerByLocation(1);
        const SB = getRunnerByLocation(2);
        const TB = getRunnerByLocation(3);

        if (target.position === "1B" && hit.throw) {
            getFielderByPosition("P").location = "1ST";
        }
        target.location = hit.hitLoc;
        console.log(hit);
        //Timeline Math

        v = {
            pitchDur: 0.4,
            hitDur: hitTime(hit.hitType, hit.hitLoc) * hit_slow,
            runnerDur: (batterObj.location - batterObj.el.dataset.location) * 4,
            targetDur: runTime(hit.hitLoc, target.position) * target_fast,
            fielderDur: hit.throw ? target.position === "1B" ? runTime("P", "1ST") : runTime("1B", "1ST") : 0,
            transferDur: transferTimes[target.position][hit.hitType],
            throwDur: hit.throw ? throwTime(hit.hitLoc, hit.throw, target.position) : 0,
            returnDur: target.position === "1B" ? hit.throw ? 0 : runTime(hit.hitLoc, "1ST") * target_fast : 0
        }
        function calcV() {
            v.hx = v.pitchDur + v.hitDur;
            v.r0 = v.pitchDur + runner_reax;
            v.r1 = v.r0 + v.runnerDur;
            v.f0 = v.pitchDur + fielder_reax;
            v.fa = v.f0 + v.fielderDur;
            v.fl = v.f0 + v.targetDur;
            v.fx = Math.max(v.hx, v.fl);
            v.fy = v.fx + v.transferDur;
            v.fz = v.fy + v.returnDur;
            v.p0 = Math.max(v.fy, v.fa);
            v.p1 = v.p0 + v.throwDur;

            hit.x = anim.locations[hit.hitLoc].x;
            hit.y = anim.locations[hit.hitLoc].y;
        }
        calcV();

        if (!hit.throw && hit.hitType !== "G" && v.fl < v.hx) {
            v.targetDur = v.hx + 0.25;
            calcV();
            console.warn("catch diff fixed");
        }

        if (hit.throw && v.p1 < v.r1) {
            const adj = (v.r1 / v.p1 + 0.02);
            v.targetDur *= adj;
            v.transferDur *= adj;
            v.throwDur *= adj;
            v.fielderDur *= adj;
            calcV();
            console.warn("throw diff fixed")
        }

        console.table(v)

        //------

    }

    // remember: if ground ball throw to first
    async function playOutcome() {
        await prepareHit();
        ut.disable(mainRollBtn);

        tl.fromTo(
            ["#ball","#ball-shadow"],
            {
                left:"50%",
                opacity:1,
                top:`${anim.locations["P"].y}%`
            },
            {
                left:"50%",
                opacity:1,
                top:`${anim.locations["C"].y}%`,
                duration:v.pitchDur
            },
            0
        )
        tl.add(() => { anim.animateHit(hit.hitLoc, hit.hitType, false, v.hitDur) }, `>-${0.2}` /*v.pitchDur*/);

        const runnersTl = gsap.timeline();
        G.game.runners.forEach(r => {
            //easeType = r === batterObj ? "runThrough" : "slide";

            /*if (hit.hitType !== "G" && G.game.outs < 2 && r !== batterObj) {
                runnersTl.to(
                    r.el,
                    {
                        offsetDistance: `${r.el.dataset.location * 25 + 6}%`,
                        duration: 1.5,
                        ease: "standUp"
                    }, 0
                );
                runnersTl.to(
                    r.el,
                    {
                        offsetDistance: `${r.location * 25}%`,
                        duration: (r.location - r.el.dataset.location) * 4,
                        ease: ((r === batterObj && r.location === 1) || r.location === 4) ? "runThrough" : "slide"
                    }, v.hx
                );
            } else { */
            runnersTl.to(
                r.el,
                {
                    offsetDistance: `${r.location * 25}%`,
                    duration: (r.location - r.el.dataset.location) * 4,
                    ease: ((r === batterObj && r.location === 1) || r.location === 4) ? "runThrough" : "slide"
                }, 0
            );
            if (r !== batterObj && r.location !== 4) {
                runnersTl.add(() => {
                    const rtMessage = new PlayText(`${r.player.name} to ${anim.BASE_LOCATIONS[r.location].short}`)
                },">")
            }
            //}

            if (r.location === 4) runnersTl.add(() => r.score(), ">");
        });
        tl.add(runnersTl, v.pitchDur + v.runner_reax);

        tl.add(() => {
            const message = new PlayText(`${batterObj.player.name} ${anim.PLAY_TYPES[type]} on a ${anim.HIT_TYPES[hit.hitType].noun} to ${positions[target.position].name} ${target.player.name}.`);
        }, "<");

        const fieldersTl = gsap.timeline();
        G.game.fielders.filter(f => f.position !== aPos).forEach(f => fieldersTl.add(() => { f.moveTo() }, 0));
        tl.add(fieldersTl, v.pitchDur + fielder_reax);
        tl.to(target.el, { left: `${hit.x}%`, top: `${hit.y}%`, duration: v.targetDur }, fielder_reax);
        if (hit.throw) {
            tl.add(() => { anim.animateHit(hit.throw, "T", false, v.throwDur) }, v.p0);
        } else if (hit.hitType === "G") {
            tl.to(target.el, { left: `${anim.locations["1ST"].x}%`, top: `${anim.locations["1ST"].y}%`, duration: v.returnDur }, `>${v.transferDur}`);
            tl.to("#ball", { left: `${anim.locations["1ST"].x}%`, top: `${anim.locations["1ST"].y}%`, duration: v.returnDur }, `<`);
            tl.to("#ball-shadow", { left: `${anim.locations["1ST"].x}%`, top: `${anim.locations["1ST"].y}%`, duration: v.returnDur }, `<`);
        }
        tl.add(() => { ut.enable(mainRollBtn) }, v.rx);
    }
    if (type === "HR") {
        playHR();
    } else {
        playOutcome();
    }

    function playHR() {
        const tl = gsap.timeline();
        const hit = anim.hitList["HR"]["x"];
        tl.add(() => { anim.animateHit(hit.hitLoc, "F", false, 6) }, 0);


        const runnersTl = gsap.timeline();
        G.game.runners.forEach(r => {
            runnersTl.to(
                r.el,
                {
                    offsetDistance: `100%`,
                    duration: (r.location - r.el.dataset.location) * 4,
                    ease: "runThrough"
                }, 0
            );
            //}

            if (r.location === 4) runnersTl.add(() => r.score(), ">");
        });
        tl.add(runnersTl, `<0.2}`);

        tl.add(() => {
            const message = new PlayText(`${batterObj.player.name} ${anim.PLAY_TYPES[type]}!`);
        }, "<");


    }
}
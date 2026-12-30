
import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js';
import { PlayText } from '../pbp.js';

gsap.registerPlugin(CustomEase)


/*

Q1: throwing out ouor catching out?
 ball is hit
 runner reax then go at 5.5 s speed (maybe faster)
 all but target reax + go
 target reax + go to loc
     throwing out? get there just after not with enough time for throw (min of 
     catching out? get there before the ball
     

  no throw outs: get fielder there at least 0.5s before ball arrives

t0 = start 
h0 = ball hit
hx = ball stops

r0 = runner reacts
r1 = time to 1st

rx = runner out

f0 = field reacts
fa = fielder on base (infield)
fl = fielder at hit location
fx = fielder at ball
fy = fielder transferred
fz = fielder arrived after fy with ball

p0 = throw starts
p# = throw arrives at #

h0 = t0
hx = h0 + hitSpeed

r0 = t0+run_reax
rd = r0 + runTime (4 or more?)*d

f0 = t0 + field_reax
fa = f0 + fielderSpeed
fl =  f0 + fielderSpeed

fx = max(hx,fl)
if not throw: force fl<hx
all throws are ground ball, timing doesn't matter

||--TIMELINE SPLIT--||

case 1: throwing out from fielder not 1B:

fy = fx+transferSpeed
p0 = fy + [delay for 1B arrival?]
p1 = p0 + throwTime
fa(1B) <= p1 ) adjust chain somewhere if not, highly unlikely
rx = p1 for out
adjust either running speed or field www chain to make p1<r1


case 2: non-throwing out to fielder not 1B:
rx = hx
(throw to nearest? optional)


case 3: throwing out to 1B:
fa(P) = f0 + fielderSpeed (pitcher to 1st)
fy = fx+transferSpeed
p0 = fy + [delay for pitcher arrival?]
p1 = p0 + throwTime
faP <= p1
rx = p1
adjust either running speed or field chain to make p1<r1


case 4: non-throwing out to 1B:
fy = fx+transferSpeed
fz = fy + fielderSpeed[1B]
rx = fz
adjust as needed.




*/




export async function playOut(pos = "x") {
console.log(G)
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
    let easeType;
    console.log("running now 12p");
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
        hit = anim.hitList["out"][aPos].find(h => h.p >= Math.random());

        //handle forced runners
        const FB = getRunnerByLocation(1);
        const SB = getRunnerByLocation(2);
        const TB = getRunnerByLocation(3);
        if (FB && hit.hitType === "G") {
            console.log("force logic")
            FB.advance(1);
            if (SB) {
                SB.advance(1);
                if (TB) {
                    TB.advance(1);
                }
            }
        }

        if (target.position === "1B" && hit.throw) {
            getFielderByPosition("P").location = "1ST";
        }
        target.location = hit.hitLoc;

        console.log("commented")
        console.log(hit);
        //Timeline Math

        v = {
			pitchDur: 0.4,
            hitDur: eventTimes[hit.hitLoc][hit.hitType] * hit_slow,
            runnerDur: (batterObj.location - batterObj.el.dataset.location) * 4.5, //5 seconds per base for out
            targetDur: eventTimes[hit.hitLoc][target.position] * target_fast,
            fielderDur: hit.throw ? target.position === "1B" ? eventTimes["3S"]["PI"] : eventTimes["3S"]["1B"] : 0,
            transferDur: transferTimes[target.position][hit.hitType],
            throwDur: hit.throw ? eventTimes[hit.hitLoc][hit.throw] : 0,
            returnDur: target.position === "1B" ? hit.throw ? 0 : eventTimes[hit.hitLoc]["1B"] * target_fast : 0
        }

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

        tl.add(() => { anim.animateHit(hit.hitLoc, hit.hitType, false, v.hitDur) }, ">-0.2");

        const runnersTl = gsap.timeline();
        G.game.runners.forEach(r => {
            //easeType = r === batterObj ? "runThrough" : "slide";
            runnersTl.to(
                r.el,
                {
                    offsetDistance: `${r.location * 25}%`,
                    duration: (r.location - r.el.dataset.location) * (r.out ? 4.5 : 4),
                    ease: "slide"
                }, 0
            );
            if (hit.hitType !== "G") {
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
                    offsetDistance: `${r.el.dataset.location * 25}%`,
                    duration: .75
                }, v.fx
            );
        }
        if (r.location === 4) runnersTl.add(() => r.score(), ">");
    });
    tl.add(runnersTl, `<${v.runner_reax}`);

    tl.add(() => {
        const message = new PlayText(`${batterObj.player.name} ${anim.HIT_TYPES[hit.hitType].verb} out to ${positions[target.position].name} ${target.player.name}.`);
    }, "<");

    const fieldersTl = gsap.timeline();
    console.log(G.game.fielders);
    G.game.fielders.filter(f => f.position !== aPos).forEach(f => fieldersTl.add(() => { f.moveTo() }, 0));
    tl.add(fieldersTl, fielder_reax);
    tl.to(target.el, { left: `${hit.x}%`, top: `${hit.y}%`, duration: v.targetDur }, fielder_reax);
    if (hit.throw) {
        tl.add(() => { anim.animateHit(hit.throw, "T", false, v.throwDur) }, v.p0);
        tl.add(() => {
            //gsap.killTweensOf(batterObj.el);
            batterObj.runningOut();
        }, `>${v.throwDur}`);
        tl.add(() => { const tMessage = target.position === "1B" ? new PlayText(`${ut.caps(positions[target.position].name)} ${target.player.name} to Pitcher ${getFielderByPosition("P").player.name}.`) : false }, "<");

    } else if (hit.hitType !== "G") {
        tl.add(() => {
            batterObj.runningOut()
        }, v.fx);
    } else {
        tl.to(target.el, { left: `${anim.locations["1ST"].x}%`, top: `${anim.locations["1ST"].y}%`, duration: v.returnDur }, `>${v.transferDur}`);
        tl.to("#ball", { left: `${anim.locations["1ST"].x}%`, top: `${anim.locations["1ST"].y}%`, duration: v.returnDur }, `<`);
        tl.to("#ball-shadow", { left: `${anim.locations["1ST"].x}%`, top: `${anim.locations["1ST"].y}%`, duration: v.returnDur }, `<`);

        tl.add(() => { batterObj.runningOut() }, '>');
    }
    tl.add(() => { ut.enable(mainRollBtn) }, v.rx);


}
playOutcome();
}
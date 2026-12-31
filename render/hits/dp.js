import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js';
import { PlayText } from '../pbp.js';
import { hitTime, runTime, throwTime } from '../../model/times.js'

gsap.registerPlugin(CustomEase);
gsap.registerPlugin(GSDevTools);

//batter grounds into a double play, p-f1 to p-f2 [to p-f3]. r1 out at l1. r2 out at l2

export async function playDp(pos = "x") {
    let tl = gsap.timeline();
    const ball = ut.$t("ball");
    const ballShadow = ut.$t("ball-shadow");
    const first = getFielderByPosition("1B");
    const second = getFielderByPosition("2B");
    const third = getFielderByPosition("3B");
    const short = getFielderByPosition("SS");
    const catcher = getFielderByPosition("C");
    const pitcher = getFielderByPosition("P");
    const mainRollBtn = ut.$t("main-roll-btn");
    const batterObj = G.game.runners.find(r => r.player === batter);
    const runner_reax = 0.4;
    const fielder_reax = 0.2;
    const hit_slow = 1;
    const target_fast = 0.7;
    let hit;
    let aPos;
    let target;
    let hitSpeed;
    let v;
    let fielder1st;
    let fielder2nd;
    console.log("running now gidp");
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
        ut.randFrom(["1B", "2B", "3B", "SS", "LF", "CF", "RF"])
    }

    function prepareHit() {
        aPos = pos === "x" ? randomFielder() : pos;
        target = getFielderByPosition(aPos);

        if (["RF", "2B", "1B"].includes(aPos)) {
            short.location = "2ND";
            second.location = "2B";
            fielder2nd = short;

        } else {
            short.location = "SS";
            second.location = "2ND"
            fielder2nd = second;
        }



        hit = anim.hitList["dp"][aPos].find(h => h.p >= Math.random());

        if (hit.p3 === "P") {
            pitcher.location = "1ST";
            fielder1st = pitcher;
        } else {
            fielder1st = first;
        }

        fielder2nd.move = (aPos === hit.p2);
        if (aPos === hit.p2) {
            fielder2nd.move = true;
        }


        hit.x = anim.locations[hit.hitLoc].x;
        hit.y = anim.locations[hit.hitLoc].y;
        // firstBase.x = anim.locations["1ST"].x;
        //  firstBase.x = anim.locations["1ST"].y;
        //  secondBase.x = anim.locations["2ND"].x;
        // secondBase.x = anim.locations["2ND"].y;

        target.location = hit.hitLoc;

        //Timeline Math

        v = {
            pitchDur: 0.4,
            hitDur: hitTime(hit.hitType, hit.hitLoc) * hit_slow,
            runnerDur: (batterObj.location - batterObj.el.dataset.location) * 4.5, //5 seconds per base for out
            targetDur: runTime(target.position, hit.hitLoc) * target_fast,
            fielderDur: runTime("2B", "2ND") * target_fast, //Minimum time  for first receiver to be ready to receive throw
            pitcherDur: fielder1st === pitcher ? runTime("P", "1ST") * target_fast : 0,
            fbDur: target === first ? runTime(hit.hitLoc, "1ST") * target_fast : 0,
            transferDur: transferTimes[target.position][hit.hitType] * 0.5,
            return1Dur: fielder2nd.move ? runTime(hit.hitLoc, "2ND") * target_fast : 0,
            throwDur: fielder2nd.move ? 0 : throwTime(hit.hitLoc, "2ND", target.position),
            transfer2Dur: transferTimes["2B"]["T"] * 0.75,
            throw2Dur: throwTime("2ND", "1ST", fielder2nd.position)
        }
        v.hx = v.pitchDur + v.hitDur; // hit lands
        v.r0 = v.pitchDur + runner_reax; // runner starts
        v.r1 = v.r0 + v.runnerDur; // runner arrives
        v.f0 = v.pitchDur + fielder_reax; //fielders start
        v.fa = v.f0 + v.fielderDur; //fielders other than target arrive
        v.fl = v.f0 + v.targetDur; //Target arrives at hit
        v.fx = Math.max(v.hx, v.fl); //Target has ball at location (either could arrive first)
        v.fy = v.fx + v.transferDur; //Target has fielded ball
        v.p0 = Math.max(v.fy, v.fa); //Target ready for throw to 2nd and fielder ready to receive (throw 1 leaves)		
        v.fz = v.fy + v.return1Dur; //Target has run with ball to 2nd
        v.c1 = v.fy + v.throwDur; //First throw arrives at 2nd  
        v.o1 = Math.max(v.c1, v.fz); //First out made
        v.fw = Math.max(v.pitcherDur, v.p0 + v.fbDur); //fielder at 1st ready to receive
        v.p1 = Math.max(v.fz, v.c1 + v.transfer2Dur, v.fw); //second throw leaves (ran or transferred, and ready at 1st)
        v.p2 = v.p1 + v.throw2Dur; //Ball arrives at final fielder

        //Move target fielder to the ball

        if (!hit.throw && hit.hitType !== "G" && v.fl > v.hx) {
            v.fl = v.hx - 0.1;
            console.warn("diff fixed");
        }

        console.table(v)

        //------

    }

    async function playOutcome() {
        console.log("paying dp outcome")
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
        
				tl.add(() => {
            anim.animateHit(hit.hitLoc, hit.hitType, false, v.hitDur);
        }, ">-0.2");

        const runnersTl = gsap.timeline();
        G.game.runners.forEach(r => {
            runnersTl.to(
                r.el,
                {
                    offsetDistance: `${r.location * 25}%`,
                    duration: (r.location - r.el.dataset.location) * (r.out ? 4.5 : 4),
                    ease: r.location === 1 ? "runThrough" : "slide"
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
        tl.add(runnersTl, `<${runner_reax}`);

        tl.add(() => {
            const message = new PlayText(`${batterObj.player.name} ${anim.HIT_TYPES[hit.hitType].verb} to ${positions[target.position].name} ${target.player.name}.`);
        }, v.hx);
        console.log("outcomePlayed");

        /*
possible flows:

3b/2b/ss  throw to 2b/ss on 2nd, throw to 1b

2b/ss field, run to 2nd, throw to 1b

1b  throw to 2b/ss, throw to 1b

1b, throw to 2b/ss, throw to p
*/
        const fieldersTl = gsap.timeline();
        G.game.fielders.filter(f => f.position !== aPos).forEach(f => fieldersTl.add(() => { f.moveTo(); }, 0));
        tl.add(fieldersTl, v.f0);
        tl.to(target.el, {
            left: `${hit.x}%`,
            top: `${hit.y}%`,
            duration: v.targetDur
        }, v.f0);

        //take by self or throw to 2nd

        if (fielder2nd.move) {

            tl.add(() => {
                fielder2nd.el.dataset.location = hit.hitLoc;
                fielder2nd.location = "2ND";
                fielder2nd.moveTo();
            }, v.fy);

            tl.to(
                ball, { left: `${anim.locations["2ND"].x}%`, top: `${anim.locations["2ND"].y}%`, duration: v.return1Dur },
                "<"
            );

            tl.to(
                ballShadow, { left: `${anim.locations["2ND"].x}%`, top: `${anim.locations["2ND"].y}%`, duration: v.return1Dur },
                "<"
            )

        } else {
            tl.add(() => {
                anim.animateHit("2ND", "T", false, v.throwDur);
                if (target.position === "1B") {
                    first.el.dataset.location = hit.hitLoc;
                    first.location = "1ST";
                    first.moveTo();
                }
            }, v.p0);
        }

        tl.add(() => {
            const out1Message = new PlayText(`${getRunnerByLocation(2, true).player.name} out at 2nd. `)
            getRunnerByLocation(2, true).runningOut();
        }, v.o1);

        tl.add(() => {
            anim.animateHit("1ST", "T", false, v.throw2Dur);
        }, v.p1);

        tl.add(() => {
            const out2Message = new PlayText(`${batterObj.player.name} out at 1st. Double Play`)
            batterObj.runningOut();
            ut.enable(mainRollBtn)
        }, v.p2);
    }
    playOutcome();


}
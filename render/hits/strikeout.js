import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { eventTimes, transferTimes } from '../../model/eventTimes.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, getFielderByPosition, getRunnerByLocation } from '../../actions/game.js';
import * as anim from './animateHit.js';
import { positions } from '../../model/tables.js';
import { PlayText } from '../pbp.js';

export function playStrikeout() {
    console.log("playing")
    const kTl = gsap.timeline();
    kTl.fromTo(
        ["#ball", "#ball-shadow"],
        {
            left: "50%",
            opacity: 1,
            top: `${anim.locations["P"].y}%`
        },
        {
            left: "50%",
            opacity: 1,
            top: `${anim.locations["C"].y}%`,
            duration: 0.4
        },
        0
    );
    ut.$t("ball").dataset.location = "C";
    kTl.add(anim.animateThrow("C","3B","C"),"+=0.15");
	kTl.add(anim.animateThrow("3B","SS","3B"),"+=0.15");
    kTl.add(anim.animateThrow("SS","2B","SS"),"+=0.15");
    kTl.add(anim.animateThrow("2B","3B","2B"),"+=0.15");
    kTl.add(anim.animateThrow("3B","P","3B"),"+=0.15");

}
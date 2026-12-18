import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { play } from '../../render/animation.js'
import { PlayText } from '../../render/pbp.js'
import * as anim from '../../render/hits/animateHit.js'
import {pitcherStat, pitcher} from '../../actions/game.js'

export class Runner {
    constructor(player, location = 0) {
        this.player = player;
        this.location = location;
        this.out = false;
        this.attachRunnerEl();
    }
    
    
    attachRunnerEl() {
        const runDot = $n("div", ["runner"], $t("runners"));
        runDot.dataset.pid = this.player.personId;
        runDot.dataset.location = this.location;
        runDot.dataset.out = this.out;
        runDot.textContent = this.player.num;
        runDot.style.offsetDistance = `${this.location*100/4}%`;
        switch (this.player.BV) {
            case "BV+":
                runDot.classList.add("hi");
                break;
            case "PV-":
                runDot.classList.add("lo");
                break;
            default:
                runDot.classList.remove("lo");
                runDot.classList.remove("hi");
        }
        this.el = runDot;
    }
    
    remove(parent = G.game.runners) {
       
        this.el.remove();
        const index = parent.indexOf(this);
        if (index > -1) {
            parent.splice(index, 1);
        }
        this.parent = null;
    }
    
    advance(bases) {
        this.location = Math.min(this.location + Math.abs(bases), 4);
        this.out = bases < 0;
    }
    
    score() {
        store.update(state => {
            if (state.game.half === 2) {
                state.game.scoreboard[G.game.inning - 1][1].runs++;
                state.game.score[1]++
            } else {
                state.game.scoreboard[G.game.inning - 1][0].runs++;
                state.game.score[0]++
            }
        });
        store.emit("run:scored", this.player)
        if (this.earned) {
            pitcherStat(this.earned).ER++;
        }
        this.remove();
    }
    
    
    render() {
        this.el.getAnimations().forEach(a => a.cancel());
        this.el.dataset.location = this.location;
        this.el.dataset.out = this.out;
        this.el.style.offsetDistance = `${this.location * 25}%`;
    };
    
    async moveTo() {
        const from = Number(this.el.dataset.location);
        const to = this.location;
        this.el.dataset.location = to;
        this.el.dataset.out = this.out;
        if (to === from) return;
        if (to !==4 && from !==0 && !this.out) {
            new PlayText(`${this.player.name} to ${anim.BASE_LOCATIONS[to].name}`)
        }
        
        await play(
            this.el,
            [{ offsetDistance: `${from * 25}%` }, { offsetDistance: `${to * 25}%` }],
            {
                duration: this.out ? Math.abs(to - from) * 5500 : Math.abs(to - from) * 4000,
                easing: 'cubic-bezier(0.3, 0, 0.7, 1)',
                delay: from === 0 ? 300 : 0, //
            }
        );
    }
    
    async runningOut() {
        const current = this.el.getComputedStyle?.() ?? getComputedStyle(this.el);
        const now = parseFloat(getComputedStyle(this.el).offsetDistance);
        this.el.getAnimations().forEach(a => a.cancel()); // stop the in-flight move
        this.el.style.offsetDistance = `${now}%`;
        
        const target = Math.min(now + 5, this.location * 25);
        await play(
            this.el,
            [{ offsetDistance: `${now}%`, opacity: 1 }, { offsetDistance: `${target}%`, opacity: 0.5 }], { duration: 1000, easing: 'ease-out' }
        );
        this.recordOut();
    }
    
    recordOut() {
        store.update(state => {
            state.game.outs++; 
        }, ["player:out", this]);
        pitcherStat().outs++
       
        this.remove();
    }
}
import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom, play, delay } from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher } from '../../actions/game.js';
import { positions, locations, animateHit } from '../../render/hits/animateHit.js'
import { renderStatBox, lookupInSheet } from '../../render/renderStatBox.js'

export class Fielder {
    constructor(player, position = player.fieldPos) {
        this.player = player;
        this.position = position;
        this.location = position;
        this.attachFielderEl();
    }
    
    
    attachFielderEl() {
        const sideClass = fieldTeam === homeTeam ? "home" : "away";
        const fieldDot = $n("div", ["fielder" /*, sideClass*/ ], $t("fielders"));
        fieldDot.id = `field-${this.position}`
        fieldDot.dataset.pid = this.player.personId;
        fieldDot.dataset.pos = this.position;
        fieldDot.dataset.location = this.position; //fieldTeam === homeTeam ? "home" : "away";
        fieldDot.textContent = this.player.num;
        
        
        if (this.position !== "P") {
            if (this.player.D === "D+") { fieldDot.classList.add("hi"); }
            else if (this.player.D === "D-") {
                fieldDot.classList.add("lo")
            } else {
                fieldDot.classList.remove("hi");
                fieldDot.classList.remove("lo")
            };
        } else if (this.position === "P") {
            switch (this.player.PV) {
                case "PV+":
                    fieldDot.classList.add("hi");
                    break;
                case "PV-":
                    fieldDot.classList.add("lo");
                    break;
                default:
                    fieldDot.classList.remove("lo");
                    fieldDot.classList.remove("hi");
            }
        }
        this.el = fieldDot;
        this.reset();
        this.el.addEventListener("click", (e) => {
            if (e.target != this.el) return;
            
            
            
            let espnid
            
            
            
            
            
            renderStatBox(this);
            show($t("main-overlay"))
        })
    }
    
    pulse() {
        this.el.classList.add("def");
    }
    
    stopPulse() {
        this.el.classList.remove("def");
    }
    
    remove(parent = G.game.fielders) {
        this.el.remove();
        const index = parent.indexOf(this);
        if (index > -1) {
            parent.splice(index, 1);
        }
        this.parent = null;
    }
    
    async moveTo(dur = null, withBall = false) {
       
        const BASE_SPEED = 28;
        const from = { x: locations[this.el.dataset.location].x, y: locations[this.el.dataset.location].y };
        const to = { x: locations[this.location].x, y: locations[this.location].y };
        this.el.dataset.location = this.location;
        const xDist = Math.abs(from.x - to.x);
        const yDist = Math.abs(from.y - to.y);
        
        const dist = Math.sqrt((xDist) ** 2 + (yDist) ** 2);
        const speed = ["LF", "CF", "RF"].includes(this.position) ?
            ((xDist * BASE_SPEED / 1 + yDist * BASE_SPEED / 1) / (xDist + yDist)) : BASE_SPEED;
        
        //if ((from.x === to.x) && (from.y === to.y)) return;
        
        if (withBall) {
            animateHit({ loc: this.location, type: 'T', out: false, dur: dur ? dur : dist / (speed || 21) * 2000});
            
        }
        await play(
            this.el,
            [{ top: from.y + "%", left: from.x + "%" }, { top: to.y + "%", left: to.x + "%" }],
            {
                duration: dur ? dur : dist / (speed || 21) * 2000,
                //easing: 'cubic-bezier(0.3, 0, 0.7, 1)',
                //delay: from === 0 ? 300 : 0
            }
        )
        
    }
    
    async throwTo({ loc, dur = null, transfer = 350 }) {
        let c = 0;
        await delay(transfer);
        await animateHit({ loc: loc, type: "T", dur: dur, transfer: transfer });
    }
    
    reset() {
        this.stopPulse();
        this.location = this.position;
        this.moveTo();
    }
    
    /*  
      render() {
          const lastLoc = Number(this.el.dataset.location);
          const newLoc = this.location;
          this.el.style.transitionDuration = `${(newLoc-lastLoc) * 4000}ms`
          this.el.dataset.location = newLoc;
          this.el.dataset.out = this.out;
          if (this.location === 4) {
              on(this.el, 'transitionend', () => {
                  if (event.target !== this.el) return;
                  this.score();
              });
          }
          this.el.style.offsetDistance = `${newLoc*100/4}%`;
      };
      
     
      */
}
import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher } from '../../actions/game.js';

const runnerLayer = $t("runners");

export function renderRunners() {
    G.game.runners.forEach((runner) => {
        runner.render();
    })
}

/*const lastLoc = Number(runner.el.dataset.location);
        const newLoc = runner.location;
        runner.el.style.transitionDuration = `${(newLoc-lastLoc) * 2000}ms`
        runner.el.dataset.location = newLoc;
        runner.el.dataset.out = runner.out;
        if (newLoc === 4) {
            runner.el.addEventListener('transitionend', () => {
                if (event.target !== runner.el) return;
                runner.el.remove();
                //runScored(runner)
            }, { once: true });
        }
        // Update content if needed
        runner.el.style.offsetDistance = `${newLoc*100/4}%`;
        */

/*export function renderRunners() {
     const elements = document.querySelectorAll('.runner');
     const transitionPromises = Array.from(elements).flatMap(element =>
         element.getAnimations().map(animation => animation.finished)
     );
     
     //UPDATE RUNNERS
     const existingMap = new Map();
     for (const child of runnerLayer.children) {
         existingMap.set(child.dataset.pid, child);
     }
     G.game.runners.forEach((runner) => {
         let el = existingMap.get(String(runner.player.personId));
         if (!el) {
             // Create new element if it does not exist
             const runDot = $n("div", ["runner"], runnerLayer);
             runDot.dataset.pid = runner.player.personId;
             runDot.dataset.location = runner.location;
             runDot.dataset.out = runner.out;
             runDot.textContent = runner.player.num;
             runDot.style.offsetDistance = `${runner.location*100/4}%`;
             switch (runner.player.BV) {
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
             
         } else {
             // Remove from map so we know it was kept
             existingMap.delete(String(runner.player.personId));
             const lastLoc = Number(el.dataset.location);
             const newLoc = runner.location;
             el.style.transitionDuration = `${(newLoc-lastLoc) * 2000}ms`
             el.dataset.location = newLoc;
             el.dataset.out = runner.out;
             if (newLoc === 4) {
                 el.addEventListener('transitionend', () => {
                     if (event.target !== el) return;
                     el.remove();
                     //runScored(runner)
                 }, { once: true });
             }
             // Update content if needed
             el.style.offsetDistance = `${newLoc*100/4}%`;
         }
     });
     // Delete elements that are no longer in the array
     Promise.all(transitionPromises).then(() => {
         for (const el of existingMap.values()) {
             if (el.dataset.pid) {
                 el.remove();
             }
         }
     });
     
}
*/
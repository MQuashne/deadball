import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher } from '../../actions/game.js';



export function renderFielders() {
    fieldTeam.lineup.order.forEach((fi) => {
        if (fi.fieldPos !== "DH") {
            $t(`field-${fi.fieldPos}`).textContent = fi.num;
            if (fi.D === "D+") { $t(`field-${fi.fieldPos}`).classList.add("hi"); }
            else if (fi.D === "D-") {
                $t(`field-${fi.fieldPos}`).classList.add("lo")
            } else {
                $t(`field-${fi.fieldPos}`).classList.remove("hi");
                $t(`field-${fi.fieldPos}`).classList.remove("lo")
            };
            
            
            if ((G.game.process === "def" || G.game.process === "error") && fi.fieldPos === G.game.fielder.fieldPos) {
                $t(`field-${fi.fieldPos}`).classList.add("def");
            } else {
                $t(`field-${fi.fieldPos}`).classList.remove("def");
            }
        }
    })
}
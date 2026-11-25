import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../../util.js'
//import { modal } from '../main.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, buildPitchDie } from '../../actions/game.js';



export function renderPitcher() {
    buildPitchDie(pitcher);
    $t("pitcher-last").textContent = pitcher.last;
    $t("pitcher-first").textContent = pitcher.first;
    $t("pitch-logo").src = `public/assets/logos/${fieldTeam.tpLogo}.svg`;
    $t("pitcher-num").textContent = `#${pitcher.num}`;
    $t("pitcher-pos").textContent = pitcher.type;
    $t("pitcher-hand").textContent = pitcher.hand;
    $t("pitcher-ip").textContent = `${pitcher.ip} IP`;
    $t("pd-value").textContent = pitcher.tempPD;
    $t("pd-old").textContent = pitcher.PD === pitcher.tempPD ? "" : pitcher.PD;
    $t("pitcher-traits").replaceChildren();
    pitcher.traitsLong.forEach((tr) => {
        const trait = $n("div", ["stat-trait", "popup"], $t("pitcher-traits"));
        trait.textContent = tr
    });
    $t(`field-P`).textContent = pitcher.num;
    switch (pitcher.PV) {
        case "PV+":
            $t('field-P').classList.add("hi");
            break;
        case "PV-":
            $t('field-P').classList.add("lo");
            break;
        default:
            $t('field-P').classList.remove("lo");
            $t('field-P').classList.remove("hi");
    }
}
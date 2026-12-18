import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../../util.js'
//import { modal } from '../main.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, buildPitchDie } from '../../actions/game.js';
import { lookupInSheet } from '../renderStatBox.js'

const mainOverlay = $t("main-overlay");
const popup = $t("popup-box");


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
    pitcher.traits.forEach((tr) => {
        const trait = $n("div", ["stat-trait", "popup"], $t("pitcher-traits"));
        trait.textContent = pitcherTraits[tr].trait;
        trait.dataset.trait = tr;
        
        on(trait, "click", () => {
            const statBound = trait.getBoundingClientRect();
            popup.style.bottom = "unset";
            popup.style.left = `${statBound.left}px`;
            popup.style.top = `${statBound.top + 1.5*statBound.height}px`;
            mainOverlay.classList.add("clear");
            $t("popup-title").textContent = pitcherTraits[tr].trait;
            $t("popup-body").textContent = pitcherTraits[tr].effect;
            show(mainOverlay);
            show(popup);
            mainOverlay.addEventListener("click", () => {
                mainOverlay.classList.remove("clear");
                hide(mainOverlay);
                hide(popup);
            }, { once: true })
        })
    });
    $t("pitcher-photo").src = (`https://a.espncdn.com/combiner/i?img=/i/headshots/mlb/players/full/${pitcher.espnId}.png`);
    
    $t("field-caption-pitcher").textContent = `${pitcher.type}: ${pitcher.first[0]}. ${pitcher.last}`;
}

export const pitcherTraits = {
    "K+": { trait: "Strikeout Artist", effect: "-1 to opposing batter's BT. OBT is not affected.\n \nRecords a strikeout (K) on Out Table results of 3." },
    "GB+": { trait: "Groundball Machine", effect: " Records a ground ball to shortstop (6-3) on Out Table results of 2. If there is a runner on first, a double play is automatic.\n \n Increases Pitch Die one level (d20 max) with bases loaded." },
    "CN+": { trait: "Control Pitcher", effect: "-2 to opposing batter's OBT. BT is not affected." },
    "ST+": { trait: "Great Stamina", effect: "Wait one additional inning before losing levels on their Pitch Die due to fatigue." },
    "CN-": { trait: "Wild", effect: "+3 to opposing batter's OBT." }
}

export const pdExplain = {
    "threeScoreless": { desc: "Pitched three consecutive scoreless innings", sym: "+" },
    "jamEscape": { desc: "Escaped a bases-loaded no-out jam with no runs", sym: "+" },
    "threeUpDown": { desc: "Three up, three Ks", sym: "+" },
    "gbLoaded":{desc: "Groundball Machine with bases loaded", sym: "+"},
    "handBonus": { desc: "Same-handed batter", sym: "+" },
    "threeRunInning": { desc: "Allowed 3+ runs in an inning", sym: "-" },
    "fourRunTwoInning": { desc: "Allowed 4+ runs in two innings", sym: "-" },
    "runsOverFour": { desc: "Runs over four", sym: "-" },
    "inningsOverSix": { desc: "Innings pitched  over six", sym: "-" },
    "rpRuns": { desc: "Runs allowed", sym: "-" },
    "rpThreeOuts": { desc: "Three outs", sym: "-" }
}

export function explainPD() {
    const pdBox = $t("pitcher-pd-values");
    const pdBound = pdBox.getBoundingClientRect();
    popup.style.bottom = "unset";
    popup.style.left = `${pdBound.left}px`;
    popup.style.top = `${pdBound.top + 1.5*pdBound.height}px`;
    mainOverlay.classList.add("clear");
    $t("popup-title").textContent = `Pitch Die`;
    $t("popup-body").textContent = "";
    const basePD = $n("div", "pd-line", $t("popup-body"));
    basePD.textContent = `Base Die: ${pitcher.PD}`;
    Object.keys(pitcher.pdImpacts).forEach(k => {
        if (pitcher.pdImpacts[k] === 0) return;
        const pdLine = $n("div", "pd-line", $t("popup-body"));
        pdLine.textContent = `${pdExplain[k].sym}${pitcher.pdImpacts[k]}${'\u00A0'.repeat(4)}${pdExplain[k].desc}`;
    });
    const newPD = $n("div", "pd-line", $t("popup-body"));
    newPD.textContent = `Current Die: ${pitcher.tempPD}`;
    show(mainOverlay);
    show(popup);
    mainOverlay.addEventListener("click", () => {
        mainOverlay.classList.remove("clear");
        hide(mainOverlay);
        hide(popup);
    }, { once: true })
}
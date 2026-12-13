import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../../util.js'
//import { modal } from '../main.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, buildBatterSkill } from '../../actions/game.js';
import { lookupInSheet } from '../renderStatBox.js'

const mainOverlay = $t("main-overlay");
const popup = $t("popup-box");


export function renderBatter() {
    buildBatterSkill(batter);
    $t("batter-last").textContent = batter.last;
    $t("batter-first").textContent = batter.first;
    $t("bat-logo").src = `public/assets/logos/${batTeam.tpLogo}.svg`;
    $t("batter-num").textContent = `#${batter.num}`;
    $t("batter-pos").textContent = batter.fieldPos;
    $t("batter-hand").textContent = batter.hand;
    $t("bt-value").textContent = batter.tempBT;
    $t("obt-value").textContent = batter.tempOBT;
    $t("bt-old").textContent = batter.BT === batter.tempBT ? "" : batter.BT;
    $t("obt-old").textContent = batter.OBT === batter.tempOBT ? "" : batter.OBT;
    $t("batter-traits").replaceChildren();
    
    batter.traits.forEach((tr) => {
        const trait = $n("div", ["stat-trait", "popup"], $t("batter-traits"));
        trait.textContent = batterTraits[tr].trait;
        trait.dataset.trait = tr;
        
        on(trait, "click", () => {
            const statBound = trait.getBoundingClientRect();
            console.log(statBound)
            mainOverlay.classList.add("clear");
            $t("popup-title").textContent = batterTraits[tr].trait;
            $t("popup-body").textContent = batterTraits[tr].effect;
            
            popup.style.left = `${statBound.x}px`;
            popup.style.bottom = `calc(100vh - ${statBound.y - 0.5*statBound.height}px)`;
            popup.style.top = "unset";
            
            show(mainOverlay);
            show(popup);
            mainOverlay.addEventListener("click", () => {
                mainOverlay.classList.remove("clear");
                hide(mainOverlay);
                hide(popup);
            }, { once: true })
        })
    });
    
    
    //$t("batter-photo").src = (`https://a.espncdn.com/combiner/i?img=/i/headshots/mlb/players/full/${batter.espnId}.png`);
   
    
    $t("field-caption-batter").textContent = `${batTeam.lineup.order.findIndex((p) => p===batter)+1}: ${batter.first[0]}. ${batter.last}`;
}






export const batterTraits = {
    "P+": { trait: "Power Hitter", effect: "+1 when rolling on Hit Table" },
    "P++": { trait: "Elite Power Hitter", effect: "+2 when rolling on Hit Table." },
    "C+": { trait: "Contact Hitter", effect: `On Hit Table rolls of 1-2, batter doubles. Runners advance 2. Do not roll for DEF.
    
    +1 when rolling to bunt.
    
    +10 to BT/OBT when rolling for the Hit & Run play.` },
    "S+": { trait: "Speedy Runner ", effect: `On a Hit Table roll of 1, batter doubles. Runners advance 2. Do not roll for DEF.
    
    On a Hit Table roll of 2, batter triples. Do not roll for DEF.
    
    +1 when rolling to steal a base.
    
    Can attempt to steal home from third base. Roll d8. On a roll of 8, Speedy Runner steals home.` },
    "D+": { trait: "Great Defender", effect: "+1 when rolling for DEF. If a catcher, -1 to all opposing stolen base rolls." },
    "T+": { trait: "Tough Player", effect: `When rolling on Injury Table, may reroll dice one time.
    
Aging roll modifier never goes below -3.` },
    "P-": { trait: "Weak Hitter", effect: "-1 when rolling on Hit Table" },
    "P--": { trait: "Extra Weak Hitter", effect: " -2 when rolling on Hit Table." },
    "C-": { trait: "Free Swinger", effect: `-3 to BT/OBT when batting with runners on 2nd or 3rd base.
        
-1 when rolling to bunt.

No bonus to BT/OBT when rolling for the Hit & Run play.` },
    "S-": { trait: "Slow Runner", effect: "-2 when rolling to steal" },
    "D-": { trait: "Poor Defender", effect: `- 1 when rolling for DEF. If a catcher, +1 to all opposing stolen base rolls.` }
}
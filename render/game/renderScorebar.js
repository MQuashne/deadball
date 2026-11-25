import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../../util.js'
//import { modal } from '../main.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher } from '../../actions/game.js';



const logoAwayDiv = $t("game-away-logo");
const logoHomeDiv = $t("game-home-logo");
const scoreHomeDiv = $t("game-home-score");
const scoreAwayDiv = $t("game-away-score");
const awayScoreLogo = $t("away-score-logo");
const homeScoreLogo = $t("home-score-logo");



function renderScorebug() {
    logoHomeDiv.style.background = homeTeam.tp;
    homeScoreLogo.src = `public/assets/logos/${homeTeam.tpLogo}.svg`
    logoAwayDiv.style.background = awayTeam.tp;
    awayScoreLogo.src = `public/assets/logos/${awayTeam.tpLogo}.svg`;
    scoreAwayDiv.style.background = awayTeam.tp;
    scoreAwayDiv.style.color = awayTeam.tpText;
    scoreHomeDiv.style.background = homeTeam.tp;
    scoreHomeDiv.style.color = homeTeam.tpText;
    scoreAwayDiv.textContent = G.game.score[0];
    scoreHomeDiv.textContent = G.game.score[1];
}



function renderInning() {
    const inningNum = $t("inning-num");
    const inningTop = $t("inning-top");
    const inningBottom = $t("inning-bottom");
    
    inningNum.textContent = G.game.inning;
    if (G.game.half === 1) {
        show(inningTop);
        hide(inningBottom);
    } else {
        hide(inningTop);
        show(inningBottom);
    }
}



function renderOuts() {
    for (let i = 0; i < 2; i++) {
        const outPips = $a("out-pip");
        
        G.game.outs >= i + 1 ? outPips[i].classList.add("out-on") : outPips[i].classList.remove("out-on");
    }
}


export function renderScorebar() {
    renderScorebug();
    renderInning();
    renderOuts();
}
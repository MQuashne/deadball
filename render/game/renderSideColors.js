import { $n, $t, $c, $a, $cl, on, randInt, hide, show, enable, disable, notifyBox, randFrom } from '../../util.js'
//import { modal } from '../main.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'
import { teams } from '../../model/teams.js'
import { teamUnis, teamNames, leagueNames, evergreenJerseys } from '../../dice/assets/teamColors.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher } from '../../actions/game.js';



export function renderSideColors() {
    const cssVariables = {
        '--field-tp': fieldTeam.tp,
        '--field-ts': fieldTeam.ts,
        '--field-td': fieldTeam.td,
        '--field-tl': fieldTeam.tl,
        '--field-tp-text': fieldTeam.tpText,
        '--field-ts-text': fieldTeam.tsText,
        '--field-td-text': fieldTeam.tdText,
        '--field-tl-text': fieldTeam.tlText,
        '--bat-tp': batTeam.tp,
        '--bat-ts': batTeam.ts,
        '--bat-td': batTeam.td,
        '--bat-tl': batTeam.tl,
        '--bat-tp-text': batTeam.tpText,
        '--bat-ts-text': batTeam.tsText,
        '--bat-td-text': batTeam.tdText,
        '--bat-tl-text': batTeam.tlText,
    }
    
    Object.entries(cssVariables).forEach(([key, value]) => {
        document.documentElement.style.setProperty(key, value);
    });
    
    [batTeam, fieldTeam].forEach((t) => {
        const side = t === batTeam ? "bat" : "field";
        const uni = evergreenJerseys["MLB"][t.code][t === homeTeam ? "Home" : "Away"]
        if (uni.stripe === "" || uni.stripe === uni.jersey) {
            document.documentElement.style.setProperty(`--${side}-die-bg-color`, uni.jersey);
        } else {
            document.documentElement.style.setProperty(`--${side}-die-bg-color`, `linear-gradient(90deg,${uni.jersey} 0%, ${uni.jersey} 5%, ${uni.stripe}a0 6%, ${uni.jersey} 7%, ${uni.jersey} 35%, ${uni.stripe}a0 36%, ${uni.jersey} 37%, ${uni.jersey} 65%, ${uni.stripe}a0 66%, ${uni.jersey} 67%, ${uni.jersey} 95%, ${uni.stripe}a0 96%, ${uni.jersey} 97%, ${uni.jersey} 100%)`)
        }
        
        document.documentElement.style.setProperty(`--${side}-die-font-color`, uni.text);
        document.documentElement.style.setProperty(`--${side}-die-outline-color`, uni.outline ||= "#ffffff00");
    });
    
    homeTeam.uni = evergreenJerseys["MLB"][homeTeam.code]["Home"];
    awayTeam.uni = evergreenJerseys["MLB"][awayTeam.code]["Away"];
}

function getTeams() {
    const homeTeam = G.game.home ? G.thisTeam : G.game.opponent;
    const awayTeam = G.game.home ? G.game.opponent : G.thisTeam;
    const fieldTeam = ((G.game.home && G.game.half === 1) || (G.game.away && G.game.half === 2)) ? G.thisTeam : G.game.opponent;
    const batTeam = fieldTeam === G.thisTeam ? G.game.opponent : G.thisTeam;
    return [homeTeam, awayTeam, fieldTeam, batTeam]
}
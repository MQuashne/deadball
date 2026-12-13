import * as ut from '../../util.js'
import { G } from '../../model/game.js'
import { store } from '../../model/store.js'

const pbpBox = ut.$t("play-by-play-box");
let c;

export class PlayText {
    constructor(message, timeout = 10000, tapClose = true) {
        this.message = message;
        this.timeout = timeout;
        this.tapClose = tapClose;
        this.el = this.build();
        if (tapClose) {
            ut.on(this.el,"click",() => {
                this.el.remove();
            })
        }
    }
    
    build() {
       const line = ut.$n("div", ["pbp-line", "enter"], pbpBox);
        line.textContent = this.message;
        setTimeout( () => {
           line.classList.remove("enter");
        }
        ,10)
        setTimeout(() => {
            ut.on(line, "transitionend", (e) => {
                if (e.target === line) {
                    line.remove()
                } else return;
            });
            line.classList.add("enter");
        }, this.timeout);
        return line;
    }
}
//name clone
//clone.root is main div
//Batter, Fielder (border color diff), Pitcher

import * as ut from '../util.js'
import { G } from '../model/game.js'
import { store } from '../model/store.js'
import { homeTeam, awayTeam, fieldTeam, batTeam, batter, pitcher, updatePeople } from '../actions/game.js';

export function renderStatBox(plyr) {
    
    const statBox = ut.$cl("stat-box-batter");
    statBox.root.classList.add("field-surface");
    //statBox.photo.src = `https://img.mlbstatic.com/mlb-photos/image/upload/w_213,d_people:generic:headshot:silo:current.png,q_auto:best,f_auto/v1/people/${plyr.player.personId}/headshot/silo/current`
    lookupInSheet(plyr.player.personId).then(result => {
        statBox.photo.src = (`https://a.espncdn.com/combiner/i?img=/i/headshots/mlb/players/full/${result}.png`);
    })
    statBox.last.textContent = plyr.player.last;
    statBox.first.textContent = plyr.player.first;
    statBox.logo.src = `public/assets/logos/${fieldTeam.tpLogo}.svg`;
    statBox.num.textContent = `#${plyr.player.num}`;
    statBox.pos.textContent = plyr.position;
    statBox.hand.textContent = plyr.player.hand;
    statBox.BT.textContent = plyr.player.BT;
    statBox.OBT.textContent = plyr.player.OBT;
    statBox.traits.replaceChildren();
    plyr.player.traitsLong.forEach((tr) => {
        const trait = ut.$n("div", "stat-trait", statBox.traits);
        trait.textContent = [tr];
    });
    if (plyr.player.D === "D+") { statBox.surface.classList.add("hi"); }
    else if (plyr.player.D === "D-") {
        statBox.surface.classList.add("lo")
    } else {
        statBox.surface.classList.remove("hi");
        statBox.surface.classList.remove("lo")
    };
    ut.$t("main-overlay").appendChild(statBox.root)
}


//https://www.baseball-reference.com/req/202610290/images/headshots/4/42de9b3f_mlbam.jpg


export async function lookupInSheet(searchValue) {
   /* const sheetId = "1JgczhD5VDQ1EiXqVG-blttZcVwbZd5_Ne_mefUGwJnk";
    const sheetName = "PLAYERIDMAP";
    // Query Column B where Column A matches your search value
    const query = encodeURIComponent(`SELECT S WHERE K = ${searchValue}`);
    
    const url = `https://docs.google.com/spreadsheets/u/0/d/1JgczhD5VDQ1EiXqVG-blttZcVwbZd5_Ne_mefUGwJnk/gviz/tq?tq=${query}`;
  
    
   const q = encodeURIComponent(`SELECT * WHERE A = "crookji01"`);
    const query2 = encodeURIComponent(`SELECT S WHERE A = "${"crowape01"}"`);
//const url2 = `https://docs.google.com/spreadsheets/u/0/d/1JgczhD5VDQ1EiXqVG-blttZcVwbZd5_Ne_mefUGwJnk/gviz/tq?tq=${query2}`;
const url2 = `https://docs.google.com/spreadsheets/u/0/d/1JgczhD5VDQ1EiXqVG-blttZcVwbZd5_Ne_mefUGwJnk/gviz/tq?gid=0&tq=${query2}`;
    
    const response = await fetch(url2);
    const text = await response.text();
    console.log(url2)
    
   
    
    // Strip the Google Visualization wrapper text to extract valid JSON
    const jsonString = text.substring(47).slice(0, -2);
    
   
    
    // Extract the first matching result
    if (data.table.rows.length > 0) {
        return data.table.rows[0].c[0].v;
    }
    return null; // Not found
    */
    
    
}

const SHEET_ID = "1JgczhD5VDQ1EiXqVG-blttZcVwbZd5_Ne_mefUGwJnk";
const GID = "0";

function parseCSV(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}
/*
export async function loadLookup() {
    /*
    const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${GID}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = parseCSV(await res.text());
    
    const lookup = {};
    for (const r of rows.slice(1)) { // skip header row
        const mlbId = (r[10] || "").replace(/[^\d]/g, ""); // K = index 10
        if (mlbId) lookup[mlbId] = r[18]; // S = index 18
    }
    return lookup;
    
}
*/
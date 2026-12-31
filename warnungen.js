// Reisewarnungen des Auswärtigen Amts. Länder mit voller Reisewarnung blendet die Zielauswahl aus, bei Teilreisewarnung steht ein Hinweis dabei.
// Der Stand unten ist fest eingebaut. Neuere Daten kommen aus reisewarnungen.json, die bei GitHub täglich aktualisiert werden kann.
"use strict";

const WARN_LAGER = "fernseiten.warnungen", WARN_LISTE = "https://www.auswaertiges-amt.de/2626";
let warnungen = {"stand":"2026-12-31","voll":{"AF":204692,"BY":201904,"CF":226450,"CU":212208,"HT":205048,"IQ":202738,"IR":202396,"LY":219624,"ML":208258,"MM":212100,"NE":226384,"PS":203674,"RU":201536,"SA":202298,"SD":203266,"SO":203132,"SS":244250,"SY":204278,"UA":201946,"YE":202260},"teil":{"AM":201872,"AZ":201888,"BF":212336,"BI":222614,"BJ":208984,"CD":203202,"CI":209460,"CM":208874,"CO":201516,"DZ":219044,"EG":212622,"ER":226176,"ET":209504,"GH":203372,"IN":205998,"JP":213032,"KE":208058,"KH":220008,"LB":204048,"MR":219190,"MZ":221782,"NG":205788,"PH":212492,"PK":204974,"TD":225774,"TG":213850,"TH":201558,"VE":224982}};

/** Nimmt nur vollständige Daten an, sonst bleibt der letzte gute Stand. */
function warnungenLesen(x) {
  const gut = o => o && typeof o === "object" && !Array.isArray(o) && Object.entries(o).every(([c, id]) => /^[A-Z]{2}$/.test(c) && Number.isInteger(id));
  return x && /^\d{4}-\d{2}-\d{2}$/.test(x.stand) && gut(x.voll) && gut(x.teil) && Object.keys(x.voll).length ? { stand: x.stand, voll: x.voll, teil: x.teil } : null;
}
function warnungenNehmen(x) {
  const neu = warnungenLesen(x);
  if (!neu || neu.stand <= warnungen.stand) return false;
  const anders = JSON.stringify([neu.voll, neu.teil]) !== JSON.stringify([warnungen.voll, warnungen.teil]);
  warnungen = neu;
  return anders;
}
try { warnungenNehmen(JSON.parse(localStorage.getItem(WARN_LAGER))); } catch {}

/** Auf GitHub Pages liegt die frischste Datei direkt im Projekt, auch wenn die Seite selbst noch nicht neu gebaut ist. */
function warnQuellen() {
  const l = ["reisewarnungen.json"], name = /^([\w-]+)\.github\.io$/.exec(location.hostname);
  if (name) {
    const teile = location.pathname.replace(/[^/]*$/, "").split("/").filter(Boolean), projekt = teile.shift() || location.hostname;
    l.push(`https://raw.githubusercontent.com/${name[1]}/${projekt}/HEAD/${teile.map(t => t + "/").join("")}reisewarnungen.json`);
  }
  return l;
}
async function warnungenHolen() {
  const alle = await Promise.all(warnQuellen().map(u => fetch(u, { cache: "no-cache" }).then(a => (a.ok ? a.json() : null)).catch(() => null)));
  const neu = alle.map(warnungenNehmen).some(Boolean);
  try { localStorage.setItem(WARN_LAGER, JSON.stringify(warnungen)); } catch {}
  return neu;
}

const vollWarnung = c => c in warnungen.voll, teilWarnung = c => c in warnungen.teil;
const warnSeite = c => `https://www.auswaertiges-amt.de/${warnungen.voll[c] || warnungen.teil[c]}`;
const warnStand = () => `Stand ${datum(warnungen.stand, true)}`;
const warnAlt = () => tagPlus(warnungen.stand, 14) < heute();
const VERSICHERT = "Viele Reiseversicherungen zahlen dort nicht. Lies vor dem Buchen deine Bedingungen.";

/** Kasten unter den gewählten Ländern und im Bereich „Vorher“. */
function warnKasten(laender) {
  const zeile = (c, art, text) => `<div class="warnkasten"><span>${ZEICHEN.warnung}</span><div><b>${art}: ${esc(landName(c))}</b><p>${text} ${VERSICHERT}</p><p>${nachDraussen(warnSeite(c), "Lage beim Auswärtigen Amt ansehen")}</p></div></div>`;
  return laender.filter(vollWarnung).map(c => zeile(c, "Reisewarnung", "Das Auswärtige Amt warnt vor Reisen in das ganze Land.")).join("")
    + laender.filter(teilWarnung).map(c => zeile(c, "Teilreisewarnung", "Das Auswärtige Amt warnt vor Reisen in einzelne Regionen.")).join("");
}
const warnFuss = () => `<p class="leise klein">Reisewarnungen: ${nachDraussen(WARN_LISTE, "Auswärtiges Amt")}, ${warnStand()}.${warnAlt() ? " Der Stand ist älter als zwei Wochen, schau vor dem Buchen dort nach." : ""}</p>`;

// Startbild, Reiseliste und die drei Abschnitte einer Reise: Planen, Unterwegs, Erinnern.
"use strict";

const bildchen = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BEREICH_BILD = Object.fromEntries(Object.entries({
  route: '<circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="5.5" r="2.5"/><path d="M8.500 18.500H15a3.500 3.500 0 0 0 0-7H9a3 3 0 0 1 0-6h6.500"/>',
  verbindungen: '<path d="M10.500 13.500 3 11l1.500-1.500 7 .5 4.800-4.800c1-1 2.700-1.300 3.300-.7s.3 2.300-.7 3.300L14.100 12.500l.5 7L13 21Z"/>',
  kosten: '<rect x="3" y="6" width="18" height="13" rx="2.500"/><path d="M3 10.500h18M7 15h3"/>',
  buchen: '<rect x="4.500" y="5" width="15" height="15.500" rx="2.500"/><path d="M9 3.500v3M15 3.500v3m-6 6.700 2.300 2.300 4-4.500"/>',
  vorher: '<rect x="4" y="8" width="16" height="12" rx="2.500"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 12v4M15 12v4"/>',
  experte: '<path d="M4 6.500A2.500 2.500 0 0 1 6.500 4h11A2.500 2.500 0 0 1 20 6.500v7a2.500 2.500 0 0 1-2.500 2.500H11l-4.500 4v-4A2.500 2.500 0 0 1 4 13.500ZM8.500 8.500h7M8.500 11.700h4.500"/>',
  magazin: '<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500ZM12 6.500V20"/>',
  angaben: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  unterwegs: '<circle cx="12" cy="12" r="8.500"/><path d="m15.500 8.500-2 5-5 2 2-5Z"/>',
  kasse: '<path d="M4 8.500A2.500 2.500 0 0 1 6.500 6H18v3m-14-.5V17a2.500 2.500 0 0 0 2.500 2.500H20V9H6"/><path d="M16.500 14h.01"/>',
  tagebuch: '<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><circle cx="9" cy="10" r="1.600"/><path d="m4 17 5-4 3.500 3 3-2.500 4.500 4"/>',
  neu: '<path d="M12 5v14M5 12h14"/>', regeln: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>',
  pfeil: '<path d="M5 12h14M13 6l6 6-6 6"/>', haken: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
}).map(([k, d]) => [k, bildchen(d)]));

// ---------- Leiste unten ----------
const fussnav = akt => `<nav class="fussnav" aria-label="FernSeiten"><button class="wortmarke" data-a="weg" data-w="">FernSeiten</button>${[["reisen", "Reisen", "unterwegs", "weg"], ["neu", "Neu", "neu", "neu"], ["tagebuch", "Tagebuch", "tagebuch", "weg"], ["regeln", "Regeln", "regeln", "regelnAuf"]].map(([w, name, bild, a]) => `<button class="ziel" data-a="${a}" data-w="${w}" ${akt === w ? 'aria-current="page"' : ""}>${BEREICH_BILD[bild]}<span>${name}</span></button>`).join("")}</nav>`;

// ---------- Startbild ----------
function startseite() {
  return `<div class="start"><picture><source media="(min-aspect-ratio: 1/1)" srcset="start-breit.jpg"><img src="start-hoch.jpg" alt="Paar von hinten, Hand in Hand am Strand bei Sonnenuntergang, daneben schräge Palmen"></picture><div class="startschatten"></div>
<div class="starttext"><div><h1>FernSeiten</h1><p>Reisen, frei geplant</p></div><div class="starttasten">${lesefehler ? `<p class="fehler">Deine gespeicherten Reisen ließen sich nicht lesen. Sie werden nicht überschrieben.</p>` : ""}${knopf("neu", "Neue Reise", { klasse: "hell" })}<button class="startlink" data-a="weg" data-w="reisen">Meine Reisen ${BEREICH_BILD.pfeil}</button></div></div></div>`;
}

// ---------- Meine Reisen ----------
function reisenSeite() {
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return `${fussnav("reisen")}<div class="inhalt">
<div class="seitenkopf"><h1>Meine Reisen</h1><button class="plus" data-a="neu" data-w="" aria-label="Neue Reise">${BEREICH_BILD.neu}</button></div>
${lesefehler ? `<p class="fehler">Deine gespeicherten Reisen ließen sich nicht lesen. Sie werden nicht überschrieben.</p>` : ""}
${reisen.length ? regal(reisen) : `<section class="stapel"><p>Noch keine Reise angelegt. Lege Ziel, Budget und Wünsche fest, ohne Paket und ohne Vorgaben.</p><div>${knopf("neu", "Neue Reise", { klasse: "haupt" })}</div></section>`}
${installiert() ? "" : `<section class="band"><h2>Als App installieren</h2>${installFrage ? `<p>Dann hat FernSeiten ein eigenes Symbol und läuft auch ohne Internet.</p><div>${knopf("installieren", "App installieren", { klasse: "haupt" })}</div>` : apple ? `<ol><li>Öffne diese Seite in Safari und tippe auf das Teilen-Symbol.</li><li>Wähle „Zum Home-Bildschirm“.</li><li>Starte FernSeiten ab jetzt über das neue Symbol.</li></ol><p class="leise klein">Am besten vor der ersten Reise. Was du hier im Browser anlegst, taucht in der installierten App nicht auf.</p>` : `<p>Öffne das Menü deines Browsers und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.</p>`}</section>`}
${regelnStart()}
<section class="stapel"><h2>Zu zweit planen</h2><p>Schick eine Reise aus der App per Nachricht. Wer sie bekommt, kopiert die ganze Nachricht und fügt sie hier ein.</p><div class="reihe">${knopf("einfuegen", "Reise einfügen")}${reisen.length ? knopf("sicherung", "Alle Reisen sichern") : ""}${knopf("sicherungLesen", "Sicherung einlesen")}</div><input type="file" id="sicherungsdatei" accept=".json,application/json" hidden></section>
<p class="leise klein">Deine Reisen liegen nur auf diesem Gerät. Wird die App gelöscht, sind sie weg. Version ${VERSION}. Startbild: Fotomontage aus zwei Fotos von Pexels.</p></div>`;
}

/** Große Fotokarte für eine Reise. rechts steht unten am Rand. */
const reiseKarte = (r, zeile, rechts, a, w) => `<button class="reisekarte" data-a="${a}" data-w="${esc(w)}">${fotoFlaeche(titelFoto(r), motivVon(r), { innen: `<div class="schleier"></div><span class="kartentext"><span><strong>${esc(reiseTitel(r))}</strong><span>${zeile}</span></span>${rechts ? `<b>${rechts}</b>` : ""}</span>` })}</button>`;

// ---------- Alle Tagebücher ----------
function tagebuchSeite() {
  const fotos = r => (r.tagebuch ? r.tagebuch.fotos.length : 0), text = r => !!r.tagebuch && Object.values(r.tagebuch.tage).some(t => t && t.text);
  const l = [...reisen].filter(r => fotos(r) || text(r) || ((statusVon(r) === "gemacht" || laeuftGerade(r)) && r.fertig)).sort((a, b) => b.geaendert - a.geaendert);
  return `${fussnav("tagebuch")}<div class="inhalt"><div class="seitenkopf"><h1>Tagebuch</h1></div>
<section class="stapel"><p>Mach aus deinen Fotos ein Reisetagebuch, auch für Reisen, die du nicht hier geplant hast.</p><div>${knopf("tagebuchNeu", "Tagebuch aus Fotos", { klasse: "haupt" })}</div></section>
${l.length ? `<div class="regal">${l.map(r => reiseKarte(r, fotos(r) ? mehr(fotos(r), "Foto", "Fotos") : "Noch keine Fotos", "", "zumTagebuch", r.id)).join("")}</div>` : ""}</div>`;
}

// ---------- Eine Reise in drei Abschnitten ----------
const PHASEN = { planen: "Planen", vorort: "Unterwegs", erinnern: "Erinnern" };
const phaseZuerst = r => (statusVon(r) === "gemacht" ? "erinnern" : statusVon(r) === "gebucht" && laeuftGerade(r) ? "vorort" : "planen");
/** Das Magazin gehört vor der Reise zum Planen und danach zum Erinnern. */
function bereiche(r, phase) {
  const vorbei = statusVon(r) === "gemacht";
  return { planen: ["route", "verbindungen", "kosten", "buchen", "vorher", ...(vorbei ? [] : ["magazin"]), "experte", "angaben"], vorort: ["unterwegs", "kasse"], erinnern: ["tagebuch", ...(vorbei ? ["magazin"] : [])] }[phase];
}
const phaseVon = (r, k) => (k in PHASEN ? k : Object.keys(PHASEN).find(p => bereiche(r, p).includes(k)));
/** Eine Zeile Stand je Bereich und ob er erledigt ist. */
function standZeile(r, k) {
  switch (k) {
    case "route": { const v = verplant(r); return r.stationen.length ? [`${mehr(r.stationen.length, "Station", "Stationen")}, ${naechteText(v)}`, v === r.naechte] : ["Noch keine Station"]; }
    case "verbindungen": { const w = anreiseWahl(r), art = anreiseArt(r); return w ? [anreiseKurz(w), true] : [{ flug: "Flug noch aussuchen", bahn: "Bahnfahrt noch aussuchen", auto: "Mit dem eigenen Auto" }[art] || "Anreise noch offen"]; }
    case "kosten": return [r.laender.length ? `ca. ${geld(kosten(r).gesamt, r.waehrung)}${personen(r) > 1 ? ` für ${zahl(personen(r))}` : ""}` : "Erst ein Reiseziel wählen"];
    case "buchen": { const l = buchListe(r), f = l.filter(x => x.ok).length; return [`${f} von ${l.length} erledigt`, f === l.length]; }
    case "vorher": { const s = packStand(packliste(r)); return [`Impfungen, Packliste: ${s.fertig} von ${s.alle}`, s.alle > 0 && s.fertig === s.alle]; }
    case "experte": return ["Route, Hotels und Tipps von Claude"];
    case "magazin": return ["Dein Reiseheft als PDF"];
    case "angaben": return ["Termin, Personen, Budget, Wünsche"];
    case "unterwegs": { const p = heutePlatz(r); return [p.art === "ohne" ? "Termin fehlt noch" : p.art === "vor" ? `Noch ${mehr(p.noch, "Tag", "Tage")} bis zur Abreise` : p.art === "nach" ? "Ablauf der Reise" : "Was heute dran ist"]; }
    case "kasse": { const aus = r.ausgaben.reduce((n, x) => n + x.betrag, 0); return [aus ? `${geldGenau(aus, r.waehrung)} ausgegeben` : "Noch nichts ausgegeben"]; }
    case "tagebuch": { const n = r.tagebuch ? r.tagebuch.fotos.length : 0; return [n ? mehr(n, "Foto", "Fotos") : "Fotos hochladen und erzählen lassen"]; }
  }
  return [""];
}
const phasenUebersicht = (r, phase) => `<div class="bereiche">${bereiche(r, phase).map(k => { const [text, fertig] = standZeile(r, k); return `<button data-a="reiter" data-w="${k}">${BEREICH_BILD[k]}<span><b>${REITER[k]}</b><span>${esc(text)}</span></span><i class="${fertig ? "fertig" : ""}" ${fertig ? 'role="img" aria-label="fertig"' : ""}>${BEREICH_BILD[fertig ? "haken" : "pfeil"]}</i></button>`; }).join("")}</div>`;

const seitenAktionen = {
  weg(w) { gehe(w); },
  zumTagebuch(id) { gehe(`reise/${id}/tagebuch`); },
  uebersicht() { const r = hier(); gehe(`reise/${r.id}/${phaseVon(r, ort.reiter)}`, true); },
};

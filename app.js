// Oberfläche der App: Startseite, Fragen, Reise, Reiseexperte und Fotos.
"use strict";
const VERSION = "2.3";

const ZEICHEN = Object.fromEntries(Object.entries({
  zurueck: '<path d="M15 5l-7 7 7 7"/>', hoch: '<path d="M6 15l6-6 6 6"/>', runter: '<path d="M6 9l6 6 6-6"/>', weg: '<path d="M6 6l12 12M18 6L6 18"/>',
  mehr: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>', plus: '<path d="M12 5v14M5 12h14"/>', teilen: '<path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7"/>',
  warnung: '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>', tipp: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', gut: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  raus: '<path d="M14 5h5v5M19 5l-9 9M11 6H5v13h13v-6"/>', foto: '<path d="M4 7h4l2-2h4l2 2h4v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
}).map(([k, v]) => [k, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${v}</svg>`]));

const FRAGEN = [
  ["reisende", "Name und Reisende", "Wie heißt eure Reise, und wer kommt mit?", "Der Name kann offen bleiben, dann heißt die Reise wie das Ziel."],
  ["ziel", "Start und Ziel", "Wohin soll es gehen?", "Wähle erst den Kontinent, dann das Land. Auch mehrere Länder sind möglich."],
  ["zeit", "Reisezeit", "Wann und wie lange?", "Der Termin kann offen bleiben, dann plant die App mit der besten Reisezeit."],
  ["budget", "Budget", "Was darf die Reise kosten?", "Noch unsicher? Lass das Feld leer und trag es später nach."],
  ["bett", "Übernachten", "Wie möchtest du übernachten?", "Wähle alles, was infrage kommt."],
  ["unterwegs", "Unterwegs vor Ort", "Wie bist du vor Ort unterwegs?", "Bei Mietwagen prüft die App den Links- und Rechtsverkehr am Ziel."],
  ["flug", "Anreise", "Wie soll die Anreise sein?", "Damit rechnet die App Kosten und Zeiten aus."],
  ["stil", "Interessen und Tempo", "Was willst du erleben?", "Wähle so viel, wie du magst."],
  ["regeln", "Reiseregeln", "Was muss auf jeden Fall passen?", "Wähle deine festen Regeln oder schreib eigene dazu."],
];
const ZIEL_FRAGE = String(FRAGEN.findIndex(f => f[0] === "ziel"));
const ZEIT_FRAGE = String(FRAGEN.findIndex(f => f[0] === "zeit"));
const REITER = { route: "Route", verbindungen: "Flüge &amp; Bahn", kosten: "Kosten", vorher: "Vorher", buchen: "Buchen", unterwegs: "Unterwegs", kasse: "Reisekasse", tagebuch: "Tagebuch", magazin: "Magazin", experte: "Experte", angaben: "Angaben" };

// ---------- Speicher ----------
const LAGER = "fernseiten.reisen";
let reisen = [], lesefehler = false;
try {
  const roh = localStorage.getItem(LAGER);
  reisen = (roh ? JSON.parse(roh) : []).map(reiseLesen).filter(Boolean);
} catch { lesefehler = true; }
function sichern(r) {
  if (r) r.geaendert = Date.now();
  try {
    // Unlesbare Daten nie überschreiben, sondern beiseitelegen.
    if (lesefehler) { localStorage.setItem(LAGER + ".alt-" + Date.now(), localStorage.getItem(LAGER) || ""); lesefehler = false; }
    localStorage.setItem(LAGER, JSON.stringify(reisen));
  } catch { melden("Das konnte nicht gesichert werden. Ist auf dem Gerät noch Speicher frei?"); }
}
const reiseMit = id => reisen.find(r => r.id === id);

// ---------- Anzeige ----------
const $ = (s, w = document) => w.querySelector(s);
const app = $("#app"), blatt = $("#blatt");
let ort = { art: "start" }, blattBau = null, meldeUhr, einbau = null;

function melden(text) {
  const m = $("#meldung"), ziel = blatt.open ? blatt : document.body;
  if (m.parentElement !== ziel) ziel.append(m);
  m.textContent = text; m.classList.add("an");
  clearTimeout(meldeUhr); meldeUhr = setTimeout(() => m.classList.remove("an"), 4200);
}
const gehe = (weg, ersetzen) => { if (ersetzen) { history.replaceState(null, "", "#" + weg); lesen(); } else if (location.hash === "#" + weg) lesen(); else location.hash = weg; };
function lesen() {
  const [a, id, teil, n] = location.hash.slice(1).split("/"), r = a === "reise" && reiseMit(id);
  const neu = !r ? { art: "start" } : teil === "frage" && FRAGEN[+n] ? { art: "frage", id, n: +n } : { art: "reise", id, reiter: teil in REITER ? teil : "route" };
  const gewechselt = JSON.stringify(neu) !== JSON.stringify(ort), nurReiter = neu.art === "reise" && ort.art === "reise" && neu.id === ort.id;
  ort = neu;
  if (gewechselt && blatt.open) blatt.close();
  zeigen();
  if (gewechselt && !nurReiter) scrollTo(0, 0);
  if (gewechselt && nurReiter) { const k = $(".reiterleiste"); if (k && scrollY > k.offsetTop) scrollTo(0, k.offsetTop); }
}
/** Zeichnet eine Fläche neu und lässt Cursor und Rollstand, wo sie waren. */
function setzen(ziel, html) {
  const a = document.activeElement, id = a && ziel.contains(a) ? a.id : "", von = id && "selectionStart" in a ? a.selectionStart : null;
  const rollt = Object.fromEntries([...ziel.querySelectorAll("[data-roll]")].map(e => [e.dataset.roll, [e.scrollLeft, e.scrollTop]]));
  ziel.innerHTML = html;
  for (const e of ziel.querySelectorAll("[data-roll]")) if (rollt[e.dataset.roll]) [e.scrollLeft, e.scrollTop] = rollt[e.dataset.roll];
  const e = id && document.getElementById(id);
  if (e) { e.focus({ preventScroll: true }); try { if (von !== null) e.setSelectionRange(von, von); } catch {} }
  bilderFuellen(ziel);
  const reiter = ziel.querySelector('.reiter [aria-current="page"]');
  if (reiter) { const n = reiter.parentElement, links = reiter.offsetLeft - n.offsetLeft; if (links < n.scrollLeft + 10 || links + reiter.offsetWidth > n.scrollLeft + n.clientWidth - 10) n.scrollLeft = links - (n.clientWidth - reiter.offsetWidth) / 2; reiterRand(n); }
}
/** Blendet die Reiterleiste dort aus, wo es noch weitergeht. */
function reiterRand(n) { n.classList.toggle("links", n.scrollLeft > 4); n.classList.toggle("rechts", n.scrollLeft + n.clientWidth < n.scrollWidth - 4); }
function zeigen() {
  const r = ort.id && reiseMit(ort.id);
  setzen(app, ort.art === "start" ? startseite() : ort.art === "frage" ? frageSeite(r, ort.n) : reiseSeite(r));
  document.title = r ? `${reiseTitel(r)} – FernSeiten` : "FernSeiten";
  if (blatt.open && blattBau) setzen(blatt, blattBau());
  if (r && ort.art === "reise") fotosErgaenzen(r);
  if (r && (ort.art === "reise" || FRAGEN[ort.n][0] === "flug")) streckeErgaenzen(r);
}
// Solange jemand tippt, bleibt das Feld stehen: Sonst schließt sich auf iPhone und iPad die Tastatur.
const tippt = () => document.activeElement.matches('input:not([type=checkbox]), textarea');
let nachholen = false;
const zeigenWennFrei = () => { if (tippt()) nachholen = true; else { nachholen = false; zeigen(); } };
document.addEventListener("focusout", () => { if (nachholen) setTimeout(() => { if (nachholen) zeigenWennFrei(); }, 180); });
function blattAuf(bau) { blattBau = bau; if (!blatt.open) blatt.showModal(); setzen(blatt, bau()); blatt.scrollTop = 0; }
const blattZu = () => blatt.close();
blatt.addEventListener("close", () => { blattBau = null; blatt.innerHTML = ""; const m = $("#meldung"); if (!m) document.body.append(Object.assign(document.createElement("div"), { id: "meldung", role: "status" })); });
blatt.addEventListener("click", e => { if (e.target === blatt) blattZu(); });
const blattForm = (titel, inhalt) => `<div class="blattkopf"><h2>${esc(titel)}</h2><button class="rund" data-a="blattZu" aria-label="Schließen">${ZEICHEN.weg}</button></div><div class="blattinhalt">${inhalt}</div>`;
function sicherFragen(titel, text, ja, tun) {
  aktionen.jaDoch = () => { blattZu(); tun(); };
  blattAuf(() => blattForm(titel, `<p>${esc(text)}</p><div class="reihe"><button class="knopf fuell" data-a="blattZu">Abbrechen</button><button class="knopf haupt fuell" data-a="jaDoch">${esc(ja)}</button></div>`));
}

// ---------- Bausteine ----------
const knopf = (a, text, { w = "", klasse = "", aus = false } = {}) => `<button class="knopf ${klasse}" data-a="${a}" data-w="${esc(w)}" ${aus ? "disabled" : ""}>${text}</button>`;
const rund = (a, zeichen, name, w = "", aus = false) => `<button class="rund" data-a="${a}" data-w="${esc(w)}" aria-label="${esc(name)}" ${aus ? "disabled style='opacity:.25'" : ""}>${ZEICHEN[zeichen]}</button>`;
/** Kacheln. feld zeigt auf die Reise, "s:0:weiter" auf eine Station. */
const kacheln = (r, feld, gruppe, titel) => {
  const ist = holen(r, feld), viele = Array.isArray(ist);
  return `<fieldset class="gruppe">${titel ? `<legend class="marke" style="margin-bottom:10px">${titel}</legend>` : ""}<div class="kacheln">${passendeWahl(r, gruppe).map(([k, t]) => `<button class="kachel" id="k-${feld.replace(/:/g, "-")}-${k}" data-a="${viele ? "viele" : "eins"}" data-w="${feld}|${k}" aria-pressed="${viele ? ist.includes(k) : ist === k}">${esc(t)}</button>`).join("")}</div></fieldset>`;
};
const zaehler = (feld, wert, name, min, max, text) => `<div class="zaehler"><span>${name}</span><div><button class="rund" id="z-${feld.replace(/:/g, "-")}-m" data-a="zaehlen" data-w="${feld}|-1" aria-label="${esc(name)}: weniger" ${wert <= min ? "disabled style='opacity:.35'" : ""}>−</button><b aria-live="polite">${text || zahl(wert)}</b><button class="rund" id="z-${feld.replace(/:/g, "-")}-p" data-a="zaehlen" data-w="${feld}|1" aria-label="${esc(name)}: mehr" ${wert >= max ? "disabled style='opacity:.35'" : ""}>+</button></div></div>`;
const textfeld = (r, feld, name, beispiel = "", { art = "text", lang = false, hilfe = "" } = {}) => {
  const w = holen(r, feld), id = "f-" + feld.replace(/:/g, "-");
  return `<label class="feld"><span>${name}</span>${lang ? `<textarea id="${id}" data-feld="${feld}" placeholder="${esc(beispiel)}">${esc(w)}</textarea>` : `<input id="${id}" type="text" ${art === "zahl" ? 'inputmode="numeric" data-zahl' : ""} data-feld="${feld}" value="${esc(w ?? "")}" placeholder="${esc(beispiel)}" autocomplete="off">`}${hilfe ? `<small class="leise klein">${hilfe}</small>` : ""}</label>`;
};
const schalter = (r, feld, name) => `<label class="schalter"><span>${name}</span><input type="checkbox" id="s-${feld.replace(/:/g, "-")}" data-schalter="${feld}" ${holen(r, feld) ? "checked" : ""}></label>`;

function holen(r, feld) {
  if (feld.startsWith("s:")) { const [, i, k] = feld.split(":"); return r.stationen[i] && r.stationen[i][k]; }
  if (feld.startsWith("p:")) return r.reisende[feld.split(":")[1]].alter;
  if (feld.startsWith("n:")) return r.reisende[feld.split(":")[1]].name;
  if (feld.startsWith("b:")) return r.eigeneBetraege[feld.slice(2)];
  if (feld.startsWith("q:")) return nummerVon(r, feld.slice(2));
  if (feld.startsWith("t:")) return eintrag(r, feld.split(":")[1])[feld.split(":")[2]];
  return r[feld];
}
const GRENZEN = { naechte: [1, 180], flexTage: [0, 14], maxFahrstunden: [1, 12], verbrauch: [3, 25], "s.naechte": [1, 180], "s.halbeStunden": [0, 60] };
function ablegen(r, feld, wert) {
  if (feld.startsWith("s:")) {
    const [, i, k] = feld.split(":"), s = r.stationen[i];
    if (!s) return;
    if (k === "ort" && wert !== s.ort) { s.haeuser = []; s.breite = null; s.laenge = null; dauerLoeschen(r.stationen[i - 1]); dauerLoeschen(s); }
    s[k] = wert;
    if (k === "ort" && s.ortId && wert !== ortVon(s.ortId).name) { s.ortId = ""; s.foto = null; }
    if (k === "weiter") { if (s.geschaetzt || !["eigenes", "mietwagen", "fahrer", "offen"].includes(wert)) dauerLoeschen(s); etappenSchaetzen(r); }
    if (k === "halbeStunden") s.geschaetzt = false;
    if (k === "land") { s.haeuser = []; s.ortId = ""; s.ort = ""; s.foto = null; etappenSchaetzen(r); }
  } else if (feld.startsWith("n:")) r.reisende[feld.split(":")[1]].name = wert.slice(0, 40);
  else if (feld.startsWith("p:")) r.reisende[feld.split(":")[1]].alter = wert === null ? null : Math.min(wert, 120);
  else if (feld.startsWith("b:")) { const k = feld.slice(2); if (wert === null) { delete r.eigeneBetraege[k]; r.bezahlt = r.bezahlt.filter(x => x !== k); } else r.eigeneBetraege[k] = wert; }
  else if (feld.startsWith("t:")) { const [, tag, k] = feld.split(":"); tagebuch(r).tage[tag] = { ...eintrag(r, tag), [k]: wert }; }
  else if (feld.startsWith("q:")) { const b = r.buchungen[feld.slice(2)]; if (b) b.nr = wert.slice(0, 80); }
  else if (feld === "anreiseMit") anreiseWaehlen(r, wert);
  else r[feld] = wert;
}

const nachweis = f => (f && !f.eigen ? `<a class="nachweis" href="${esc(f.seite || f.lizenzUrl)}" target="_blank" rel="noopener">${esc((f.ort ? f.ort + " · " : "") + "Foto: " + fotoZeile(f))}</a>` : "");
const appBild = (k, klasse, innen = "") => { const f = appFoto(k); return fotoFlaeche(f, APP_FOTOS[k][2], { klasse, innen, quelle: nachweis(f && { ...f, ort: APP_FOTOS[k][1] }) }); };
const titelFoto = r => r.titelfoto || (r.stationen.find(s => s.foto) || {}).foto || null;

// ---------- Startseite ----------
let installFrage = null;
const installiert = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installFrage = e; if (ort.art === "start") zeigen(); });
addEventListener("appinstalled", () => { installFrage = null; melden("FernSeiten liegt jetzt auf dem Home-Bildschirm."); });

function startseite() {
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return `${appBild("start", "held", `<div class="schleier"></div><div class="kopfzeile"><h1>Fern&shy;Seiten</h1></div><div class="unten"><h2>Reisen, frei geplant</h2><p>Lege Ziel, Budget und Wünsche fest. Kein Paket, keine Vorgaben.</p>${knopf("neu", "Neue Reise", { klasse: "haupt" })}</div>`)}
<div class="inhalt">
${lesefehler ? `<p class="fehler">Deine gespeicherten Reisen ließen sich nicht lesen. Sie werden nicht überschrieben.</p>` : ""}
${installiert() ? "" : `<section class="band"><h2>Als App installieren</h2>${installFrage ? `<p>Dann hat FernSeiten ein eigenes Symbol und läuft auch ohne Internet.</p><div>${knopf("installieren", "App installieren", { klasse: "haupt" })}</div>` : apple ? `<ol><li>Öffne diese Seite in Safari und tippe auf das Teilen-Symbol.</li><li>Wähle „Zum Home-Bildschirm“.</li><li>Starte FernSeiten ab jetzt über das neue Symbol.</li></ol><p class="leise klein">Am besten vor der ersten Reise. Was du hier im Browser anlegst, taucht in der installierten App nicht auf.</p>` : `<p>Öffne das Menü deines Browsers und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.</p>`}</section>`}
<section class="stapel"><h2>Meine Reisen</h2>${reisen.length ? regal(reisen) : `<p class="leise">Noch keine Reise angelegt.</p>`}</section>
<section class="band"><h2>Schon zurück?</h2><p>Mach aus deinen Fotos ein Reisetagebuch, auch für Reisen, die du nicht hier geplant hast.</p><div>${knopf("tagebuchNeu", "Tagebuch aus Fotos")}</div></section>
${regelnStart()}
<section class="stapel"><h2>Zu zweit planen</h2><p>Schick eine Reise aus der App per Nachricht. Wer sie bekommt, kopiert die ganze Nachricht und fügt sie hier ein.</p><div class="reihe">${knopf("einfuegen", "Reise einfügen")}${reisen.length ? knopf("sicherung", "Alle Reisen sichern") : ""}${knopf("sicherungLesen", "Sicherung einlesen")}</div><input type="file" id="sicherungsdatei" accept=".json,application/json" hidden></section>
<p class="leise klein">Deine Reisen liegen nur auf diesem Gerät. Wird die App gelöscht, sind sie weg. Version ${VERSION}</p></div>`;
}

// ---------- Fragen ----------
function frageSeite(r, n) {
  const [k, , frage, hilfe] = FRAGEN[n];
  return `<div class="assistent">${appBild(k)}<div class="seite"><div class="fortschritt"><div><span>Frage ${n + 1} von ${FRAGEN.length}</span><button class="link" data-a="${r.fertig ? "ueberblick" : "heim"}">${r.fertig ? "Zum Überblick" : "Zur Startseite"}</button></div><div class="balken"><i style="width:${(n + 1) / FRAGEN.length * 100}%"></i></div></div><div class="frage"><div><h1>${frage}</h1><p class="leise">${hilfe}</p></div>${frageInhalt(r, k)}</div><div class="tasten">${knopf("frageZurueck", "Zurück", { aus: n === 0 })}${knopf("frageWeiter", n === FRAGEN.length - 1 ? "Überblick ansehen" : "Weiter", { klasse: "haupt" })}</div></div></div>`;
}
let laenderWort = "", kontinent = "";
function laenderListe(r) {
  if (!kontinent && !laenderWort.trim()) return "";
  const { liste, weltweit, weg } = laenderImKontinent(kontinent, laenderWort);
  const fuss = weg.length ? `<p class="leise klein ausgeblendet">Wegen Reisewarnung ausgeblendet: ${weg.map(l => esc(l.name)).join(", ")}</p>` : "";
  if (!liste.length) return fuss || `<p style="padding:14px">Kein Treffer. Suche nach dem Land und trag die Region danach selbst ein.</p>`;
  const zusatz = c => teilWarnung(c) ? `<span class="klein teilwarnung">Teilreisewarnung</span>` : (t => (t ? `<span class="leise klein">${t}</span>` : ""))(weltweit ? kontinentVon(c).name : ORTE.some(o => o.land === c) ? "mit Ortsvorschlägen" : "");
  return (kontinent && weltweit ? `<p class="leise klein" style="padding:12px 14px 4px">Nicht in dieser Auswahl, aber hier:</p>` : "") + liste.map(x => `<button data-a="land" data-w="${x.code}" aria-pressed="${r.laender.includes(x.code)}">${esc(x.name)}${zusatz(x.code)}</button>`).join("") + fuss;
}
/** Zielauswahl in zwei Schritten: erst der Kontinent, dann das Land. */
function zielAuswahl(r) {
  const k = KONTINENTE.find(x => x.id === kontinent);
  const gewaehlt = r.laender.length ? `<div class="marken">${r.laender.map(c => `<button data-a="landWeg" data-w="${c}" aria-label="${esc(landName(c))} entfernen">${esc(landName(c))}${ZEICHEN.weg}</button>`).join("")}</div>` : "";
  const kopf = k ? `<div class="reihe" style="flex-wrap:nowrap;gap:4px"><button class="rund" id="kontinentZurueck" data-a="kontinent" data-w="" aria-label="Zurück zu allen Kontinenten">${ZEICHEN.zurueck}</button><h2>${esc(k.name)}</h2></div>`
    : `<div class="kacheln">${KONTINENTE.map(x => { const n = r.laender.filter(c => x.codes.has(c)).length; return `<button class="kachel" id="kontinent-${x.id}" data-a="kontinent" data-w="${x.id}">${esc(x.name)}<span class="klein ${n ? "gewaehlt" : "leise"}">${n ? `${n} gewählt` : esc(x.beispiele)}</span></button>`; }).join("")}</div>`;
  const suche = k ? "Land suchen" : "Oder direkt nach Land oder Insel suchen";
  return `<div class="gruppe" id="zielauswahl"><span class="marke">${k ? "Welches Land?" : r.laender.length ? "Reiseziel" : "Welcher Kontinent?"}</span>${gewaehlt}${warnKasten(r.laender)}${kopf}<input type="search" id="laendersuche" placeholder="${suche}" value="${esc(laenderWort)}" aria-label="${suche}" autocomplete="off"><div class="laenderliste" id="laenderliste" data-roll="laender-${kontinent}">${laenderListe(r)}</div>${warnFuss()}</div>`;
}

/** Erste Frage: Name der Reise und Reisegruppe, die sich als Standard merken lässt. */
function reisendeInhalt(r) {
  const std = standardReisende(), gleich = std && gleicheGruppe(std, r.reisende), wer = std && (namenText(std) || mehr(std.length, "Person", "Personen"));
  return `${textfeld(r, "name", "Name der Reise", "z. B. Winterflucht")}
${zaehler("personen", r.reisende.length, "Wie viele reisen mit?", 1, 12)}
<div class="gruppe"><span class="marke">Wer reist mit?</span>${r.reisende.map((p, i) => `<div class="person">${textfeld(r, `n:${i}`, `Person ${i + 1}`, "Name")}${textfeld(r, `p:${i}`, "Alter", "Jahre", { art: "zahl" })}${r.reisende.length > 1 ? rund("personWeg", "weg", `${p.name || `Person ${i + 1}`} entfernen`, i) : ""}</div>`).join("")}<p class="leise klein">Das Alter zählt bei Mietwagen, Kindersitz und Impfungen. Beides kann leer bleiben.</p></div>
<div class="band">${gleich ? `<p><b>Das ist dein Standard.</b> Jede neue Reise startet mit dieser Gruppe.</p><div><button class="link" data-a="standardWeg">Standard löschen</button></div>`
    : `<p>${std ? `Dein Standard ist: <b>${esc(wer)}</b>.` : "Reist ihr meistens in dieser Runde? Dann ist sie bei jeder neuen Reise schon ausgefüllt."}</p><div class="reihe">${std ? knopf("standardNehmen", "Standard einsetzen") : ""}${knopf("standardMerken", std ? "Als neuen Standard merken" : "Als Standard merken")}</div>`}</div>`;
}

function frageInhalt(r, k) {
  switch (k) {
    case "ziel": return `${zielAuswahl(r)}${textfeld(r, "region", "Region oder Insel", "z. B. Norden, Küste, Hochland")}${mitAuto(r) ? kacheln(r, "anreiseMit", "anreiseMit", "Wie reist ihr an?") : ""}${anreiseArt(r) !== "flug" ? startKnopf(r) : `<div class="feld"><span id="abflugname">Abreiseort</span><button class="kachel" id="abflug" data-a="abflug" aria-labelledby="abflugname abflug" aria-haspopup="dialog" style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span>${esc(r.abreiseort)}</span><span style="width:20px;height:20px;flex:none;color:var(--zeichen)">${ZEICHEN.runter}</span></button></div>`}`;
    case "zeit": return zeitInhalt(r);
    case "reisende": return reisendeInhalt(r);
    case "budget": return `${textfeld(r, "budget", "Betrag", "z. B. 6000", { art: "zahl" })}${kacheln(r, "budgetArt", "budgetArt", "Gilt für")}${schalter(r, "budgetMitFlug", "Anreise ist enthalten")}${kacheln(r, "waehrung", "waehrung", "Währung")}`;
    case "bett": return `${kacheln(r, "unterkuenfte", "unterkunft", "Art der Unterkunft")}${kacheln(r, "standard", "standard", "Standard")}${kacheln(r, "verpflegung", "verpflegung", "Verpflegung")}${textfeld(r, "maxProNacht", "Höchstpreis pro Zimmer und Nacht", "keine Grenze", { art: "zahl" })}`;
    case "unterwegs": return `${kacheln(r, "unterwegs", "unterwegs", "Fortbewegung")}${willFahren(r) ? `${r.laender.some(c => LINKSVERKEHR.has(c)) || !r.laender.length ? kacheln(r, "andereSeite", "andereSeite", "Linksverkehr ist für mich") : ""}${zaehler("maxFahrstunden", r.maxFahrstunden, "Höchstens am Tag fahren", 1, 12, `${r.maxFahrstunden} Std.`)}${willMieten(r) ? schalter(r, "automatik", "Nur mit Automatik") : ""}` : ""}${r.laender.length ? `<p class="leise">${r.laender.map(c => `${esc(landName(c))}: ${LINKSVERKEHR.has(c) ? "Linksverkehr" : "Rechtsverkehr"}`).join(" · ")}</p>` : ""}`;
    case "flug": { const art = anreiseArt(r); return (mitAuto(r) ? kacheln(r, "anreiseMit", "anreiseMit", "Anreise mit") : "") + (art === "auto" ? `${startKnopf(r)}${r.start ? streckenTeil(r) : ""}${textfeld(r, "anreiseKm", "Andere Strecke einfach, in Kilometern", strecke(r) ? `${zahl(strecke(r).hinKm)} berechnet` : `ca. ${zahl(autoKm({ ...r, anreiseKm: null }))} geschätzt`, { art: "zahl", hilfe: "Nur ausfüllen, wenn du anders fährst als berechnet." })}${zaehler("verbrauch", r.verbrauch, "Verbrauch auf 100 km", 3, 25, `${r.verbrauch} l`)}${textfeld(r, "anreiseMaut", "Maut, Vignetten und Fähre, hin und zurück", "noch offen", { art: "zahl" })}<p class="leise">Grob ${mehr(anreiseStunden(r), "Stunde", "Stunden")} reine Fahrt je Richtung. ${r.hinNaechte || r.rueckNaechte ? `Zwischenübernachtungen: hin ${r.hinNaechte}, zurück ${r.rueckNaechte}. Ändern kannst du sie bei der Reisezeit.` : "Eine Zwischenübernachtung trägst du bei der Reisezeit ein."}</p>` : art === "bahn" ? `${startKnopf(r)}${kacheln(r, "umstiege", "umstiege", "Umstiege")}${kacheln(r, "bahnKlasse", "bahnKlasse", "Klasse")}` : `${kacheln(r, "umstiege", "umstiege", "Umstiege")}${kacheln(r, "flugklasse", "flugklasse", "Klasse")}`); }
    case "stil": return `${kacheln(r, "interessen", "interessen", "Interessen")}${kacheln(r, "tempo", "tempo", "Tempo")}`;
    default: return regelnInhalt(r);
  }
}
const startKnopf = r => `<div class="feld"><span id="startname">Startadresse</span><button class="kachel" id="startadresse" data-a="start" aria-labelledby="startname startadresse" aria-haspopup="dialog" style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span>${r.start ? esc(r.start.text) : "Adresse eingeben"}</span><span style="width:20px;height:20px;flex:none;color:var(--zeichen)">${ZEICHEN.runter}</span></button></div>`;
let startSuche = { text: "", treffer: null, laeuft: false, fehler: "", merken: true };
function startBlatt(r) {
  const s = startSuche, standard = standardStart();
  return blattForm("Startadresse", `<label class="feld"><span>Straße, Hausnummer und Ort</span><input type="text" id="startText" value="${esc(s.text)}" placeholder="z. B. Musterstr. 1, 50667 Köln" autocomplete="street-address" enterkeyhint="search"></label><div class="reihe">${knopf("startSuchen", s.laeuft ? "Suche läuft …" : "Adresse suchen", { klasse: "haupt", aus: s.laeuft })}${navigator.geolocation ? knopf("startHier", "Meinen Standort nehmen", { aus: s.laeuft }) : ""}</div>${s.fehler ? `<p class="fehler" role="alert">${esc(s.fehler)}</p>` : ""}
${s.treffer ? `<section class="gruppe"><h3>${s.treffer.length ? "Welche ist richtig?" : "Nichts gefunden"}</h3>${s.treffer.length ? `<div class="stapel" style="gap:8px">${s.treffer.map((t, i) => `<button class="kachel" data-a="startNehmen" data-w="${i}">${esc(t.text)}</button>`).join("")}</div>` : `<p>Prüfe die Schreibweise oder lass die Hausnummer weg.</p>`}</section>` : ""}
${standard && (!r.start || r.start.text !== standard.text) ? `<section class="gruppe"><h3>Dein Standard</h3><button class="kachel" data-a="startStandard">${esc(standard.text)}</button></section>` : ""}
<label class="schalter"><span>Als Standard für neue Reisen merken</span><input type="checkbox" id="startMerken" ${s.merken ? "checked" : ""}></label>
<p class="leise klein">Gespeichert wird die Adresse nur auf diesem Gerät. Zum Suchen geht sie einmal an den Kartendienst Photon von komoot, zum Rechnen geht der Kartenpunkt an den Routendienst der FOSSGIS. Im Magazin, beim Teilen und beim Reiseexperten steht nur der Ort.</p>${standard ? `<div><button class="link" data-a="startVergessen">Standardadresse löschen</button></div>` : ""}`);
}
function startSetzen(s) {
  const r = hier(), m = $("#startMerken");
  r.start = s; r.startort = "";
  if (m ? m.checked : startSuche.merken) standardStartMerken(s);
  streckenFehler.clear(); startSuche = { text: "", treffer: null, laeuft: false, fehler: "", merken: true };
  etappenSchaetzen(r); sichern(r); blattZu(); zeigen();
  const k = $("#startadresse"); if (k) k.focus({ preventScroll: true });
}

// ---------- Strecke mit dem eigenen Auto ----------
const streckenFehler = new Map();
let streckeUhr, streckeLaeuft = "";
/** Rechnet im Hintergrund, sobald Startadresse oder Route sich geändert haben. */
function streckeErgaenzen(r) {
  clearTimeout(streckeUhr);
  const k = streckenSchluessel(r);
  if (!k || strecke(r) || streckenFehler.has(k) || streckeLaeuft || navigator.onLine === false) return;
  streckeUhr = setTimeout(async () => {
    streckeLaeuft = k;
    try { const s = await streckeRechnen(r); if (s && s.schluessel === streckenSchluessel(r)) { r.strecke = s; etappenSchaetzen(r); if (!r.fertig && r.schritt < 2) anreiseNaechte(r); } }
    catch (e) { streckenFehler.set(streckenSchluessel(r), e.message || "Das hat nicht geklappt."); }
    streckeLaeuft = "";
    if (reisen.includes(r)) { sichern(); if (ort.id === r.id) zeigenWennFrei(); }
  }, 700);
}
const fahrText = min => { const h = Math.floor(min / 60), m = Math.round(min % 60 / 5) * 5; return m === 60 ? `${h + 1} Std.` : `${h ? `${h} Std.` : ""}${m || !h ? ` ${m} Min.` : ""}`.trim(); };
function streckenTeil(r) {
  if (anreiseArt(r) !== "auto") return "";
  const kopf = `<h2>Eure Strecke</h2>`;
  if (!r.start) return `<section class="stapel">${kopf}<p>Mit deiner Startadresse rechnet die App die Kilometer aus und zeigt die Route auf der Karte.</p><div>${knopf("start", "Startadresse eingeben", { klasse: "haupt" })}</div></section>`;
  const s = strecke(r), fehler = streckenFehler.get(streckenSchluessel(r));
  if (!s) return `<section class="stapel">${kopf}${fehler ? `<p class="fehler">${esc(fehler)}</p><div>${knopf("streckeNeu", "Noch mal rechnen")}</div>` : `<p class="leise" role="status">${navigator.onLine === false ? "Ohne Internet lässt sich die Strecke nicht berechnen." : "Strecke wird berechnet …"}</p>`}</section>`;
  const breit = Math.min(Math.max(innerWidth - 40, 300), 820), vorOrt = etappenKm(r), l = autoKette(r).map(i => ({ i, p: lage(r.stationen[i]) })).filter(x => x.p), punkt = p => `${p.breite.toFixed(5)},${p.laenge.toFixed(5)}`;
  const zeile = (a, km, min) => `<div><dt>${a}</dt><dd>${zahl(km)} km${min ? `, ${fahrText(min)}` : ""}</dd></div>`;
  const google = l.length ? `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${punkt(r.start)}&destination=${punkt(l[l.length - 1].p)}${l.length > 1 ? `&waypoints=${l.slice(0, -1).slice(0, 9).map(x => punkt(x.p)).join("%7C")}` : ""}` : "";
  return `<section class="stapel">${kopf}${landkarte(r, breit, Math.round(breit * (breit < 600 ? 1.05 : 0.62)))}<dl class="strecke">${zeile(`Hin${l.length ? ` nach ${esc(ortText(r.stationen[l[0].i]))}` : ""}`, s.hinKm, s.hinMin)}${vorOrt ? zeile("Zwischen den Stationen", vorOrt, s.etappen.reduce((n, e) => n + (e ? e.min : 0), 0)) : ""}${zeile("Zurück nach Hause", s.rueckKm, s.rueckMin)}${zeile("<b>Zusammen</b>", s.hinKm + vorOrt + s.rueckKm, 0)}</dl>
<p class="leise klein">${s.ungefaehr ? "Gerechnet bis zur Mitte des Reiseziels. Mit der ersten Station wird es genau. " : ""}Reine Fahrzeit ohne Pausen und Stau. <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Fehler in der Karte melden</a>.${r.anreiseKm ? ` Bei den Kosten gilt deine eigene Angabe von ${zahl(r.anreiseKm)} km.` : ""}</p>${l.length ? `<div class="reihe"><a class="knopf" href="https://maps.apple.com/?dirflg=d&saddr=${punkt(r.start)}&daddr=${punkt(l[0].p)}" target="_blank" rel="noopener">Anreise in Apple Karten ${ZEICHEN.raus}</a><a class="knopf" href="${esc(google)}" target="_blank" rel="noopener">Route in Google Maps ${ZEICHEN.raus}</a></div>` : ""}</section>`;
}

function abflugBlatt(r) {
  const eigen = ALLE_FLUGHAEFEN.some(f => flughafenText(f) === r.abreiseort) ? "" : r.abreiseort;
  return blattForm("Abreiseort", `${Object.entries(FLUGHAEFEN).map(([gegend, l]) => `<section class="gruppe"><h3>${gegend}</h3><div class="kacheln">${l.map(f => `<button class="kachel" data-a="abflugWahl" data-w="${esc(flughafenText(f))}" aria-pressed="${flughafenText(f) === r.abreiseort}">${esc(f[1]).replace("/", "/<wbr>")} <span class="klein" style="opacity:.75">${f[0]}</span></button>`).join("")}</div></section>`).join("")}<section class="gruppe"><h3>Anderer Abreiseort</h3><input type="text" id="eigenerAbflug" value="${esc(eigen)}" placeholder="z. B. Brüssel oder Neuss" aria-label="Anderer Abreiseort" autocomplete="off"><div>${knopf("abflugEigen", "Übernehmen")}</div></section>`);
}
function zeitInhalt(r) {
  const tage = reisetage(r), an = anreiseArt(r) === "auto" ? ["in einem Rutsch", "mit einer Zwischenübernachtung", "mit zwei Zwischenübernachtungen"] : ["Ankunft am selben Tag", "Ankunft am nächsten Tag", "Ankunft zwei Tage später"];
  const wann = (feld, name) => `<label class="feld"><span>${name}</span><select id="w-${feld}" data-flug="${feld}">${an.map((t, i) => `<option value="${i}" ${r[feld] === i ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
  return `<section class="stapel" style="gap:22px"><h2>Wann?</h2>${schalter(r, "hatDatum", "Termin steht schon fest")}${r.hatDatum ? `<label class="feld"><span>${r.mitAnreise ? "Abreise zu Hause" : "Erste Nacht vor Ort"}</span><input type="date" id="datum" data-datum value="${r.mitAnreise ? abfahrt(r) : r.ankunft}"></label><p class="leise">${r.mitAnreise ? `Wieder zu Hause am ${datum(heimkehr(r), true)}. Vor Ort vom ${datum(r.ankunft)} bis ${datum(abreiseVorOrt(r), true)}.` : `Letzter Tag vor Ort: ${datum(abreiseVorOrt(r), true)}.`}</p>${zaehler("flexTage", r.flexTage, "Flexibel", 0, 14, r.flexTage ? `± ${mehr(r.flexTage, "Tag", "Tage")}` : "fest")}` : zeitKasten(r)}</section>
<section class="stapel" style="gap:22px"><h2>Wie lange?</h2><fieldset class="gruppe"><legend class="marke" style="margin-bottom:10px">Zählen An- und Abreise zu deiner Reisedauer?</legend><div class="kacheln"><button class="kachel" data-a="anreiseZaehlt" data-w="1" aria-pressed="${r.mitAnreise}">Ja, der Weg zählt mit</button><button class="kachel" data-a="anreiseZaehlt" data-w="0" aria-pressed="${!r.mitAnreise}">Nein, nur Nächte vor Ort</button></div></fieldset>
${r.mitAnreise ? zaehler("reisetage", tage, "Reisetage, Haustür zu Haustür", minReisetage(r), 180) + `<div class="kacheln" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">${wann("hinNaechte", "Hinreise")}${wann("rueckNaechte", "Rückreise")}</div>` : zaehler("naechte", r.naechte, "Nächte vor Ort", 1, 180)}
<div class="grosszahl"><b>${r.naechte}</b><span>${r.naechte === 1 ? "Nacht" : "Nächte"} vor Ort${r.mitAnreise ? `, ${tage} Reisetage mit An- und Abreise` : ""}</span></div></section>`;
}
/** Beste Reisezeit mit zwölf Monaten zum Antippen, solange kein Termin feststeht. */
function zeitKasten(r) {
  const b = besteZeit(r);
  if (!b) return `<p class="leise">${r.laender.length ? "" : "Wähle zuerst ein Reiseziel, dann zeigt dir die App hier die beste Reisezeit."}</p>`;
  const art = ["weniger geeignet", "auch gut", "beste Zeit"], wunsch = r.wunschmonat ? r.wunschmonat - 1 : null, stufe = s => (b.kompromiss && s === 1 ? 2 : s);
  const notizen = b.laender.filter(c => REISEZEIT[c].notiz).map(c => `<p>${b.laender.length > 1 ? `<b>${esc(landName(c))}:</b> ` : ""}${esc(REISEZEIT[c].notiz)}</p>`).join("");
  return `<div class="reisezeit"><div><span class="marke">Beste Reisezeit: ${esc(b.laender.map(landName).join(" und "))}</span><p class="zeitraum">${b.monate.length ? monateText(b.monate) : "keine gemeinsame"}</p></div>
<div class="monate">${MONATE.map((m, i) => `<button class="z${stufe(b.stufen[i])}" id="monat-${i + 1}" data-a="wunschmonat" data-w="${i + 1}" aria-pressed="${wunsch === i}" aria-label="${m}, ${art[stufe(b.stufen[i])]}">${MONATE_KURZ[i]}</button>`).join("")}</div>
<p class="legende klein"><span class="z2">beste Zeit</span><span class="z1">auch gut</span><span class="z0">weniger geeignet</span></p>
${b.kompromiss ? `<p>Eine Zeit, die überall ideal ist, gibt es nicht. Das ist der beste Kompromiss.</p>` : b.monate.length ? "" : `<p>In keinem Monat passt das Wetter in allen Ländern. Plane lieber zwei Reisen.</p>`}
${wunsch === null ? (b.monate.length ? `<p>Damit plant die App. Du willst lieber in einem anderen Monat fahren? Tippe ihn an.</p>` : "") : `<p>Geplant im <b>${MONATE[wunsch]}</b>${b.stufen[wunsch] ? "" : ", da ist das Wetter oft weniger gut"}.</p><button class="link" data-a="wunschmonat" data-w="0">Wieder mit der besten Reisezeit planen</button>`}
${notizen}<p class="leise klein">Richtwerte nach dem langjährigen Klima, das Wetter kann abweichen.</p></div>`;
}

// ---------- Reise ----------
function reiseSeite(r) {
  const f = titelFoto(r), varianten = reisen.filter(x => x.gruppe === r.gruppe).sort((a, b) => a.variante - b.variante);
  return `${fotoFlaeche(f, motivVon(r), { klasse: "reisekopf", innen: `<div class="schleier"></div><div class="reihe" style="justify-content:space-between">${rund("heim", "zurueck", "Zur Startseite")}<div class="reihe">${rund("titelfoto", "foto", "Titelfoto ändern")}${rund("senden", "teilen", "Reise senden")}${rund("menue", "mehr", "Mehr")}</div></div><div><h1>${esc(reiseTitel(r))}</h1><p>${zeitraumText(r, true)}, ${dauerText(r)}</p></div>`, quelle: nachweis(f) })}
<div class="reiterleiste"><nav class="reiter" data-roll="reiter" aria-label="Bereiche der Reise">${Object.entries(REITER).map(([k, t]) => `<button data-a="reiter" data-w="${k}" ${ort.reiter === k ? 'aria-current="page"' : ""}>${t}</button>`).join("")}</nav></div>
<div class="reiseinhalt">${varianten.length > 1 ? `<div class="reihe">${varianten.map(v => `<button class="kachel" data-a="oeffnen" data-w="${v.id}" aria-pressed="${v.id === r.id}">Variante ${buchstabe(v)}</button>`).join("")}<button class="link" data-a="vergleichen">Vergleichen</button></div>` : ""}${{ route: routeInhalt, verbindungen: verbindungenInhalt, kosten: kostenInhalt, vorher: vorherInhalt, buchen: buchenInhalt, unterwegs: unterwegsInhalt, kasse: kasseInhalt, tagebuch: tagebuchInhalt, magazin: magazinInhalt, experte: expertenInhalt, angaben: angabenInhalt }[ort.reiter](r)}</div>`;
}
const checkListe = l => (l.length ? `<section class="stapel"><h2>Reise-Check</h2><div class="hinweise">${l.map(h => `<button class="${h.art}" data-a="hinweis" data-w="${h.ziel}">${ZEICHEN[h.art]}<span>${esc(h.text)}</span></button>`).join("")}</div></section>` : "");

function routeInhalt(r) {
  const v = verplant(r), rest = r.naechte - v, ganze = Math.max(v, r.naechte);
  if (!r.stationen.length) return `<section class="stapel"><h2>Stell dir deine Route zusammen</h2><p>Ort für Ort, so lange du willst, in jeder Reihenfolge. ${ORTE.some(o => r.laender.includes(o.land)) ? "Die App schlägt dir passende Orte vor." : "Oder lass dir vom Reiseexperten eine erste Route vorschlagen."}</p><div class="reihe">${knopf("stationNeu", "Erste Station anlegen", { klasse: "haupt" })}${aufgabeStart("route", "Route vom Reiseexperten", "knopf")}</div></section>${streckenTeil(r)}${tachelesKasten(r)}${checkListe(reiseCheck(r))}`;
  const plan = anreiseArt(r) === "auto" ? "" : karte(r, 678, 380);
  return `<section><div class="grosszahl"><b>${v}</b><span>von ${mehr(r.naechte, "Nacht", "Nächten")} verplant</span></div><div class="naechte" aria-hidden="true">${r.stationen.map(s => `<i style="width:${s.naechte / ganze * 100}%"></i>`).join("")}</div>${rest < 0 ? `<button class="link" data-a="dauerAnpassen">Reisedauer auf ${naechteText(v)} setzen</button>` : ""}</section>
<section class="stapel" style="gap:0">${r.stationen.map((s, i) => `<div class="station">${fotoFlaeche(s.foto, motivVon(r, s), { klein: true })}<button class="auf" data-a="station" data-w="${i}"><b><span class="nr">${i + 1}</span> ${esc(ortText(s))}</b><span class="leise klein">${naechteText(s.naechte)}, ${tageText(r, i)}</span>${s.unterkunft ? `<span class="klein">${esc(s.unterkunft)}</span>` : s.haeuser.length ? `<span class="klein teilwarnung">Unterkunft auswählen</span>` : ""}</button><div class="ordnen">${rund("schieben", "hoch", `${ortText(s)} nach vorn schieben`, `${i}|-1`, i === 0)}${rund("schieben", "runter", `${ortText(s)} nach hinten schieben`, `${i}|1`, i === r.stationen.length - 1)}</div></div><div class="etappe">${esc(etappenText(r, i))}${i === r.stationen.length - 1 ? " zur Abreise" : ""}</div>`).join("")}
${r.stationen.length < 30 ? knopf("stationNeu", "Station hinzufügen", { klasse: "haupt breit" }) : ""}</section>${plan ? `<section class="stapel"><h2>Lageskizze</h2><div class="karte">${plan.replace(/width="\d+" height="\d+" style="/, 'style="width:100%;height:auto;')}</div></section>` : ""}${streckenTeil(r)}${tachelesKasten(r)}${checkListe(reiseCheck(r))}`;
}

let postenAuf = "";
function kostenInhalt(r) {
  if (!r.laender.length) return `<p>Wähle zuerst ein Reiseziel, dann rechnet die App die Kosten grob aus.</p><div>${knopf("frage", "Reiseziel wählen", { w: ZIEL_FRAGE, klasse: "haupt" })}</div>`;
  const k = kosten(r), max = Math.max(...k.werte.map(w => w.betrag), 1), b = budgetGesamt(r), a = anteilBudget(r, k), g = n => geld(n, r.waehrung);
  return `<section class="stapel" style="gap:6px"><div class="grosszahl"><b>${k.geschaetzt ? "ca. " : ""}${g(k.gesamt)}</b><span>${g(Math.round(k.gesamt / personen(r)))} pro Person</span></div>${k.geschaetzt ? `<p class="leise">Wahrscheinlich ${g(k.unten)} bis ${g(k.oben)}</p>` : ""}${b ? `<p style="font-weight:600" class="${a > b ? "fehler" : ""}">${g(Math.abs(b - a))} ${a > b ? "über" : "unter"} deinem Budget von ${g(b)}${r.budgetMitFlug ? "" : " (ohne Anreise)"}</p>` : ""}${k.bezahlt ? `<p>Bezahlt: ${g(k.bezahlt)}, noch offen: ${g(k.gesamt - k.bezahlt)}</p>` : ""}</section>
<section>${k.werte.map(w => { const stationsweise = w.p === "bett" && r.stationen.length, echt = !w.geschaetzt && w.betrag > 0; return `<details class="posten" data-posten="${w.p}" ${postenAuf === w.p ? "open" : ""}><summary><span class="zeile"><span>${postenName(r, w.p)}</span><span>${w.geschaetzt ? "ca. " : ""}${g(w.betrag)}</span></span><span class="mass"><i class="${echt ? "echt" : ""}" style="width:${w.betrag / max * 100}%"></i></span></summary><div class="innen"><p class="leise klein">${esc(begruendung(r, w.p))}</p>${stationsweise ? `<p class="klein">Trag je Station den Preis für den ganzen Aufenthalt ein. Wo du nichts einträgst, gilt der Richtwert.</p>${r.stationen.map((s, i) => `<div class="stapel" style="gap:2px">${textfeld(r, `s:${i}:kosten`, `${esc(ortText(s))}, ${naechteText(s.naechte)}`, `ca. ${zahl(richtwertBett(r, s))}`, { art: "zahl" })}${s.kosten !== null ? schalter(r, `s:${i}:bezahlt`, "Schon bezahlt") : ""}</div>`).join("")}` : `${textfeld(r, "b:" + w.p, "Echter Preis für alle zusammen", "leer lassen für Richtwert", { art: "zahl" })}${r.eigeneBetraege[w.p] !== undefined && w.p !== "reserve" ? `<label class="schalter"><span>Schon bezahlt</span><input type="checkbox" id="bz-${w.p}" data-bezahlt="${w.p}" ${r.bezahlt.includes(w.p) ? "checked" : ""}></label>` : ""}`}</div></details>`; }).join("")}</section>
<p class="leise klein">Richtwerte sind grobe Schätzungen und können deutlich abweichen, vor allem in der Hochsaison. Tippe einen Posten an und trag echte Preise ein, dann wird die Summe genauer.</p>`;
}

const nachDraussen = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${text}</a>`;
function impfLand(c) {
  const x = LAND_IMPFUNGEN[c];
  if (!x) return `<div class="band"><h3>${esc(landName(c))}</h3><p>Für dieses Land hat die App keine Angaben gespeichert. Such es in der ${nachDraussen(QUELLEN.laender, "Ländertabelle von STIKO und DTG")}.</p></div>`;
  const zeile = k => `<li><b>${IMPFUNGEN[k][0]}</b>${IMPFUNGEN[k][1] ? `: ${IMPFUNGEN[k][1]}` : ""}</li>`;
  return `<div class="band"><h3>${esc(landName(c))}</h3><p><b>Für alle Reisenden</b></p><ul class="impf">${kuerzel(x.alle).map(zeile).join("")}<li>Standardimpfungen auf aktuellem Stand</li></ul><p><b>Zusätzlich nur bei passendem Risiko</b></p><ul class="impf">${kuerzel(x.risiko).map(zeile).join("")}</ul>${(x.notiz || []).map(n => `<p class="klein">${esc(n)}</p>`).join("")}${x.malaria ? `<p><b>Malaria:</b> ${MALARIA[c] ? esc(MALARIA[c]) : "Es gibt ein Risiko, die App kennt die Gebiete aber nicht."} Mehr in der ${nachDraussen(QUELLEN.malaria, "Länderliste der DTG")}.</p>` : `<p><b>Malaria:</b> kein Risiko bekannt.</p>`}<p class="klein leise">${x.frei === 2 ? "Laut WHO ist für die Einreise keine Impfung vorgeschrieben." : "Laut WHO ist bei Einreise aus Deutschland keine Impfung vorgeschrieben. Kommt ihr aus einem Gelbfieberland oder steigt dort länger um, kann ein Gelbfieber-Nachweis Pflicht sein."}</p></div>`;
}
function vorherInhalt(r) {
  const liste = packliste(r), st = packStand(liste);
  return `${r.laender.length && !r.hatDatum ? `<section class="stapel"><h2>Reisezeit</h2>${zeitKasten(r)}</section>` : ""}${r.laender.length ? `<section class="stapel"><h2>Sicherheit</h2>${warnKasten(r.laender) || `<p>Für dein Reiseziel ist keine Reisewarnung vermerkt. Andere Sicherheitshinweise kann es trotzdem geben.</p>`}${warnFuss()}</section>` : ""}<section class="stapel"><h2>Impfungen</h2>${r.laender.length ? `<p>Das empfehlen STIKO und DTG für dein Reiseziel. Lass dich früh beraten: Tollwut zum Beispiel braucht drei Termine über drei bis vier Wochen.</p>${r.laender.map(impfLand).join("")}<div class="band"><h3>Standardimpfungen</h3><ul class="impf">${standardImpfungen(r).map(t => `<li>${esc(t)}</li>`).join("")}</ul></div><p class="leise klein">Quellen: ${nachDraussen(QUELLEN.laender, `Ländertabellen von STIKO und DTG, Stand ${IMPF_STAND}`)}, ${nachDraussen(QUELLEN.stiko, "STIKO-Empfehlungen 2026")}, Malaria-Gebiete: ${nachDraussen(QUELLEN.amt, "Auswärtiges Amt")}. Aktuelle Ausbrüche stehen hier nicht. Was für euch passt, hängt von Gesundheit, Alter und Route ab und gehört in eine Arztpraxis.</p>` : `<p>Wähle zuerst ein Reiseziel.</p><div>${knopf("frage", "Reiseziel wählen", { w: ZIEL_FRAGE, klasse: "haupt" })}</div>`}</section>
<section class="stapel"><h2>Packliste</h2><p>Passend zu Ziel, Dauer und Interessen. ${st.fertig} von ${st.alle} gepackt.</p><div class="balken" style="height:8px"><i style="width:${st.alle ? st.fertig / st.alle * 100 : 0}%"></i></div>
<div class="reihe" style="flex-wrap:nowrap;align-items:end"><label class="feld fuell"><span>Eigenes hinzufügen</span><input type="text" id="packNeu" placeholder="z. B. Lieblingskaffee" autocomplete="off"></label>${knopf("packDazu", "Dazu")}</div>
<div class="weit">${liste.map(g => `<div><h3 style="margin-bottom:6px">${g.gruppe}</h3>${g.teile.map(t => `<div class="pack"><label><input type="checkbox" id="pk-${esc(t.id)}" data-pack="${esc(t.id)}" ${t.fertig ? "checked" : ""}><span>${esc(t.text)}</span></label>${rund("packWeg", "weg", `${t.text} von der Liste nehmen`, t.id)}</div>`).join("")}</div>`).join("")}</div>
<div class="reihe">${aufgabeStart("packen", "Vom Experten ergänzen lassen", "knopf")}${st.fertig || r.packWeg.length ? knopf("packNeuAnfang", "Liste zurücksetzen") : ""}</div></section>`;
}

function magazinInhalt(r) {
  const seiten = heftSeiten(r), ohneText = r.stationen.filter(s => !s.heftText.trim()).length;
  return `<section class="stapel"><p>Dein Heft hat ${seiten.length} Seiten. Wische, um durchzublättern.</p><div class="heftstreifen" data-roll="heft" tabindex="0" aria-label="Vorschau des Hefts" style="--z:.4">${seiten.map(s => `<div class="heftrahmen">${s}</div>`).join("")}</div>${pdfKnopf(r)}</section>
${r.stationen.length && ohneText ? `<section class="band"><h2>Mehr zu lesen</h2><p>${ohneText === r.stationen.length ? "Noch stehen nur kurze Texte im Heft." : `${mehr(ohneText, "Station hat", "Stationen haben")} noch keinen Artikel.`} Der Reiseexperte schreibt dir Vorwort, Artikel und Tipps.</p><div>${knopf("aufgabe", "Texte schreiben lassen", { w: "texte" })}</div></section>` : ""}
<section class="stapel"><h2>Heft gestalten</h2>${textfeld(r, "heftFuer", "Für wen ist das Heft?", namenText(r.reisende) || "z. B. Anna und Tom")}${heftTagebuchDa({ ...r, heftTagebuch: true }) ? schalter(r, "heftTagebuch", "Reisetagebuch mit Fotos") : ""}${r.stationen.length ? schalter(r, "heftStationen", "Route und Artikel zu den Stationen") : ""}${schalter(r, "heftWege", "Kapitel mit Flügen und Verbindungen")}${schalter(r, "heftKosten", "Seite mit den Kosten")}${schalter(r, "heftVorher", "Seiten mit Impfungen und Packliste")}${schalter(r, "heftBuero", "Seite für das Reisebüro")}${r.heftBuero && budgetGesamt(r) ? schalter(r, "heftBudget", "Dem Reisebüro mein Budget zeigen") : ""}${textfeld(r, "vorwort", "Vorwort", "z. B. worauf ihr euch freut", { lang: true })}</section>
${r.stationen.length ? `<section class="stapel"><h2>Fotos und Artikel</h2><p class="leise">Tippe eine Station an, um Foto oder Text zu ändern.</p><div class="fotowahl">${r.stationen.map((s, i) => `<button data-a="station" data-w="${i}" style="text-align:left">${fotoFlaeche(s.foto, motivVon(r, s), { klein: true })}<span class="klein">${i + 1}. ${esc(ortsName(s))}</span></button>`).join("")}</div></section>` : ""}`;
}
let pdf = null; // { id, stand, datei, laeuft }
const pdfKnopf = r => {
  if (pdf && pdf.laeuft) return knopf("nichts", esc(pdf.text), { klasse: "haupt breit", aus: true });
  if (pdf && pdf.id === r.id && pdf.stand === r.geaendert) return knopf("pdfTeilen", "PDF sichern oder teilen", { klasse: "haupt breit" });
  return knopf("pdfBauen", "PDF erstellen", { klasse: "haupt breit" });
};

/** Mit Schlüssel startet die Aufgabe in der App. Ohne kopiert der Tipp die Frage und öffnet Claude. */
const aufgabeStart = (k, innen, klasse = "aufgabe") => (schluessel() || AUFGABEN[k].fragt ? `<button class="${klasse}" data-a="aufgabe" data-w="${k}">${innen}</button>` : `<a class="${klasse}" data-a="aufgabe" data-w="${k}" href="${CLAUDE}" target="_blank" rel="noopener">${innen}</a>`);
function expertenInhalt(r) {
  const auto = schluessel();
  return `<section class="stapel"><h2>Dein FernSeiten-Reiseexperte</h2><p>Das ist Claude. Er kennt alle Angaben zu dieser Reise und hilft dir beim Planen und Schreiben. ${auto ? "Tippe eine Aufgabe an, die Antwort kommt direkt in die App." : "Tippe eine Aufgabe an: Die App kopiert die Frage und öffnet Claude. Dort einfügen, die Antwort kopieren und hierher zurück."}</p></section>
<section class="aufgaben">${Object.entries(AUFGABEN).map(([k, a]) => { const zu = a.brauchtRoute && !r.stationen.length, innen = `<b>${a.titel}</b><span>${a.text}</span>`; return zu ? `<button class="aufgabe" disabled>${innen}<span class="klein leise">Dafür braucht es erst eine Route.</span></button>` : aufgabeStart(k, innen); }).join("")}</section>
${zugangInhalt()}<p class="leise klein">Auch ein Experte kann sich irren. Prüfe Unterkünfte, Preise, Einreise- und Impfregeln vor dem Buchen immer selbst. Mitgeschickt werden deine Reiseangaben, auch Alter und Budget, aber keine Namen der Mitreisenden.</p>`;
}
function zugangInhalt() {
  const s = schluessel();
  if (s) return `<section class="band"><h3>Automatik ist an</h3><p>Die App fragt Claude direkt mit deinem Schlüssel, der auf ${esc(s.slice(-4))} endet.${ausgaben() ? ` Bisher auf diesem Gerät: ca. ${dollar(ausgaben())}.` : ""}</p><div><button class="link" data-a="schluesselWeg">Schlüssel löschen</button></div></section>`;
  return `<details class="mehr"><summary>Ganz ohne Kopieren: Automatik einrichten</summary><div class="stapel" style="margin-top:12px"><p>Mit einem eigenen API-Schlüssel von Anthropic fragt die App Claude direkt. Das kostet extra, für eine komplette Route mit Unterkünften und Flügen grob 0,40 bis 1,30 US-Dollar. Ein Claude-Konto auf diesem Gerät braucht es dann nicht.</p>
<ol style="margin:0;padding-left:20px;display:grid;gap:6px"><li>In der ${nachDraussen("https://platform.claude.com/", "Claude Console")} anmelden und Guthaben aufladen.</li><li>Ein niedriges Monatslimit setzen, zum Beispiel 5 US-Dollar.</li><li>Einen Schlüssel nur für FernSeiten anlegen und hier einfügen.</li></ol>
<label class="feld"><span>API-Schlüssel</span><input type="password" id="schluessel" placeholder="sk-ant-..." autocomplete="off" autocapitalize="off" spellcheck="false"></label><div>${knopf("schluesselMerken", "Schlüssel speichern", { klasse: "haupt" })}</div>
<p class="leise klein">Der Schlüssel liegt nur auf diesem Gerät. Er steckt in keiner Sicherung und in keiner verschickten Reise. Wer das Gerät benutzt, kann damit auf deine Kosten fragen.</p></div></details>`;
}

function angabenInhalt(r) {
  const l = (g, k) => k.map(x => WAHL[g][x]).join(", "), alter = r.reisende.map(p => p.alter).filter(a => a !== null);
  const werte = {
    ziel: `${r.laender.map(landName).join(", ") || "noch offen"}${r.region ? `, ${r.region}` : ""}${startText(r) ? `, ab ${startText(r)}` : ""}`,
    zeit: `${zeitraumText(r)}, ${dauerText(r)}${r.mitAnreise ? `, davon ${naechteText(r.naechte)} vor Ort` : ""}`,
    reisende: `${r.name.trim() ? `„${r.name.trim()}“, ` : ""}${gruppenText(r)}`,
    budget: budgetGesamt(r) ? `${geld(r.budget, r.waehrung)} ${r.budgetArt === "gesamt" ? "für alle zusammen" : "pro Person"}, Anreise ${r.budgetMitFlug ? "enthalten" : "kommt extra"}` : "noch offen",
    bett: [l("unterkunft", r.unterkuenfte), WAHL.standard[r.standard], `Verpflegung: ${WAHL.verpflegung[r.verpflegung]}`, r.maxProNacht && `höchstens ${geld(r.maxProNacht, r.waehrung)} pro Nacht`].filter(Boolean).join(", "),
    unterwegs: WAHL.unterwegs[r.unterwegs] + (willFahren(r) ? `, höchstens ${r.maxFahrstunden} Std. am Tag` : ""),
    flug: anreiseText(r),
    stil: [l("interessen", r.interessen), WAHL.tempo[r.tempo]].filter(Boolean).join(", "),
    regeln: regelText(r) || "keine",
  };
  return `<section class="stapel"><h2>Deine Angaben</h2><dl class="zeilen">${FRAGEN.map(([k, t], i) => `<div><dt>${t}</dt><dd>${esc(werte[k])}</dd><button class="link" data-a="frage" data-w="${i}" aria-label="${t} ändern">Ändern</button></div>`).join("")}</dl></section><section class="band"><h2>Etwas durchspielen?</h2><p>Eine Variante übernimmt alle Angaben, und du änderst nur, was anders sein soll.</p><div>${knopf("varianteNeu", "Neue Variante")}</div></section>${checkListe(reiseCheck(r).filter(h => h.ziel !== "route"))}`;
}

function vergleichBlatt(r) {
  const v = reisen.filter(x => x.gruppe === r.gruppe).sort((a, b) => a.variante - b.variante);
  const z = [["Ziel", x => x.laender.map(landName).join(", ") || "offen"], ["Zeitraum", zeitraumText], ["Nächte vor Ort", x => String(x.naechte)], ["Stationen", x => x.stationen.map(ortsName).join(", ") || "keine"], ["Unterwegs", x => WAHL.unterwegs[x.unterwegs]], ["Standard", x => WAHL.standard[x.standard]], ["Anreise", x => anreiseText(x)], ["Kosten", x => (x.laender.length ? `ca. ${geld(kosten(x).gesamt, x.waehrung)}` : "offen")], ["Pro Person", x => (x.laender.length ? `ca. ${geld(Math.round(kosten(x).gesamt / personen(x)), x.waehrung)}` : "offen")]];
  const anders = z.filter(([, f]) => new Set(v.map(f)).size > 1);
  return blattForm("Varianten im Vergleich", anders.length ? `<div class="scroll"><table class="vergleich"><tr><th></th>${v.map(x => `<th>Variante ${buchstabe(x)}</th>`).join("")}</tr>${anders.map(([n, f]) => `<tr><th>${n}</th>${v.map(x => `<td>${esc(f(x))}</td>`).join("")}</tr>`).join("")}</table></div><p class="leise klein">Hier steht nur, was sich unterscheidet.</p>` : `<p>Die Varianten sind noch gleich. Ändere bei einer etwas, dann siehst du hier den Unterschied.</p>`);
}

// ---------- Station ----------
let stationNr = 0;
function stationBlatt(r) {
  const i = stationNr, s = r.stationen[i];
  if (!s) return "";
  const rest = r.naechte - verplant(r), alle = vorschlaege(r, i), drei = alle.slice(0, 3), uebrig = alle.slice(3), davor = r.stationen[i - 1];
  const vorschlag = v => `<button class="vorschlag" data-a="ortWahl" data-w="${v.ort.id}" aria-pressed="false">${fotoFlaeche(ortsFoto(v.ort, r), motivVon(r, { ortId: v.ort.id, land: v.ort.land }), { klein: true })}<div><b>${esc(v.ort.name)}</b><span class="klein">${esc(v.ort.text)}</span><span class="klein leise">${naechteText(v.ort.naechte)} empfohlen${v.halbe && davor ? `, ca. ${stundenText(v.halbe)} ab ${esc(ortsName(davor))}` : ""}</span></div></button>`;
  const wahl = drei.length && !s.ort ? `<div class="gruppe"><span class="marke">Passt zu deiner Reise</span><div class="vorschlaege">${drei.map(vorschlag).join("")}</div></div>` : "";
  const liste = alle.length ? `<label class="feld"><span>${s.ort ? "Anderer Ort" : "Weitere Orte"}</span><select id="ortsliste" data-ortsliste><option value="">Bitte auswählen</option>${(s.ort ? alle.filter(v => v.ort.id !== s.ortId) : uebrig).map(v => `<option value="${v.ort.id}">${esc(v.ort.name)}${v.halbe && davor ? ` (ca. ${stundenText(v.halbe)})` : ""}</option>`).join("")}</select></label>` : "";
  const o = ortVon(s.ortId);
  return blattForm(s.ort ? ortText(s) : `Station ${i + 1}`, `
<div class="reihe" style="justify-content:space-between"><b class="${rest < 0 ? "fehler" : ""}">${rest > 0 ? `Noch ${naechteText(rest)} offen` : rest < 0 ? `${naechteText(-rest)} zu viel` : "Alle Nächte verplant"}</b><span class="leise">${verplant(r)} von ${r.naechte}</span></div>
${s.ort ? `${fotoFlaeche(s.foto, motivVon(r, s), { stil: "height:230px;border-radius:6px", quelle: nachweis(s.foto) })}<div class="reihe">${knopf("stationsfoto", "Foto ändern")}</div>${o ? `<p>${esc(o.text)}</p>` : ""}` : ""}
${r.laender.length > 1 ? `<label class="feld"><span>Land</span><select id="stationsland" data-stationsland>${r.laender.map(c => `<option value="${c}" ${landVon(r, s) === c ? "selected" : ""}>${esc(landName(c))}</option>`).join("")}</select></label>` : ""}
${wahl}${liste}${textfeld(r, `s:${i}:ort`, alle.length ? "Oder eigener Ort" : "Ort", "z. B. Swakopmund")}
${zaehler(`s:${i}:naechte`, s.naechte, "Nächte an diesem Ort", 1, 180)}${rest > 0 && s.ort ? `<button class="link" data-a="restHier">Restliche ${naechteText(rest)} hier bleiben</button>` : ""}
${s.haeuser.length ? `<div class="gruppe"><span class="marke">Unterkünfte vom Reiseexperten</span>${haeuserKacheln(s, s.haeuser, "stationHaus", h => h.name === s.unterkunft)}</div>` : ""}${textfeld(r, `s:${i}:unterkunft`, s.haeuser.length ? "Gewählt oder eigene Unterkunft" : "Name der Unterkunft", "falls schon bekannt")}
${kacheln(r, `s:${i}:weiter`, "weiter", i === r.stationen.length - 1 ? anreiseArt(r) === "flug" ? "Zurück zum Flughafen" : "Zurück nach Hause" : "Weiter zur nächsten Station")}
${zaehler(`s:${i}:halbeStunden`, s.halbeStunden, s.geschaetzt ? "Dauer der Etappe, geschätzt" : "Dauer der Etappe", 0, 60, s.halbeStunden ? stundenText(s.halbeStunden) : "offen")}
${textfeld(r, `s:${i}:notiz`, "Notiz", "z. B. Bootstour früh buchen", { lang: true })}
<details class="mehr" ${s.heftText ? "open" : ""}><summary>Text für das Magazin</summary>${textfeld(r, `s:${i}:heftText`, "Artikel", "z. B. worauf ihr euch hier freut", { lang: true })}${s.tipps.length ? `<p class="klein" style="margin-top:10px">Tipps: ${esc(s.tipps.join(" · "))} <button class="link" data-a="tippsWeg">Tipps entfernen</button></p>` : ""}</details>
<div class="reihe">${knopf("stationWeg", "Station löschen")}<span class="fuell"></span>${rest > 0 && s.ort && r.stationen.length < 30 ? knopf("stationNaechste", "Nächste Station", { klasse: "haupt" }) : knopf("blattZu", "Fertig", { klasse: "haupt" })}</div>`);
}

// ---------- Fotos ----------
const ortsFotos = new Map(); // Vorschaubilder für Ortsvorschläge
const inArbeit = new Set();
let holtOrte = Promise.resolve();
function ortsFoto(o, r) {
  if (ortsFotos.has(o.id)) return ortsFotos.get(o.id);
  ortsFotos.set(o.id, null);
  holtOrte = holtOrte.then(async () => {
    try {
      const l = await fotosSuchen(fotoBegriffe(r, { ortId: o.id, land: o.land, ort: o.name }).slice(0, 1));
      if (l[0]) { ortsFotos.set(o.id, l[0]); if (blatt.open && blattBau) zeigenWennFrei(); }
    } catch { ortsFotos.delete(o.id); }
  });
  return null;
}
/** Sucht für alles, was noch kein Foto hat, von selbst eins aus. */
async function fotosErgaenzen(r) {
  if (!navigator.onLine || !r.laender.length) return;
  const offen = [...(r.titelfoto ? [] : [null]), ...r.stationen.filter(s => s.ort.trim().length > 2 && !s.foto)].filter(s => !inArbeit.has(s ? s.id + s.ort : r.id + r.laender[0]));
  if (!offen.length) return;
  offen.forEach(s => inArbeit.add(s ? s.id + s.ort : r.id + r.laender[0]));
  for (const s of offen) {
    try {
      const schon = new Set([r.titelfoto, ...r.stationen.map(x => x.foto)].filter(Boolean).map(f => f.url)), name = s && s.ort;
      const treffer = (await fotosSuchen(fotoBegriffe(r, s))).find(f => !schon.has(f.url));
      const jetzt = reiseMit(r.id), ziel = s ? jetzt && jetzt.stationen.find(x => x.id === s.id) : jetzt;
      if (!treffer || !ziel || (s && ziel.ort !== name)) continue;
      if (s ? ziel.foto : ziel.titelfoto) continue;
      if (s) ziel.foto = treffer; else ziel.titelfoto = treffer;
      sichern();
      if (ort.id === r.id && ort.art === "reise") zeigenWennFrei();
    } catch { inArbeit.delete(s ? s.id + s.ort : r.id + r.laender[0]); return; }
  }
}
let fotoZiel = null; // { station: id oder null, treffer, stand, wort }
function fotoBlatt(r) {
  const z = fotoZiel;
  return blattForm("Foto wählen", `<div class="reihe"><label class="knopf">Eigenes Foto<input type="file" accept="image/*" id="eigenesFoto" hidden></label></div><form class="reihe" data-form="fotosuche" style="flex-wrap:nowrap"><input type="search" id="fotowort" value="${esc(z.wort)}" placeholder="Suchbegriff, am besten Englisch" aria-label="Suchbegriff"><button class="knopf haupt">Suchen</button></form>${z.stand ? `<p class="leise">${esc(z.stand)}</p>` : ""}<div class="fotowahl">${z.treffer.map((f, i) => `<button data-a="fotoNehmen" data-w="${i}" aria-label="${esc(f.titel)}">${fotoFlaeche(f, "meer", { klein: true })}</button>`).join("")}</div><p class="leise klein">Freie Fotos von Wikimedia Commons. Der Name des Fotografen steht immer am Bild und im Heft.</p>`);
}
async function fotosZeigen(r, begriffe) {
  fotoZiel.stand = "Fotos werden gesucht …"; fotoZiel.treffer = [];
  const z = fotoZiel;
  blattAuf(() => fotoBlatt(r));
  try { z.treffer = (await fotosSuchen(begriffe)).slice(0, 30); z.stand = z.treffer.length ? "" : "Keine passenden Fotos gefunden. Versuch es mit einem allgemeineren Begriff."; }
  catch { z.stand = "Die Fotosuche ist gerade nicht erreichbar. Ist das Gerät online?"; }
  if (fotoZiel === z && blatt.open) setzen(blatt, fotoBlatt(r));
}
function fotoSetzen(r, foto) {
  const s = fotoZiel.station && r.stationen.find(x => x.id === fotoZiel.station);
  if (s) s.foto = foto; else r.titelfoto = foto;
  sichern(r); blattZu(); zeigen();
}

// ---------- Reiseexperte ----------
// Welche KI antwortet, merkt sich jedes Gerät für sich.
let gem = null; // { aufgabe, eigene, antwort, fehler, ergebnis, gewaehlt, laeuft, schritt, text, kosten }
const neueAufgabe = k => ({ aufgabe: k, eigene: "", antwort: "", fehler: "", ergebnis: null, gewaehlt: {}, laeuft: null, schritt: "", text: "", kosten: 0, station: "", lage: 0, kopiert: false, flug: null });
const frageAn = (r, g) => expertenFrage(r, g.aufgabe, g.aufgabe === "planb" ? planBText(r, g) : g.eigene);
const frageText = (r, g) => (g.aufgabe === "tagebuch" ? tagebuchFrage(r, g) : frageAn(r, g));
const kostenZeile = () => (gem.kosten ? `<p class="leise klein">Diese Anfrage hat ca. ${dollar(gem.kosten)} gekostet.</p>` : "");
function expertenBlatt(r) {
  const a = AUFGABEN[gem.aufgabe], auto = schluessel(), fehler = gem.fehler ? `<p class="fehler" role="alert">${esc(gem.fehler)}</p>` : "";
  if (gem.ergebnis) return blattForm(a.titel, ergebnisInhalt(r));
  if (gem.laeuft) return blattForm(a.titel, `<div class="denkt" role="status"><i></i><p id="schritt"><b>${esc(gem.schritt)}</b></p></div><p>Das kann ein paar Minuten dauern. Lass die App so lange offen und das Display an.</p><div>${knopf("abbrechen", "Abbrechen")}</div>`);
  if (gem.text) return blattForm(a.titel, `<p class="leise">${esc(gem.eigene)}</p><div class="antworttext">${esc(gem.text)}</div>${kostenZeile()}<div class="reihe">${knopf("antwortKopieren", "Antwort kopieren")}${knopf("nochmalFragen", "Neue Frage", { klasse: "haupt" })}</div>`);
  const ansehen = `<details class="mehr"><summary>Frage ansehen</summary><div class="vorschau" id="fragetext">${esc(frageText(r, gem))}</div></details>`;
  const frage = gem.aufgabe === "planb" ? planBForm(r, gem) : gem.aufgabe === "tagebuch" ? tagebuchForm(r, gem) : gem.aufgabe === "frage" ? `<label class="feld"><span>Was willst du wissen?</span><textarea id="eigeneFrage" placeholder="z. B. Lohnt sich ein Abstecher nach Lüderitz?">${esc(gem.eigene)}</textarea></label>` : "";
  const oeffnen = (text, klasse) => `<a class="knopf ${klasse}" data-a="frageKopieren" href="${CLAUDE}" target="_blank" rel="noopener">${text} ${ZEICHEN.raus}</a>`;
  if (auto) return blattForm(a.titel, `${frage}${fehler}${kostenZeile()}<div>${knopf("losfragen", gem.fehler ? "Noch mal versuchen" : "Claude fragen", { klasse: "haupt" })}</div>${ansehen}`);
  if (!a.liest || (a.fragt && !gem.kopiert)) return blattForm(a.titel, `${frage}<div>${oeffnen("Kopieren und Claude öffnen", "haupt")}</div><p class="leise">In Claude ins Textfeld einfügen und absenden.</p>${ansehen}`);
  return blattForm(a.titel, `<ol class="schritte"><li><div><b>In Claude einfügen und absenden</b><p class="leise">Die Frage ist schon kopiert.</p>${oeffnen("Noch mal kopieren und öffnen", "")}</div></li><li><div><b>Antwort kopieren</b><p class="leise">In Claude unter der fertigen Antwort auf das Kopieren-Symbol tippen, dann hierher zurück.</p></div></li><li><div><b>Antwort einsetzen</b>${fehler}${navigator.clipboard && navigator.clipboard.readText ? `<p class="leise">Fragt dein Gerät nach, tippe auf „Einsetzen“.</p><div>${knopf("antwortHolen", "Antwort einsetzen", { klasse: "haupt" })}</div>` : ""}<details class="mehr" ${gem.antwort && gem.fehler ? "open" : ""}><summary>Von Hand einfügen</summary><textarea id="antwort" placeholder="Antwort von Claude" aria-label="Antwort von Claude">${esc(gem.antwort)}</textarea><div style="margin-top:10px">${knopf("antwortLesen", "Übernehmen")}</div></details></div></li></ol>${ansehen}`);
}

// Offene Frage merken: Auf dem iPhone kann die App neu laden, während Claude offen ist.
const WARTE_LAGER = "fernseiten.wartet";
const warteSetzen = w => { try { w ? localStorage.setItem(WARTE_LAGER, JSON.stringify(w)) : localStorage.removeItem(WARTE_LAGER); } catch {} };
const warteLesen = () => { try { const w = JSON.parse(localStorage.getItem(WARTE_LAGER)); return w && AUFGABEN[w.aufgabe] && Date.now() - w.zeit < 3 * 3600e3 && reiseMit(w.id) ? w : null; } catch { return null; } };
/** Zurück aus Claude: Blatt zum Einsetzen zeigen. Wo der Browser es schon erlaubt hat, wird die Antwort gleich gelesen. */
async function zurueckAusClaude() {
  const w = warteLesen();
  if (!w || (gem && gem.ergebnis)) return;
  if (ort.id !== w.id) { gehe(`reise/${w.id}/experte`); lesen(); }
  if (!gem || gem.aufgabe !== w.aufgabe || !blatt.open) { gem = Object.assign(neueAufgabe(w.aufgabe), { station: w.station || "", lage: w.lage || 0, eigene: w.eigene || "", kopiert: true }); blattAuf(() => expertenBlatt(hier())); }
  try {
    if ((await navigator.permissions.query({ name: "clipboard-read" })).state !== "granted") return;
    const text = await navigator.clipboard.readText();
    if (text.includes("{") && !istFrage(text)) antwortPruefen(hier(), text);
  } catch {}
}
const istFrage = t => t.includes("Du bist der FernSeiten-Reiseexperte.");

async function losfragen() {
  const auftrag = gem, id = ort.id, r = hier();
  if (auftrag.laeuft) return;
  if (auftrag.aufgabe === "frage" && !auftrag.eigene.trim()) { melden("Schreib zuerst deine Frage auf."); return; }
  if (auftrag.aufgabe === "tagebuch" && !schreibTage(r, auftrag).length) { melden("Alle Tage haben schon einen Text."); return; }
  const halt = new AbortController();
  Object.assign(auftrag, { laeuft: halt, schritt: "Claude liest deine Angaben", fehler: "", kosten: 0 });
  const zeigenBlatt = () => { if (gem === auftrag && blatt.open) { setzen(blatt, expertenBlatt(hier())); blatt.scrollTop = 0; } };
  zeigenBlatt();
  let wach = null; try { wach = await navigator.wakeLock.request("screen"); } catch {}
  try {
    let frage = frageText(r, auftrag);
    if (auftrag.aufgabe === "tagebuch" && nurTagebuch(r).bilder) frage = await mitBildern(r, auftrag, frage);
    const text = await claudeFragen(frage, {
      signal: halt.signal, suchen: AUFGABEN[auftrag.aufgabe].suchen,
      beiSchritt: s => { auftrag.schritt = s; const f = $("#schritt b"); if (f && gem === auftrag) f.textContent = s; },
      beiKosten: k => { auftrag.kosten += k; try { localStorage.setItem(AUSGABEN_LAGER, String(ausgaben() + k)); } catch {} },
    });
    auftrag.laeuft = null;
    if (AUFGABEN[auftrag.aufgabe].liest) antwortDeuten(auftrag, reiseMit(id) || r, text); else auftrag.text = text.trim();
  } catch (f) { auftrag.laeuft = null; if (f.name === "AbortError") { if (gem === auftrag && blatt.open) blattZu(); return; } auftrag.fehler = f.message; }
  finally { if (wach) wach.release().catch(() => {}); }
  if (gem !== auftrag) return;
  if (ort.id === id && ort.art === "reise") { if (blatt.open) zeigenBlatt(); else blattAuf(() => expertenBlatt(hier())); }
}
/** Zwei Unterkünfte zum Antippen, dazu ein Link zum Nachprüfen. */
const haeuserKacheln = (s, l, aktion, gewaehlt, vorsatz = "") => `<div class="haeuser">${l.map((h, k) => `<div><button class="kachel" data-a="${aktion}" data-w="${vorsatz}${k}" aria-pressed="${gewaehlt(h, k)}"><b>${esc(h.name)}</b><span class="klein">${esc(h.warum)}</span>${h.preis ? `<span class="klein">ca. ${geld(h.preis)} pro Nacht</span>` : ""}</button>${nachDraussen(`https://www.google.com/search?q=${encodeURIComponent(`${h.name} ${s.ort}`)}`, "Im Netz ansehen")}</div>`).join("")}</div>`;
function ergebnisInhalt(r) {
  const e = gem.ergebnis, warnung = `<p class="leise klein">Von Claude vorgeschlagen. Bitte prüfen, bevor ihr bucht.</p>${kostenZeile()}`;
  const wahl = (s, i, l) => haeuserKacheln(s, l, "hausWahl", (_, k) => gem.gewaehlt[i] === k, `${i}|`), zahlGewaehlt = Object.keys(gem.gewaehlt).length;
  if (gem.aufgabe === "route") {
    const v = verplant(e.reise), mit = e.reise.stationen.filter(s => s.haeuser.length).length;
    return `<p><b>${mehr(e.reise.stationen.length, "Station", "Stationen")}, ${naechteText(v)}</b>${v !== r.naechte ? ` <span class="fehler">Deine Reise hat ${naechteText(r.naechte)}.</span>` : ""}</p>${mit ? `<p>Tippe an jedem Ort die Unterkunft an, die dir gefällt. Offene kannst du später in der Station auswählen.</p>` : ""}${e.reise.stationen.map((s, i) => `<section class="routenort"><h3><span class="nr">${i + 1}</span> ${esc(ortText(s))}, ${naechteText(s.naechte)}</h3>${e.warum[i] ? `<p class="leise">${esc(e.warum[i])}</p>` : ""}${s.haeuser.length ? wahl(s, i, s.haeuser) : `<p class="klein leise">Keine sichere Unterkunft gefunden.</p>`}</section>`).join("")}${e.reise.verbindungen ? verbindungenVorschau(e.reise, e.reise.verbindungen, gem.flug) : ""}${e.hinweise.length ? `<div class="stapel"><h3>Hinweise</h3><ul style="margin:0;padding-left:20px">${e.hinweise.map(h => `<li>${esc(h)}</li>`).join("")}</ul></div>` : ""}${warnung}${mit ? `<p><b>${zahlGewaehlt} von ${mit}</b> Unterkünften ausgewählt</p>` : ""}<div class="reihe">${r.stationen.length ? knopf("routeVariante", "Als neue Variante", { klasse: "haupt" }) + knopf("routeNehmen", "Meine Route ersetzen") : knopf("routeNehmen", "Route übernehmen", { klasse: "haupt breit" })}</div>`;
  }
  if (gem.aufgabe === "unterkunft") return `<p>Tippe an, was dir gefällt. Offene kannst du später in der Station auswählen.</p>${r.stationen.map((s, i) => (e[i] && e[i].length ? `<section class="routenort"><h3><span class="nr">${i + 1}</span> ${esc(ortText(s))}</h3>${wahl(s, i, e[i])}</section>` : "")).join("")}${warnung}${knopf("haeuserNehmen", "Vorschläge übernehmen", { klasse: "haupt breit" })}`;
  if (gem.aufgabe === "verbindungen") return `${e.anreise.length ? `<p>Tippe an, was dir am besten passt. Du kannst das später ändern.</p>` : ""}${verbindungenVorschau(r, e, gem.flug)}${warnung}${knopf("verbindungenNehmen", "Vorschläge übernehmen", { klasse: "haupt breit" })}`;
  if (gem.aufgabe === "tagebuch") return tagebuchErgebnis(r, e);
  if (gem.aufgabe === "tacheles") return `<ol class="schritte">${e.map(p => `<li><div><b>${esc(p.titel)}</b><p>${esc(p.text)}</p></div></li>`).join("")}</ol>${kostenZeile()}${knopf("tachelesNehmen", "Bei der Route speichern", { klasse: "haupt breit" })}`;
  if (gem.aufgabe === "planb") return `<p>Tippe an, was du behalten willst. Es steht dann unter „Unterwegs“ beim Ort.</p><div class="stapel">${e.map((p, k) => `<button class="kachel option" data-a="planBWahl" data-w="${k}" aria-pressed="${!!gem.gewaehlt[k]}"><b>${esc(p.titel)}</b><span>${esc(p.text)}</span></button>`).join("")}</div>${kostenZeile()}${knopf("planBNehmen", "Auswahl behalten", { klasse: "haupt breit" })}`;
  if (gem.aufgabe === "packen") return `${e.klima ? `<div class="stapel"><h3>Wetter zur Reisezeit</h3><p>${esc(e.klima)}</p></div>` : ""}<div class="stapel"><h3>Kommt auf die Liste</h3><ul class="impf">${e.dazu.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>${warnung}${knopf("packenNehmen", "Auf die Packliste setzen", { klasse: "haupt breit" })}`;
  return `<p><b>${e.vorwort ? "Vorwort und " : ""}${mehr(e.texte.length, "Artikel", "Artikel")}</b> für dein Heft${r.stationen.some(s => s.heftText) ? ". Vorhandene Artikel dieser Stationen werden ersetzt." : "."}</p>${e.vorwort ? `<div class="vorschau">${esc(e.vorwort)}</div>` : ""}${e.texte.map(t => `<details class="mehr"><summary>${esc(ortText(r.stationen[t.i]))}</summary><div class="vorschau">${esc(t.text)}${t.tipps.length ? "\n\nTipps:\n" + esc(t.tipps.join("\n")) : ""}</div></details>`).join("")}${warnung}${knopf("texteNehmen", "Ins Magazin übernehmen", { klasse: "haupt breit" })}`;
}
function antwortDeuten(auftrag, r, text) {
  auftrag.antwort = text; auftrag.fehler = "";
  try {
    if (istFrage(text)) throw new Error("In der Zwischenablage liegt noch deine Frage. Tippe in Claude unter der Antwort auf das Kopieren-Symbol.");
    auftrag.ergebnis = { route: routeAusAntwort, verbindungen: verbindungenAusAntwort, unterkunft: unterkuenfteAusAntwort, texte: texteAusAntwort, packen: packenAusAntwort, tacheles: tachelesAusAntwort, planb: planBAusAntwort, tagebuch: tagebuchAusAntwort }[auftrag.aufgabe](r, antwortLesen(text));
    auftrag.gewaehlt = {};
  } catch (f) { auftrag.fehler = f.message; }
}
function antwortPruefen(r, text) {
  antwortDeuten(gem, r, text);
  if (gem.ergebnis) warteSetzen(null);
  setzen(blatt, expertenBlatt(r)); if (gem.ergebnis) blatt.scrollTop = 0;
}

// ---------- Senden und Sichern ----------
const b64 = b => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const vonB64 = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const durch = async (bytes, strom) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(strom)).arrayBuffer());
async function verpacken(r) {
  const k = klon(r);
  if (k.titelfoto && k.titelfoto.eigen) k.titelfoto = null;
  k.start = startGrob(k.start); k.strecke = null;
  if (k.tagebuch) k.tagebuch = { ...k.tagebuch, fotos: [], orte: [] };
  k.stationen.forEach(s => { if (s.foto && s.foto.eigen) s.foto = null; });
  const roh = new TextEncoder().encode(JSON.stringify(k));
  return window.CompressionStream ? "FS1." + b64(await durch(roh, new CompressionStream("deflate"))) : "FS0." + b64(roh);
}
async function auspacken(text) {
  const m = text.replace(/\u200b/g, "").match(/FS([01])\.([\w-]+)/);
  if (!m) throw new Error("Darin steckt keine Reise. Kopiere die ganze Nachricht, auch die lange Zeile am Ende.");
  try {
    let b = vonB64(m[2]);
    if (m[1] === "1") b = await durch(b, new DecompressionStream("deflate"));
    const r = reiseLesen(JSON.parse(new TextDecoder().decode(b)));
    if (r) return r;
  } catch {}
  throw new Error("Die Nachricht ist unvollständig angekommen. Lass sie dir noch mal schicken und kopiere sie ganz.");
}
let ein = { text: "", fehler: "" };
const haeuserEintragen = l => l.forEach((s, i) => { if (i in gem.gewaehlt && s.haeuser[gem.gewaehlt[i]]) s.unterkunft = s.haeuser[gem.gewaehlt[i]].name; });
const einfuegenBlatt = () => blattForm("Reise einfügen", `<p>Kopiere die Nachricht mit der Reise und füge sie hier ein.</p><textarea id="reisetext" aria-label="Nachricht mit der Reise" placeholder="Nachricht einfügen">${esc(ein.text)}</textarea>${ein.fehler ? `<p class="fehler" role="alert">${esc(ein.fehler)}</p>` : ""}<div class="reihe">${navigator.clipboard && navigator.clipboard.readText ? knopf("reiseHolen", "Aus Zwischenablage einfügen", { klasse: "haupt" }) : ""}${knopf("reiseLesen", "Reise übernehmen")}</div>`);
async function reiseAnnehmen(text) {
  ein = { text, fehler: "" };
  try { einbau = await auspacken(text); } catch (f) { ein.fehler = f.message; setzen(blatt, einfuegenBlatt()); return; }
  const da = reiseMit(einbau.id);
  if (!da) return aktionen.einbauNeu();
  blattAuf(() => blattForm(reiseTitel(einbau), `<p>Diese Reise gibt es hier schon. Deine Fassung ist vom ${new Date(da.geaendert).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}, die neue vom ${new Date(einbau.geaendert).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}.</p><div class="stapel">${knopf("einbauErsetzen", "Meine Fassung ersetzen", { klasse: "haupt" })}${knopf("einbauVariante", "Als Variante dazulegen")}</div>`));
}
const kopieren = async t => {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const f = Object.assign(document.createElement("textarea"), { value: t }); f.style.cssText = "position:fixed;opacity:0"; (blatt.open ? blatt : document.body).append(f); f.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {} f.remove(); return ok;
};
async function dateiGeben(blob, name) {
  const datei = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [datei] })) {
    try { await navigator.share({ files: [datei] }); return; } catch (f) { if (f.name === "AbortError") return; }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const dateiName = t => t.replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "Reise";
const freieVariante = g => { const da = new Set(reisen.filter(x => x.gruppe === g).map(x => x.variante)); let n = 0; while (da.has(n)) n++; return Math.min(n, 25); };

// Eine Variante ist wieder ein Entwurf: Buchungen und Ausgaben gehören zur ursprünglichen Reise.
const varianteSaeubern = n => Object.assign(n, { status: "", buchungen: {}, ausgaben: [], tacheles: null, tagebuch: null });

// ---------- Was die Knöpfe tun ----------
const hier = () => reiseMit(ort.id);
const fertigAendern = (r, neu = true) => { sichern(r); if (neu) zeigen(); };
const aktionen = {
  nichts() {}, blattZu, heim: () => gehe(""), ueberblick: () => gehe(`reise/${ort.id}/angaben`),
  neu() { const r = neueReise(); reisen.push(r); sichern(r); laenderWort = kontinent = ""; gehe(`reise/${r.id}/frage/0`); },
  oeffnen(id) { const r = reiseMit(id); gehe(r.fertig ? `reise/${id}/${ort.art === "reise" ? ort.reiter : statusVon(r) === "gebucht" && laeuftGerade(r) ? "unterwegs" : "route"}` : `reise/${id}/frage/${r.schritt}`); },
  reiter(k) { gehe(`reise/${ort.id}/${k}`, true); },
  frage(n) { laenderWort = kontinent = ""; gehe(`reise/${ort.id}/frage/${n}`); },
  hinweis(z) { const n = FRAGEN.findIndex(f => f[0] === z); n >= 0 ? aktionen.frage(n) : aktionen.reiter(z); },
  frageWeiter() { const r = hier(), n = ort.n + 1; if (n >= FRAGEN.length) { r.fertig = true; r.schritt = 0; sichern(r); gehe(`reise/${r.id}/route`); } else { if (!r.fertig) r.schritt = n; sichern(r); gehe(`reise/${r.id}/frage/${n}`); } },
  frageZurueck() { gehe(`reise/${ort.id}/frage/${ort.n - 1}`); },
  kontinent(id) {
    const vorher = kontinent; laenderWort = ""; kontinent = id; zeigen();
    const z = $("#zielauswahl"), k = $(id ? "#kontinentZurueck" : `#kontinent-${vorher}`);
    if (k) k.focus({ preventScroll: true });
    if (z && z.getBoundingClientRect().top < 0) z.scrollIntoView({ block: "start" });
  },
  landWeg(c) { aktionen.land(c); },
  land(c) { const r = hier(); r.laender = r.laender.includes(c) ? r.laender.filter(x => x !== c) : [...r.laender, c]; if (!r.fertig || !r.stationen.length) r.titelfoto = null; laenderWort = ""; const art = r.anreiseMit; anreiseAufraeumen(r); if (!r.fertig || art !== r.anreiseMit) anreiseNaechte(r); fertigAendern(r); },
  eins(w) { const r = hier(), [f, k] = w.split("|"); ablegen(r, f, k); fertigAendern(r); if (f === "anreiseMit" && anreiseArt(r) !== "flug" && !r.start) aktionen.start(); },
  wunschmonat(w) { const r = hier(); r.wunschmonat = +w === 0 || r.wunschmonat === +w ? null : +w; fertigAendern(r); },
  viele(w) { const r = hier(), [f, k] = w.split("|"), l = holen(r, f); ablegen(r, f, l.includes(k) ? l.filter(x => x !== k) : [...l, k]); fertigAendern(r); },
  zaehlen(w) {
    const r = hier(), [f, d] = w.split("|"), n = +d;
    if (f === "personen") { const z = Math.min(12, Math.max(1, r.reisende.length + n)); while (r.reisende.length < z) r.reisende.push({ name: "", alter: null }); r.reisende.length = z; }
    else if (f === "reisetage") { const start = abfahrt(r); reisetageSetzen(r, Math.min(180, reisetage(r) + n)); r.ankunft = tagPlus(start, r.hinNaechte); }
    else { const [min, max] = GRENZEN[f.startsWith("s:") ? "s." + f.split(":")[2] : f]; ablegen(r, f, Math.min(max, Math.max(min, holen(r, f) + n))); }
    fertigAendern(r);
  },
  start() { const r = hier(); startSuche = { text: r.start ? r.start.text : r.startort, treffer: null, laeuft: false, fehler: "", merken: true }; blattAuf(() => startBlatt(hier())); if (!r.start) $("#startText").focus(); },
  async startSuchen() {
    const f = $("#startText"), text = f.value.trim();
    if (!text) return f.focus();
    f.blur(); Object.assign(startSuche, { text, treffer: null, laeuft: true, fehler: "", merken: $("#startMerken").checked });
    const neu = () => { if (blatt.open && $("#startText")) setzen(blatt, startBlatt(hier())); };
    neu();
    try { startSuche.treffer = await adressenSuchen(text); } catch { startSuche.fehler = navigator.onLine === false ? "Du bist offline. Für die Suche braucht die App Internet." : "Die Adresssuche antwortet gerade nicht. Versuch es später noch mal oder nimm deinen Standort."; }
    startSuche.laeuft = false; neu();
  },
  startNehmen(i) { startSetzen(startLesen(startSuche.treffer[i])); },
  startStandard() { startSuche.merken = true; startSetzen(standardStart()); },
  startVergessen() { standardStartMerken(null); melden("Die Standardadresse ist gelöscht. Reisen behalten ihre Startadresse."); setzen(blatt, startBlatt(hier())); },
  startHier() {
    const name = $("#startText").value.trim(), zeig = () => { if (blatt.open && $("#startText")) setzen(blatt, startBlatt(hier())); };
    Object.assign(startSuche, { text: name, laeuft: true, fehler: "", treffer: null, merken: $("#startMerken").checked }); zeig();
    navigator.geolocation.getCurrentPosition(p => { startSuche.laeuft = false; if (!blatt.open) return; const o = name.replace(/^.*\d{4,5}\s+/, "").split(",").pop().trim(); startSetzen(startLesen({ text: name || "Mein Standort", ort: /\d/.test(o) ? "" : o, breite: p.coords.latitude, laenge: p.coords.longitude })); },
      () => { Object.assign(startSuche, { laeuft: false, fehler: "Der Standort ist nicht freigegeben. Erlaube ihn in den Einstellungen oder such die Adresse." }); zeig(); }, { timeout: 15000, maximumAge: 600000 });
  },
  streckeNeu() { streckenFehler.clear(); zeigen(); },
  abflug() { blattAuf(() => abflugBlatt(hier())); },
  abflugWahl(w) { const r = hier(); r.abreiseort = w; sichern(r); blattZu(); zeigen(); $("#abflug").focus({ preventScroll: true }); },
  abflugEigen() { const f = $("#eigenerAbflug"), t = f.value.trim().slice(0, 80); if (t) aktionen.abflugWahl(t); else f.focus(); },
  anreiseZaehlt(w) { const r = hier(); r.mitAnreise = w === "1"; fertigAendern(r); },
  standardMerken() { const r = hier(), ok = standardReisendeMerken(r.reisende); fertigAendern(r); melden(ok ? "Gemerkt. Neue Reisen starten mit dieser Gruppe." : "Das konnte nicht gespeichert werden."); },
  standardNehmen() { const r = hier(), std = standardReisende(); if (std) r.reisende = std; fertigAendern(r); },
  standardWeg() { standardReisendeMerken(null); zeigen(); melden("Standard gelöscht."); },
  personWeg(i) { const r = hier(); r.reisende.splice(+i, 1); fertigAendern(r); },
  regelDazu() { const r = hier(), f = $("#eigeneRegel"), t = f.value.trim().slice(0, 160); if (!t) return f.focus(); if (!r.eigeneRegeln.includes(t)) r.eigeneRegeln.push(t); f.value = ""; fertigAendern(r); },
  regelWeg(i) { const r = hier(); r.eigeneRegeln.splice(+i, 1); fertigAendern(r); },
  dauerAnpassen() { const r = hier(); r.naechte = Math.min(180, verplant(r)); fertigAendern(r); },

  stationNeu() { const r = hier(); stationAnlegen(r); stationNr = r.stationen.length - 1; sichern(r); zeigen(); blattAuf(() => stationBlatt(hier())); },
  stationNaechste() { aktionen.stationNeu(); },
  station(i) { stationNr = +i; blattAuf(() => stationBlatt(hier())); },
  ortWahl(id) { const r = hier(), o = ortVon(id); ortUebernehmen(r, stationNr, o); if (ortsFotos.get(id) && !r.stationen.some(s => s.foto && s.foto.url === ortsFotos.get(id).url)) r.stationen[stationNr].foto = ortsFotos.get(id); fertigAendern(r); blatt.scrollTop = 0; },
  restHier() { const r = hier(); r.stationen[stationNr].naechte += r.naechte - verplant(r); fertigAendern(r); },
  stationWeg() { const r = hier(), i = stationNr; sicherFragen("Station löschen?", `${ortText(r.stationen[i])} verschwindet aus der Route.`, "Löschen", () => { stationLoeschen(r, i); fertigAendern(r); }); },
  tippsWeg() { const r = hier(); r.stationen[stationNr].tipps = []; fertigAendern(r); },
  schieben(w) { const r = hier(), [i, d] = w.split("|").map(Number); stationTauschen(r, i, i + d); fertigAendern(r); },

  packDazu() { const r = hier(), f = $("#packNeu"), t = f.value.trim(); if (!t) return f.focus(); r.packEigene.push({ id: neueId(), text: t.slice(0, 160) }); f.value = ""; fertigAendern(r); },
  packWeg(id) { const r = hier(); r.packFertig = r.packFertig.filter(x => x !== id); if (r.packEigene.some(x => x.id === id)) r.packEigene = r.packEigene.filter(x => x.id !== id); else r.packWeg.push(id); fertigAendern(r); },
  packNeuAnfang() { const r = hier(); sicherFragen("Packliste zurücksetzen?", "Alle Häkchen verschwinden, und entfernte Dinge kommen zurück. Eigene Einträge bleiben.", "Zurücksetzen", () => { r.packFertig = []; r.packWeg = []; fertigAendern(r); }); },
  packenNehmen() { const r = hier(); for (const t of gem.ergebnis.dazu) r.packEigene.push({ id: neueId(), text: t }); r.packEigene = r.packEigene.slice(0, 100); blattZu(); sichern(r); gehe(`reise/${r.id}/vorher`); },

  titelfoto() { const r = hier(); fotoZiel = { station: null, treffer: [], wort: r.laender[0] ? landNameEn(r.laender[0]) : "", stand: "" }; fotosZeigen(r, fotoBegriffe(r, null)); },
  stationsfoto() { const r = hier(), s = r.stationen[stationNr], b = fotoBegriffe(r, s); fotoZiel = { station: s.id, treffer: [], wort: b[0] || "", stand: "" }; fotosZeigen(r, b); },
  fotoNehmen(i) { fotoSetzen(hier(), fotoZiel.treffer[+i]); },

  aufgabe(w) {
    const r = hier(), [k, i] = w.split("|");
    if (gem && gem.laeuft) { if (gem.aufgabe === k) { blattAuf(() => expertenBlatt(hier())); return; } gem.laeuft.abort(); }
    gem = neueAufgabe(k);
    if (k === "tagebuch") { if (!auswertung(r).tage.length) { if (blatt.open) blattZu(); aktionen.reiter("tagebuch"); melden("Lade zuerst Fotos hoch oder leg einen Tag an."); return true; } gem.station = i || ""; }
    if (k === "planb") { const p = heutePlatz(r); gem.station = r.stationen[i !== undefined ? +i : p.art === "da" ? p.i : 0].id; }
    blattAuf(() => expertenBlatt(hier()));
    if (AUFGABEN[k].fragt) return;
    if (schluessel()) { losfragen(); return; }
    return aktionen.frageKopieren();
  },
  losfragen() { losfragen(); },
  abbrechen() { if (gem && gem.laeuft) gem.laeuft.abort(); },
  nochmalFragen() { gem = neueAufgabe("frage"); setzen(blatt, expertenBlatt(hier())); },
  antwortKopieren() { kopieren(gem.text).then(ok => melden(ok ? "Antwort kopiert." : "Kopieren ging nicht.")); },
  frageKopieren() {
    if (AUFGABEN[gem.aufgabe].liest) { warteSetzen({ id: ort.id, aufgabe: gem.aufgabe, zeit: Date.now(), station: gem.station, lage: gem.lage, eigene: gem.eigene }); if (!gem.kopiert) { const g = gem; setTimeout(() => { g.kopiert = true; if (gem === g && blatt.open) setzen(blatt, expertenBlatt(hier())); }, 600); } }
    kopieren(frageText(hier(), gem)).then(ok => melden(ok ? "Frage kopiert. In Claude einfügen." : "Kopieren ging nicht. Öffne „Frage ansehen“ und kopiere den Text von Hand."));
    return true;
  },
  schluesselMerken() {
    const t = $("#schluessel").value.trim();
    if (!schluesselGueltig(t)) { melden("Das sieht nicht nach einem API-Schlüssel aus. Er beginnt mit sk-ant-."); return; }
    try { localStorage.setItem(SCHLUESSEL_LAGER, t); } catch { melden("Der Schlüssel konnte nicht gespeichert werden."); return; }
    warteSetzen(null); zeigen(); melden("Automatik ist an.");
  },
  schluesselWeg() { sicherFragen("Schlüssel löschen?", "Danach läuft der Reiseexperte wieder über Kopieren und Einsetzen. In der Claude Console bleibt der Schlüssel gültig, bis du ihn dort löschst.", "Löschen", () => { try { localStorage.removeItem(SCHLUESSEL_LAGER); } catch {} zeigen(); }); },
  async antwortHolen() { let t = ""; try { t = await navigator.clipboard.readText(); } catch {} if (t.trim()) antwortPruefen(hier(), t); else melden("Es kam nichts an. Füge die Antwort von Hand ins Feld ein."); },
  antwortLesen() { antwortPruefen(hier(), $("#antwort").value); },
  routeNehmen(ja) {
    const r = hier(), n = gem.ergebnis.reise, da = buchListe(r).filter(x => x.ok && /^(bett|weg):/.test(x.id)).length;
    if (da && ja !== true) { sicherFragen("Gebuchte Route ersetzen?", `${da === 1 ? "Eine abgehakte Buchung gehört zu deiner jetzigen Route und verschwindet" : `${da} abgehakte Buchungen gehören zu deiner jetzigen Route und verschwinden`} samt Buchungsnummer aus der Liste. Storniert wird dadurch nichts.`, "Ersetzen", () => aktionen.routeNehmen(true)); return; }
    for (const s of r.stationen) for (const k of ["bett:", "weg:"]) delete r.buchungen[k + s.id];
    haeuserEintragen(n.stationen); if (n.verbindungen) r.verbindungen = { ...n.verbindungen, gewaehlt: gem.flug }; else if (r.verbindungen) r.verbindungen.wege = [];
    r.stationen = n.stationen; r.laender = n.laender; blattZu(); sichern(r); gehe(`reise/${r.id}/route`);
  },
  routeVariante() { const r = hier(), n = klon(gem.ergebnis.reise); haeuserEintragen(n.stationen); if (n.verbindungen) n.verbindungen.gewaehlt = gem.flug; varianteSaeubern(n); n.id = neueId(); n.variante = freieVariante(r.gruppe); reisen.push(n); blattZu(); sichern(n); gehe(`reise/${n.id}/route`); },
  hausWahl(w) { const [i, k] = w.split("|").map(Number), oben = blatt.scrollTop; if (gem.gewaehlt[i] === k) delete gem.gewaehlt[i]; else gem.gewaehlt[i] = k; setzen(blatt, expertenBlatt(hier())); blatt.scrollTop = oben; },
  haeuserNehmen() { const r = hier(); r.stationen.forEach((s, i) => { if (gem.ergebnis[i] && gem.ergebnis[i].length) s.haeuser = gem.ergebnis[i]; }); haeuserEintragen(r.stationen); blattZu(); sichern(r); gehe(`reise/${r.id}/route`); },
  stationHaus(k) { const r = hier(), s = r.stationen[stationNr], n = s.haeuser[+k].name; s.unterkunft = s.unterkunft === n ? "" : n; fertigAendern(r); },
  texteNehmen() { const r = hier(), e = gem.ergebnis; if (e.vorwort) r.vorwort = e.vorwort; for (const t of e.texte) Object.assign(r.stationen[t.i], { heftText: t.text, tipps: t.tipps }); blattZu(); sichern(r); gehe(`reise/${r.id}/magazin`); },

  async pdfBauen() {
    const r = hier(), stand = r.geaendert;
    pdf = { laeuft: true, text: "PDF wird vorbereitet …" }; zeigen();
    try {
      const blob = await pdfBauen(r, (n, alle) => { pdf.text = `Seite ${n} von ${alle} …`; const k = $('[data-a="nichts"]'); if (k) k.textContent = pdf.text; });
      pdf = { id: r.id, stand, datei: blob };
      melden("Das PDF ist fertig.");
    } catch (f) { console.error(f); pdf = null; melden("Das PDF konnte nicht erstellt werden. Versuch es noch mal."); }
    zeigen();
  },
  pdfTeilen() { dateiGeben(pdf.datei, `FernSeiten ${dateiName(reiseTitel(hier()))}.pdf`); },

  menue() { blattAuf(() => blattForm("Reise verwalten", `<div class="stapel">${textfeld(hier(), "name", "Name der Reise", reiseTitel(hier()))}${knopf("varianteNeu", "Neue Variante")}${knopf("frage", "Fragen noch mal durchgehen", { w: "0" })}${reisen.filter(x => x.gruppe === hier().gruppe).length > 1 ? knopf("varianteWeg", `Variante ${buchstabe(hier())} löschen`) : ""}${knopf("reiseWeg", "Ganze Reise löschen")}</div>`)); },
  vergleichen() { blattAuf(() => vergleichBlatt(hier())); },
  varianteNeu() { const r = hier(), n = varianteSaeubern(klon(r)); n.id = neueId(); n.variante = freieVariante(r.gruppe); n.stationen.forEach(s => { const alt = s.id; s.id = neueId(); if (n.verbindungen) for (const w of n.verbindungen.wege) if (w.id === alt) w.id = s.id; }); reisen.push(n); sichern(n); if (blatt.open) blattZu(); gehe(`reise/${n.id}/${ort.reiter || "angaben"}`); melden(`Variante ${buchstabe(n)} angelegt.`); },
  varianteWeg() { const r = hier(); sicherFragen(`Variante ${buchstabe(r)} löschen?`, "Das lässt sich nicht rückgängig machen.", "Löschen", () => { reisen = reisen.filter(x => x.id !== r.id); sichern(); gehe(`reise/${reisen.find(x => x.gruppe === r.gruppe).id}/route`, true); }); },
  reiseWeg() { const r = hier(); sicherFragen("Ganze Reise löschen?", "Alle Varianten verschwinden. Das lässt sich nicht rückgängig machen.", "Löschen", () => { reisen = reisen.filter(x => x.gruppe !== r.gruppe); sichern(); gehe("", true); }); },

  async senden() {
    const r = hier(), eigene = [r.titelfoto, ...r.stationen.map(s => s.foto)].some(f => f && f.eigen) || nurTagebuch(r).fotos.length > 0;
    const text = `${reiseTitel(r)} aus FernSeiten. So öffnest du die Reise: diese ganze Nachricht kopieren, in der App auf der Startseite „Reise einfügen“ antippen.\n\n${await verpacken(r)}`;
    aktionen.sendenLos = async () => { if (navigator.share) { try { await navigator.share({ text }); return; } catch (f) { if (f.name === "AbortError") return; } } melden(await kopieren(text) ? "Kopiert. Jetzt in eine Nachricht einfügen." : "Kopieren ging nicht."); };
    aktionen.sendenKopie = async () => melden(await kopieren(text) ? "Kopiert. Jetzt in eine Nachricht einfügen." : "Kopieren ging nicht.");
    blattAuf(() => blattForm("Reise senden", `<p>Die Reise geht als Nachricht raus, zum Beispiel per WhatsApp. Darin stecken alle Angaben, auch Alter, Budget, Buchungsnummern und Ausgaben.</p>${eigene ? `<p class="leise">Eigene Fotos passen nicht in die Nachricht und bleiben auf diesem Gerät.</p>` : ""}<div class="reihe">${navigator.share ? knopf("sendenLos", "Nachricht senden", { klasse: "haupt" }) : ""}${knopf("sendenKopie", "Nachricht kopieren", { klasse: navigator.share ? "" : "haupt" })}</div>`));
  },
  einfuegen() { ein = { text: "", fehler: "" }; blattAuf(einfuegenBlatt); },
  async reiseHolen() { let t = ""; try { t = await navigator.clipboard.readText(); } catch {} if (t.trim()) reiseAnnehmen(t); else melden("Es kam nichts an. Füge die Nachricht von Hand ins Feld ein."); },
  reiseLesen() { reiseAnnehmen($("#reisetext").value); },
  einbauNeu() { if (reisen.some(x => x.gruppe === einbau.gruppe && x.variante === einbau.variante)) einbau.variante = freieVariante(einbau.gruppe); einbauFertig(einbau); },
  einbauErsetzen() { const da = reiseMit(einbau.id); if (da && da.tagebuch && da.tagebuch.fotos.length) einbau.tagebuch = { ...(einbau.tagebuch || da.tagebuch), fotos: da.tagebuch.fotos, orte: da.tagebuch.orte }; reisen = reisen.filter(x => x.id !== einbau.id); einbauFertig(einbau); },
  einbauVariante() { einbau.id = neueId(); einbau.variante = freieVariante(einbau.gruppe); einbauFertig(einbau); },
  sicherung() { dateiGeben(new Blob([JSON.stringify({ app: "FernSeiten", version: VERSION, reisen, regeln: standardRegeln() }, null, 1)], { type: "application/json" }), `FernSeiten Sicherung ${heute()}.json`); },
  sicherungLesen() { $("#sicherungsdatei").click(); },
  async installieren() { if (installFrage) { installFrage.prompt(); await installFrage.userChoice; installFrage = null; zeigen(); } },
};
Object.assign(aktionen, begleiterAktionen, verbindungsAktionen, tagebuchAktionen);
function einbauFertig(r) { reisen.push(r); sichern(); blattZu(); gehe(r.fertig ? `reise/${r.id}/route` : `reise/${r.id}/frage/${r.schritt}`); melden("Reise übernommen."); }

document.addEventListener("click", e => {
  const el = e.target.closest("[data-a]");
  if (!el || el.disabled) return;
  const f = aktionen[el.dataset.a];
  if (f && f(el.dataset.w) !== true && el.tagName === "A") e.preventDefault();
});
// Jeder Tastendruck wird gesichert, neu gezeichnet wird erst beim Verlassen des Felds.
document.addEventListener("input", e => {
  const el = e.target, r = hier();
  if (el.id === "laendersuche") { laenderWort = el.value; $("#laenderliste").innerHTML = laenderListe(r); return; }
  if (el.id === "eigeneFrage") { gem.eigene = el.value; $("#fragetext").textContent = frageText(r, gem); return; }
  if (begleiterEingabe(el, r)) return;
  if (el.id === "antwort") { gem.antwort = el.value; return; }
  if (!r || !el.dataset.feld) return;
  let w = el.value;
  if ("zahl" in el.dataset) { const z = w.replace(/\D/g, "").slice(0, 7); if (z !== w) el.value = z; w = z === "" ? null : +z; }
  ablegen(r, el.dataset.feld, w);
  sichern(r);
});
document.addEventListener("change", async e => {
  const el = e.target, r = hier(), d = el.dataset;
  if (el.id === "sicherungsdatei" && el.files[0]) {
    try {
      const datei = JSON.parse(await el.files[0].text()), l = datei.reisen.map(reiseLesen).filter(Boolean); let n = 0;
      for (const x of l) { const da = reiseMit(x.id); if (da && da.geaendert >= x.geaendert) continue; reisen = reisen.filter(y => y.id !== x.id); reisen.push(x); n++; }
      if (datei.regeln && !regelListe(standardRegeln()).length) try { standardRegelnMerken({ regelStufen: {}, ...datei.regeln }); } catch {}
      sichern(); zeigen(); melden(n ? `${mehr(n, "Reise", "Reisen")} eingelesen.` : "Alles schon auf dem neuesten Stand.");
    } catch { melden("Das ist keine Sicherung von FernSeiten."); }
    return;
  }
  if (tagebuchWahl(el, r)) return;
  if (begleiterWahl(el, r)) return;
  if (!r) return;
  if (el.id === "eigenesFoto" && el.files[0]) { try { fotoSetzen(r, await eigenesSichern(el.files[0])); } catch { melden("Das Foto konnte nicht übernommen werden."); } return; }
  if (d.pack) r.packFertig = el.checked ? [...r.packFertig, d.pack] : r.packFertig.filter(x => x !== d.pack);
  else if (d.schalter) {
    ablegen(r, d.schalter, el.checked);
    // Solange noch nie ein Tag gewählt wurde, startet der Kalender in der besten Reisezeit.
    if (d.schalter === "hatDatum" && el.checked && !r.datumGesetzt) r.ankunft = r.mitAnreise ? tagPlus(terminVorschlag(r), r.hinNaechte) : terminVorschlag(r);
  }
  else if (d.bezahlt) r.bezahlt = el.checked ? [...r.bezahlt, d.bezahlt] : r.bezahlt.filter(x => x !== d.bezahlt);
  else if (d.flug) fluegeSetzen(r, d.flug === "hinNaechte" ? +el.value : r.hinNaechte, d.flug === "rueckNaechte" ? +el.value : r.rueckNaechte);
  else if ("datum" in d) { if (el.value) { r.ankunft = r.mitAnreise ? tagPlus(el.value, r.hinNaechte) : el.value; r.datumGesetzt = true; } }
  else if ("ortsliste" in d) { if (el.value) return aktionen.ortWahl(el.value); return; }
  else if ("stationsland" in d) ablegen(r, `s:${stationNr}:land`, el.value);
  else if (!d.feld) return;
  if (d.feld && d.feld.endsWith(":ort")) { const s = r.stationen[stationNr], o = katalogOrt(s.ort, landVon(r, s)); if (o && flach(o.name) === flach(s.ort.trim())) ortUebernehmen(r, stationNr, o, true); else etappenSchaetzen(r); }
  sichern(r);
  // Erst den Tipp auf den nächsten Knopf durchlassen, dann neu zeichnen.
  setTimeout(zeigenWennFrei, 180);
});
document.addEventListener("submit", e => { e.preventDefault(); if (e.target.dataset.form === "fotosuche") { const w = $("#fotowort").value.trim(); if (w) { fotoZiel.wort = w; fotosZeigen(hier(), [w]); } } });
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "eigeneRegel") aktionen.regelDazu(); else if (e.key === "Enter" && e.target.id === "eigenerAbflug") aktionen.abflugEigen(); else if (e.key === "Enter" && e.target.id === "packNeu") aktionen.packDazu(); else if (e.key === "Enter" && e.target.id === "buchNeu") aktionen.buchDazu(); else if (e.key === "Enter" && e.target.id === "stdRegelNeu") aktionen.stdRegelDazu(); else if (e.key === "Enter" && (e.target.id === "kBetrag" || e.target.id === "kText")) aktionen.ausgabeDazu(); else if (e.key === "Enter" && e.target.id === "kKurs") e.target.blur(); else if (e.key === "Enter" && e.target.id === "startText") aktionen.startSuchen(); else if (e.key === "Enter" && e.target.matches("input[data-feld]")) e.target.blur(); });
document.addEventListener("toggle", e => { if (e.target.dataset && e.target.dataset.posten) { if (e.target.open) { postenAuf = e.target.dataset.posten; for (const d of app.querySelectorAll("details.posten[open]")) if (d !== e.target) d.open = false; } else if (postenAuf === e.target.dataset.posten) postenAuf = ""; } }, true);
addEventListener("hashchange", lesen);
document.addEventListener("scroll", e => { if (e.target.classList && e.target.classList.contains("reiter")) reiterRand(e.target); }, { capture: true, passive: true });
addEventListener("resize", () => { const n = $(".reiter"); if (n) reiterRand(n); });
addEventListener("online", zeigenWennFrei);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") zurueckAusClaude(); });

lesen();
try { localStorage.removeItem("fernseiten.helfer"); } catch {}
zurueckAusClaude();
warnungenHolen().then(neu => { if (neu) zeigenWennFrei(); }).catch(() => {});
appFotosHolen().then(neu => { if (neu && ort.art !== "reise") zeigenWennFrei(); }).catch(() => {});
if (!lesefehler) eigeneAufraeumen(reisen).catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

// Von der Idee bis nach Hause: Status, Buchungsliste, Ablauf unterwegs, Reisekasse, Tacheles, Plan B und die festen Reiseregeln.
"use strict";

const tageBis = (von, bis) => Math.round((new Date(bis) - new Date(von)) / 864e5);
const ersterTag = r => (r.mitAnreise ? abfahrt(r) : r.ankunft);
const letzterTag = r => (r.mitAnreise ? heimkehr(r) : abreiseVorOrt(r));
const laeuftGerade = r => r.hatDatum && ersterTag(r) <= heute() && heute() <= letzterTag(r);
const dezimal = n => new Intl.NumberFormat("de-DE", { maximumFractionDigits: 4 }).format(n);
const geldGenau = (n, w) => new Intl.NumberFormat("de-DE", { style: "currency", currency: w }).format(n);
/** Liest "12,50", "1.250" und "1.250,00" so, wie man es hier schreibt. */
function betragLesen(t) {
  if (/-/.test(t)) return null;
  let w = String(t).replace(/[^\d.,]/g, "");
  if (w.includes(",")) w = w.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(w)) w = w.replace(/\./g, "");
  const n = /^\d*\.?\d+$|^\d+\.$/.test(w) ? parseFloat(w) : NaN;
  return n > 0 && n < 1e9 ? n : null;
}

// ---------- Status ----------
const STATUS = { idee: "Idee", entwurf: "Entwurf", gebucht: "Gebucht", gemacht: "Gemacht" };
/** Ohne eigene Angabe folgt der Status der Route. Gebuchte Reisen wandern nach der Heimkehr von allein weiter. */
function statusVon(r) {
  if (r.status === "gebucht" && r.hatDatum && letzterTag(r) < heute()) return "gemacht";
  return r.status || (r.fertig && r.stationen.length ? "entwurf" : "idee");
}
/** Von mehreren Varianten steht die gebuchte im Regal, sonst die zuletzt geänderte. */
function regalReisen(alle) {
  const gruppen = new Map();
  for (const r of [...alle].sort((a, b) => b.geaendert - a.geaendert)) { const da = gruppen.get(r.gruppe); if (!da || (r.status === "gebucht" && da.status !== "gebucht")) gruppen.set(r.gruppe, r); }
  return [...gruppen.values()];
}
function regal(alle) {
  const l = regalReisen(alle), heft = r => {
    const n = alle.filter(x => x.gruppe === r.gruppe).length, s = statusVon(r), noch = tageBis(heute(), ersterTag(r));
    const wann = s !== "gebucht" ? "" : !r.hatDatum ? "Termin fehlt noch" : noch > 0 ? `noch ${mehr(noch, "Tag", "Tage")}` : "läuft gerade";
    return `<button class="titelheft" data-a="oeffnen" data-w="${r.id}">${fotoFlaeche(titelFoto(r), motivVon(r), { innen: `<div class="schleier"></div><span>FernSeiten</span><span>${esc(reiseTitel(r))}</span>` })}<div><strong>${esc(reiseTitel(r))}</strong><span class="leise klein">${r.fertig ? `${dauerText(r)}${n > 1 ? `, ${n} Varianten` : ""}` : `Frage ${r.schritt + 1} von ${FRAGEN.length}`}</span>${wann ? `<span class="klein wann">${wann}</span>` : ""}</div></button>`;
  };
  const teile = [["gebucht", "Gebucht"], ["entwurf", "Entwürfe"], ["idee", "Ideen"], ["gemacht", "Gemacht"]].map(([k, name]) => {
    const x = l.filter(r => statusVon(r) === k);
    if (k === "gebucht") x.sort((a, b) => (a.hatDatum ? a.ankunft : "9") < (b.hatDatum ? b.ankunft : "9") ? -1 : 1);
    return x.length ? `<div class="gruppe"><h3>${name}</h3><div class="regal">${x.map(heft).join("")}</div></div>` : "";
  });
  return `<div class="weit">${teile.join("")}</div>`;
}

// ---------- Buchen ----------
const fernreise = r => !r.laender.length || r.laender.some(c => !EU.has(c));
/** Alles, was vor der Reise zu klären und zu buchen ist, in sinnvoller Reihenfolge. */
function buchListe(r) {
  const l = [], fern = fernreise(r), art = anreiseArt(r), dazu = (id, text, x = {}) => l.push({ id, text, zusatz: "", nr: false, wochen: 0, stand: "", ...x });
  const reise = r.hatDatum ? `${abfahrt(r)}|${heimkehr(r)}` : "", spanne = r.hatDatum ? `${datum(abfahrt(r))} bis ${datum(heimkehr(r), true)}` : "";
  const wahl = anreiseWahl(r), anreiseZusatz = wahl ? `. Ausgesucht: ${anreiseKurz(wahl)}${wahl.buchen ? `, buchen: ${wahl.buchen}` : ""}` : "";
  dazu("pass", fern ? "Reisepässe prüfen" : "Ausweise prüfen", { zusatz: fern ? "Viele Länder verlangen, dass der Pass noch sechs Monate gültig ist." : "Personalausweis oder Reisepass muss für die ganze Reise gelten.", wochen: 12 });
  if (fern) dazu("einreise", "Einreiseregeln prüfen", { zusatz: "Visum oder Online-Anmeldung nötig? Das steht beim Auswärtigen Amt.", wochen: 10 });
  if (art === "flug") dazu("flug", "Flüge buchen", { zusatz: [`Ab ${r.abreiseort}`, WAHL.flugklasse[r.flugklasse], spanne].filter(Boolean).join(", ") + anreiseZusatz, nr: true, stand: `${r.abreiseort}|${reise}`, ziel: "verbindungen" });
  if (art === "bahn") dazu("flug", "Bahnfahrt buchen", { zusatz: [WAHL.bahnKlasse[r.bahnKlasse], spanne].filter(Boolean).join(", ") + anreiseZusatz, nr: true, stand: reise, ziel: "verbindungen" });
  if (art === "auto" && r.hinNaechte + r.rueckNaechte) dazu("zwischen", "Zwischenübernachtung buchen", { zusatz: `Hin ${r.hinNaechte}, zurück ${r.rueckNaechte}`, nr: true, stand: `${r.hinNaechte}|${r.rueckNaechte}|${reise}` });
  if (art === "auto") dazu("maut", "Vignetten, Maut und Fähren klären", { zusatz: "Auch für die Länder auf dem Weg.", wochen: 3 });
  dazu("schutz", "Versicherungen klären", { zusatz: "Reiserücktritt am besten gleich nach der ersten Buchung, dazu Auslandskranken mit Rücktransport.", nr: true });
  for (const e of buchEtappen(r)) {
    const w = wegVorschlag(r, e.s.id);
    dazu(`weg:${e.s.id}`, `${{ flug: "Flug", faehre: "Fähre", oeffentlich: "Bus oder Bahn" }[e.art]} ${etappenName(r, e)}`, { zusatz: [e.tag && datum(e.tag, true), w && w.anbieter, w && w.preis && `ca. ${geld(w.preis)} pro Person`, w && w.buchen && `buchen: ${w.buchen}`].filter(Boolean).join(", "), nr: true, stand: `${e.s.ort}|${e.nach ? e.nach.ort : ""}|${e.tag}`, ziel: "verbindungen" });
  }
  if (jemandMietet(r)) dazu("auto", "Mietwagen buchen", { zusatz: r.automatik ? "Nur mit Automatik. Auf Vollkasko ohne Selbstbeteiligung achten." : "Auf Vollkasko ohne Selbstbeteiligung achten.", nr: true, stand: reise });
  if (r.stationen.length ? r.stationen.some(s => s.weiter === "fahrer") : r.unterwegs === "fahrer") dazu("fahrer", "Fahrer oder Guide buchen", { nr: true, stand: reise });
  if (r.stationen.length) r.stationen.forEach((s, i) => dazu(`bett:${s.id}`, `${ortsName(s)}: ${s.unterkunft || "Unterkunft buchen"}`, { zusatz: `${naechteText(s.naechte)}, ${tageText(r, i)}`, nr: true, stand: `${s.ort}|${s.unterkunft}|${s.naechte}|${r.hatDatum ? anreise(r, i) : ""}`, station: i, offen: !s.unterkunft }));
  else dazu("bett", "Unterkünfte buchen", { zusatz: "Sobald deine Route steht, siehst du hier jede Station einzeln." });
  if (fern && jemandMietet(r)) dazu("fuehrerschein", "Internationalen Führerschein klären", { zusatz: "Nur nötig, wenn das Land oder der Vermieter ihn verlangt.", wochen: 6 });
  if (fern) dazu("impfung", "Termin zur Impfberatung machen", { zusatz: "Manche Impfungen brauchen mehrere Wochen.", wochen: 8 });
  dazu("ausflug", "Ausflüge und Eintritte reservieren", { zusatz: "Was nur wenige Plätze hat, zuerst.", wochen: 4 });
  if (art === "flug") dazu("parken", "Weg zum Flughafen und Parken klären", { wochen: 2 });
  for (const x of r.buchEigene) dazu("eigen:" + x.id, x.text, { eigen: x.id, nr: true });
  return l.map(x => {
    const b = r.buchungen[x.id], bis = x.wochen && r.hatDatum ? tagPlus(ersterTag(r), -7 * x.wochen) : "";
    return { ...x, ok: !!(b && b.ok), nummer: (b && b.nr) || "", bis, geaendert: !!(b && b.ok && b.stand !== x.stand) };
  });
}
const nummerVon = (r, id) => (r.buchungen[id] && r.buchungen[id].nr) || "";

function buchenInhalt(r) {
  const l = buchListe(r), fertig = l.filter(x => x.ok).length, s = statusVon(r), h = heute();
  return `<section class="gruppe"><span class="marke">Wie weit ist diese Reise?</span><div class="kacheln vier">${Object.entries(STATUS).map(([k, t]) => `<button class="kachel" id="status-${k}" data-a="status" data-w="${k}" aria-pressed="${s === k}">${t}</button>`).join("")}</div>${s === "gebucht" && !r.hatDatum ? `<p class="fehler">Der Termin fehlt noch. Ohne ihn gibt es keinen Countdown.</p><div>${knopf("frage", "Termin eintragen", { w: ZEIT_FRAGE })}</div>` : ""}</section>
<section class="stapel"><h2>Buchen und klären</h2><p>${fertig} von ${l.length} erledigt. Die Liste folgt der Reihenfolge, in der du am besten vorgehst.</p><div class="balken" style="height:8px"><i style="width:${fertig / l.length * 100}%"></i></div>
<div>${l.map(x => {
    const spaet = x.bis && !x.ok && x.bis < h;
    return `<div class="buchung"><div class="pack"><label><input type="checkbox" id="bu-${esc(x.id.replace(/:/g, "-"))}" data-buch="${esc(x.id)}" ${x.ok ? "checked" : ""}><span>${esc(x.text)}</span></label>${x.eigen ? rund("buchWeg", "weg", `${x.text} löschen`, x.eigen) : ""}</div><div class="unter">${x.zusatz ? `<p class="leise klein">${esc(x.zusatz)}</p>` : ""}${x.bis && !x.ok ? `<p class="klein ${spaet ? "teilwarnung" : "leise"}">${spaet ? "Jetzt bald erledigen" : `Am besten bis ${datum(x.bis, true)}`}</p>` : ""}${x.offen && !x.ok ? `<button class="link" data-a="station" data-w="${x.station}">Unterkunft auswählen</button>` : ""}${x.ziel && !x.ok ? `<button class="link" data-a="reiter" data-w="${x.ziel}">Verbindungen ansehen</button>` : ""}${x.geaendert ? `<p class="klein teilwarnung">Nach dem Abhaken hat sich hier etwas geändert.</p><button class="link" data-a="buchPasst" data-w="${esc(x.id)}">Buchung passt trotzdem</button>` : ""}${x.ok && x.nr ? textfeld(r, `q:${x.id}`, "Buchungsnummer", "falls vorhanden") : ""}</div></div>`;
  }).join("")}</div>
<div class="reihe" style="flex-wrap:nowrap;align-items:end"><label class="feld fuell"><span>Eigener Punkt</span><input type="text" id="buchNeu" placeholder="z. B. Tauschpflanzen gießen lassen" autocomplete="off"></label>${knopf("buchDazu", "Dazu")}</div>
<p class="leise klein">Die Termine sind Richtwerte. Buchungsnummern gehen nicht an den Reiseexperten. Verschickst du die Reise, sind sie dabei.</p></section>`;
}

// ---------- Unterwegs ----------
/** Wo ist man heute? art: ohne, vor, hin, da, offen, heim, nach */
function heutePlatz(r) {
  const h = heute();
  if (!r.hatDatum) return { art: "ohne" };
  if (h < ersterTag(r)) return { art: "vor", noch: tageBis(h, ersterTag(r)) };
  if (h > letzterTag(r)) return { art: "nach" };
  const tag = tageBis(ersterTag(r), h) + 1, von = tageBis(ersterTag(r), letzterTag(r)) + 1;
  if (h < r.ankunft) return { art: "hin", tag, von };
  if (h >= abreiseVorOrt(r)) return { art: "heim", tag, von };
  const i = r.stationen.findIndex((s, k) => anreise(r, k) <= h && h < tagPlus(anreise(r, k), s.naechte));
  return i < 0 ? { art: "offen", tag, von } : { art: "da", tag, von, i, nacht: tageBis(anreise(r, i), h) + 1 };
}
const kartenSuche = s => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([s.unterkunft, s.ort].filter(Boolean).join(", "))}`;
const planBKnopf = (i, klasse = "knopf") => `<button class="${klasse}" data-a="aufgabe" data-w="planb|${i}">Plan B</button>`;

function unterwegsInhalt(r) {
  const p = heutePlatz(r), offen = buchListe(r).filter(x => !x.ok), st = packStand(packliste(r)), s = p.art === "da" && r.stationen[p.i];
  let kopf;
  if (p.art === "ohne") kopf = `<section class="stapel"><h2>Wann geht es los?</h2><p>Mit einem festen Termin zählt die App die Tage bis zur Abreise und zeigt dir unterwegs, was heute dran ist.</p><div>${knopf("frage", "Termin eintragen", { w: ZEIT_FRAGE, klasse: "haupt" })}</div></section>`;
  else if (p.art === "vor") kopf = `<section><div class="countdown"><b>${zahl(p.noch)}</b><span>${p.noch === 1 ? "Tag" : "Tage"} bis zur Abreise am ${datum(ersterTag(r), true)}</span></div></section>
<section class="stapel"><h2>Noch zu erledigen</h2>${offen.length ? `<div class="tagesliste">${offen.slice(0, 4).map(x => `<button data-a="reiter" data-w="buchen"><span>${esc(x.text)}</span>${x.bis ? `<span class="klein leise">${x.bis < heute() ? "jetzt bald" : `bis ${datum(x.bis)}`}</span>` : ""}</button>`).join("")}</div>${offen.length > 4 ? `<button class="link" data-a="reiter" data-w="buchen">Alle ${offen.length} offenen Punkte</button>` : ""}` : `<p>Alles gebucht und geklärt.</p>`}<button class="link" data-a="reiter" data-w="vorher">Packliste: ${st.fertig} von ${st.alle} gepackt</button></section>`;
  else if (p.art === "nach") kopf = `<section class="stapel"><h2>Willkommen zurück</h2><p>Die Reise endete am ${datum(letzterTag(r), true)}.</p><div class="reihe">${knopf("reiter", "Zum Reisetagebuch", { w: "tagebuch", klasse: "haupt" })}${statusVon(r) !== "gemacht" ? knopf("status", "Als gemacht markieren", { w: "gemacht" }) : ""}</div></section>`;
  else {
    const erste = r.stationen[0], weiter = s && p.nacht === s.naechte, nach = s && r.stationen[p.i + 1], nr = s && nummerVon(r, `bett:${s.id}`);
    const titel = p.art === "hin" ? `Anreise${erste ? ` nach ${esc(ortsName(erste))}` : ""}` : p.art === "heim" ? "Heimreise" : p.art === "offen" ? "Heute noch nichts geplant" : esc(ortText(s));
    const flugNr = (p.art === "hin" || p.art === "heim") && nummerVon(r, "flug");
    kopf = `<section class="heute"><p class="klein">Heute, Tag ${p.tag} von ${p.von}</p><h2>${titel}</h2>${s ? `<p>${s.unterkunft ? `<b>${esc(s.unterkunft)}</b><br>` : ""}Nacht ${p.nacht} von ${s.naechte}${nr ? `<br>Buchungsnummer ${esc(nr)}` : ""}</p>${weiter ? `<p>Morgen: ${nach ? `weiter nach ${esc(ortsName(nach))}` : "Abreise"}, ${esc(etappenText(r, p.i))}</p>` : ""}${s.notiz ? `<p>${esc(s.notiz)}</p>` : ""}` : ""}${flugNr ? `<p>Buchungsnummer ${esc(flugNr)}</p>` : ""}<div class="reihe">${s && s.ort ? `<a class="knopf" href="${esc(kartenSuche(s))}" target="_blank" rel="noopener">In Karten öffnen ${ZEICHEN.raus}</a>` : ""}${s ? planBKnopf(p.i) : ""}${knopf("reiter", "Ausgabe eintragen", { w: "kasse" })}${knopf("reiter", "Tagebuch", { w: "tagebuch" })}</div></section>`;
  }
  const zeile = (wann, name, dazu, jetzt, unten = "") => `<div class="tag ${jetzt ? "jetzt" : ""}" ${jetzt ? 'aria-current="date"' : ""}><span class="wann2">${wann}</span><div><b>${name}</b>${dazu}${unten}</div></div>`;
  const ablauf = r.stationen.length ? `<section class="stapel"><h2>Ablauf</h2><div>${r.mitAnreise ? zeile(r.hatDatum ? datum(abfahrt(r)) : "Start", "Anreise", `<span class="klein leise">${esc(anreiseWahl(r) ? [anreiseWahl(r).titel, anreiseWahl(r).hin].filter(Boolean).join(", ") : anreiseText(r))}</span>`, p.art === "hin") : ""}${r.stationen.map((x, i) => {
    const nr = nummerVon(r, `bett:${x.id}`);
    return zeile(r.hatDatum ? datum(anreise(r, i)) : naechteText(x.naechte), esc(ortText(x)), `<span class="klein">${[r.hatDatum && naechteText(x.naechte), x.unterkunft && esc(x.unterkunft), nr && `Nr. ${esc(nr)}`].filter(Boolean).join(", ")}</span>${x.notiz ? `<span class="klein leise">${esc(x.notiz)}</span>` : ""}`, p.art === "da" && p.i === i,
      `${x.planb.map((b, k) => `<div class="ausweich"><b>Plan B: ${esc(b.titel)}</b><p class="klein">${esc(b.text)}</p><button class="link" data-a="planBWeg" data-w="${i}|${k}">Verwerfen</button></div>`).join("")}${planBKnopf(i, "link")}`);
  }).join("")}${r.mitAnreise ? zeile(r.hatDatum ? datum(abreiseVorOrt(r)) : "Ende", "Heimreise", r.hatDatum ? `<span class="klein leise">zu Hause am ${datum(heimkehr(r))}</span>` : "", p.art === "heim") : ""}</div></section>` : `<section class="stapel"><h2>Ablauf</h2><p>Hier steht dein Tagesablauf, sobald die Route Stationen hat.</p><div>${knopf("reiter", "Zur Route", { w: "route" })}</div></section>`;
  return kopf + ablauf;
}

// ---------- Reisekasse ----------
const KASSEN_ART = { essen: "Essen und Trinken", ausflug: "Ausflüge", wege: "Tanken, Taxi, Bus", einkauf: "Einkäufe", sonst: "Sonstiges" };
const kassenVorschlag = r => Math.round(kosten(r).werte.filter(w => ["essen", "erlebnis", "reserve"].includes(w.p)).reduce((n, w) => n + w.betrag - (w.bezahlt || 0), 0));
let kasseNeu = { betrag: "", text: "", art: "essen", tag: "", fremd: false };
function kasseInhalt(r) {
  const w = r.waehrung, g = n => geldGenau(n, w), rahmen = r.kasseRahmen ?? kassenVorschlag(r), aus = r.ausgaben.reduce((n, x) => n + x.betrag, 0), rest = rahmen - aus;
  const alle = reisetage(r), tage = laeuftGerade(r) ? tageBis(heute(), letzterTag(r)) + 1 : r.hatDatum && heute() > letzterTag(r) ? 0 : alle;
  const jeArt = Object.keys(KASSEN_ART).map(k => [k, r.ausgaben.filter(x => x.art === k).reduce((n, x) => n + x.betrag, 0)]).filter(x => x[1]);
  const liste = r.ausgaben.map((x, i) => ({ ...x, i })).sort((a, b) => (a.tag === b.tag ? b.i - a.i : a.tag < b.tag ? 1 : -1));
  return `<section class="stapel"><div class="grosszahl"><b class="${rest < 0 ? "fehler" : ""}">${geld(Math.abs(Math.round(rest)), w)}</b><span>${rest < 0 ? "über der Reisekasse" : "noch in der Reisekasse"}</span></div><div class="balken" style="height:8px"><i style="width:${rahmen ? Math.min(100, aus / rahmen * 100) : aus ? 100 : 0}%"></i></div><p>${g(aus)} von ${geld(rahmen, w)} ausgegeben.${rest > 0 && tage ? ` Das sind noch ${geld(Math.floor(rest / tage), w)} am Tag für ${mehr(tage, "Tag", "Tage")}.` : ""}</p></section>
<section class="stapel"><h2>Neue Ausgabe</h2><div class="zwei"><label class="feld"><span>Betrag</span><input type="text" id="kBetrag" inputmode="decimal" value="${esc(kasseNeu.betrag)}" placeholder="z. B. 24,50" autocomplete="off"></label><label class="feld"><span>Datum</span><input type="date" id="kTag" value="${esc(kasseNeu.tag || heute())}"></label></div>
${r.kasseKurs ? `<label class="schalter"><span>Betrag ist in Landeswährung</span><input type="checkbox" id="kFremd" ${kasseNeu.fremd ? "checked" : ""}></label>` : ""}
<label class="feld"><span>Wofür?</span><input type="text" id="kText" value="${esc(kasseNeu.text)}" placeholder="z. B. Abendessen am Hafen" maxlength="80" autocomplete="off"></label><label class="feld"><span>Art</span><select id="kArt">${Object.entries(KASSEN_ART).map(([k, t]) => `<option value="${k}" ${kasseNeu.art === k ? "selected" : ""}>${t}</option>`).join("")}</select></label><div>${knopf("ausgabeDazu", "Eintragen", { klasse: "haupt" })}</div></section>
${liste.length ? `<section class="stapel"><h2>Ausgaben</h2>${jeArt.length > 1 ? `<dl class="strecke">${jeArt.map(([k, n]) => `<div><dt>${KASSEN_ART[k]}</dt><dd>${g(n)}</dd></div>`).join("")}</dl>` : ""}<div>${liste.map(x => `<div class="ausgabe"><div><b>${esc(x.text || KASSEN_ART[x.art])}</b><span class="klein leise">${datum(x.tag)}, ${KASSEN_ART[x.art]}${x.fremd ? `, ${dezimal(x.fremd)} in Landeswährung` : ""}</span></div><b>${g(x.betrag)}</b>${rund("ausgabeWeg", "weg", `${x.text || KASSEN_ART[x.art]} löschen`, x.id)}</div>`).join("")}</div></section>` : ""}
<section class="stapel"><h2>Einstellen</h2>${textfeld(r, "kasseRahmen", "Reisekasse für alle zusammen", `${zahl(kassenVorschlag(r))} vorgeschlagen`, { art: "zahl", hilfe: "Der Vorschlag ist dein offener Betrag für Essen, Ausflüge und Reserve aus den Kosten." })}<label class="feld"><span>Wechselkurs: 1 ${esc(w)} sind</span><input type="text" id="kKurs" inputmode="decimal" value="${r.kasseKurs ? esc(dezimal(r.kasseKurs)) : ""}" placeholder="in Landeswährung, z. B. 4,65" autocomplete="off"><small class="leise klein">Nur nötig, wenn du in Landeswährung einträgst. Den Kurs holt die App nicht selbst.</small></label></section>
<p class="leise klein">Zählt ihr zu zweit, führt am besten einer die Kasse. Die Geräte gleichen sich nicht von allein ab.</p>`;
}

// ---------- Tacheles ----------
const tachelesKasten = r => (r.tacheles ? `<section class="band"><h2>Tacheles</h2><p class="leise klein">Vom Reiseexperten, Stand ${datum(r.tacheles.stand, true)}</p><ol>${r.tacheles.punkte.map(p => `<li><b>${esc(p.titel)}</b>${p.text ? `<br>${esc(p.text)}` : ""}</li>`).join("")}</ol><div class="reihe">${aufgabeStart("tacheles", "Neu einholen", "link")}<button class="link" data-a="tachelesWeg">Entfernen</button></div></section>`
  : r.laender.length ? `<section class="band"><h2>Tacheles</h2><p>Was passt an dieser Reise nicht? Der Reiseexperte sagt dir ehrlich, wo es hakt.</p><div>${aufgabeStart("tacheles", "Ehrliche Meinung holen", "knopf")}</div></section>` : "");

// ---------- Plan B ----------
const LAGEN = ["Schlechtes Wetter", "Ausflug oder Unterkunft fällt aus", "Flug, Fähre oder Auto verspätet", "Jemand fühlt sich nicht fit", "Zu voll, wir wollen Ruhe", "Etwas anderes"];
function planBText(r, g) {
  const i = Math.max(0, r.stationen.findIndex(s => s.id === g.station)), s = r.stationen[i], p = heutePlatz(r);
  if (!s) return "";
  return `Es geht um Station ${i + 1}: ${ortText(s)}${s.unterkunft ? `, Unterkunft ${s.unterkunft}` : ""}, ${tageText(r, i).replace(/\.$/, "")}. ${p.art === "da" && p.i === i ? `Wir sind gerade dort, heute ist der ${datum(heute(), true)}, Nacht ${p.nacht} von ${s.naechte}.` : "Wir planen für den Fall der Fälle vor."}\nProblem: ${LAGEN[g.lage] || LAGEN[0]}.${g.eigene.trim() ? ` ${g.eigene.trim()}` : ""}`;
}
const planBForm = (r, g) => `${r.stationen.length > 1 ? `<label class="feld"><span>Wo?</span><select id="planBStation">${r.stationen.map(s => `<option value="${s.id}" ${s.id === g.station ? "selected" : ""}>${esc(ortText(s))}</option>`).join("")}</select></label>` : ""}<label class="feld"><span>Was ist los?</span><select id="planBLage">${LAGEN.map((t, i) => `<option value="${i}" ${i === g.lage ? "selected" : ""}>${t}</option>`).join("")}</select></label><label class="feld"><span>Mehr dazu</span><textarea id="eigeneFrage" maxlength="600" placeholder="z. B. Wir sind schon im Ort und haben noch fünf Stunden.">${esc(g.eigene)}</textarea></label>${g.lage === 3 ? `<p class="fehler">Im Notfall zuerst den örtlichen Notruf wählen oder die Unterkunft um Hilfe bitten.</p>` : ""}`;

// ---------- Reiseregeln ----------
const STUFEN = { ko: ["K.-o.", "Muss immer passen"], std: ["Standard", "Gilt, Ausnahme mit gutem Grund"], wunsch: ["Wunsch", "Schön, aber kein Muss"] };
const REGEL_LAGER = "fernseiten.regeln";
const stufeVon = (q, id) => (Object.hasOwn(q.regelStufen, id) && q.regelStufen[id] in STUFEN ? q.regelStufen[id] : "std");
const regelListe = q => [...q.regeln.map(k => ({ id: "k:" + k, text: WAHL.regeln[k] })), ...q.eigeneRegeln.map((t, i) => ({ id: "e:" + t, text: t, eigen: i }))].map(x => ({ ...x, stufe: stufeVon(q, x.id) }));
const regelnMit = (q, stufe) => regelListe(q).filter(x => x.stufe === stufe).map(x => x.text);
/** "K.-o.: Kein Nachtflug; Wunsch: Klimaanlage". Gibt es nur Standardregeln, reicht die Aufzählung. */
function regelText(q) {
  const l = regelListe(q);
  return l.every(x => x.stufe === "std") ? l.map(x => x.text).join("; ") : Object.keys(STUFEN).map(k => [k, regelnMit(q, k)]).filter(x => x[1].length).map(([k, t]) => `${STUFEN[k][0]}: ${t.join(", ")}`).join("; ");
}
const regelnSaeubern = q => ({ regeln: q.regeln.filter(k => k in WAHL.regeln), eigeneRegeln: [...new Set(q.eigeneRegeln.filter(t => typeof t === "string" && t.trim()).map(t => t.slice(0, 160)))].slice(0, 40), regelStufen: Object.fromEntries(Object.entries(q.regelStufen).filter(([k, v]) => /^[ke]:/.test(k) && v in STUFEN).slice(0, 80)) });
function standardRegeln() {
  try {
    const x = JSON.parse(localStorage.getItem(REGEL_LAGER));
    return x && Array.isArray(x.regeln) && Array.isArray(x.eigeneRegeln) ? regelnSaeubern({ ...x, regelStufen: x.regelStufen && typeof x.regelStufen === "object" ? x.regelStufen : {} }) : { regeln: [], eigeneRegeln: [], regelStufen: {} };
  } catch { return { regeln: [], eigeneRegeln: [], regelStufen: {} }; }
}
function standardRegelnMerken(q) { try { localStorage.setItem(REGEL_LAGER, JSON.stringify(regelnSaeubern(q))); return true; } catch { return false; } }
/** Liste der gewählten Regeln mit ihrer Strenge. wo: r für die Reise, s für den Standard. */
const regelZeilen = (q, wo) => (regelListe(q).length ? `<div>${regelListe(q).map(x => `<div class="regelzeile"><span>${esc(x.text)}</span><select data-stufe="${wo}|${esc(x.id)}" aria-label="Wie streng: ${esc(x.text)}">${Object.entries(STUFEN).map(([k, t]) => `<option value="${k}" ${x.stufe === k ? "selected" : ""}>${t[0]}</option>`).join("")}</select>${x.eigen !== undefined ? rund(wo === "r" ? "regelWeg" : "stdRegelWeg", "weg", `Regel entfernen: ${x.text}`, x.eigen) : "<span></span>"}</div>`).join("")}</div>` : "");
const stufenErklaert = `<p class="leise klein">${Object.values(STUFEN).map(([n, t]) => `<b>${n}:</b> ${t}`).join(". ")}.</p>`;
function regelnStart() {
  const q = standardRegeln(), da = regelListe(q).length;
  return `<section class="stapel"><h2>Meine Reiseregeln</h2>${da ? `<dl class="zeilen zweispaltig">${Object.entries(STUFEN).map(([k, [n]]) => { const t = regelnMit(q, k); return t.length ? `<div><dt>${n}</dt><dd>${esc(t.join(", "))}</dd></div>` : ""; }).join("")}</dl>` : `<p>Leg einmal fest, was dir auf jeder Reise wichtig ist. Jede neue Reise startet dann mit diesen Regeln.</p>`}<div>${knopf("regelnAuf", da ? "Regeln ändern" : "Regeln festlegen")}</div></section>`;
}
function regelnBlatt() {
  const q = standardRegeln();
  return blattForm("Meine Reiseregeln", `<p>Gilt für jede neue Reise. Reisen, die es schon gibt, bleiben unverändert.</p><div class="kacheln">${Object.entries(WAHL.regeln).map(([k, t]) => `<button class="kachel" id="sr-${k}" data-a="stdRegel" data-w="${k}" aria-pressed="${q.regeln.includes(k)}">${t}</button>`).join("")}</div>
<div class="stapel"><label class="feld"><span>Eigene Regel</span><input type="text" id="stdRegelNeu" placeholder="z. B. höchstens vier Unterkünfte" autocomplete="off"></label><div>${knopf("stdRegelDazu", "Regel hinzufügen")}</div></div>${regelListe(q).length ? `<div class="gruppe"><span class="marke">Wie streng?</span>${regelZeilen(q, "s")}${stufenErklaert}</div>` : ""}<div>${knopf("blattZu", "Fertig", { klasse: "haupt" })}</div>`);
}
function regelnInhalt(r) {
  const std = standardRegeln(), da = regelListe(r).length, stdDa = regelListe(std).length, gleich = regelText(std) === regelText(r);
  return `${kacheln(r, "regeln", "regeln", "")}<div class="stapel"><label class="feld"><span>Eigene Regel</span><input type="text" id="eigeneRegel" placeholder="z. B. höchstens drei Hotels" autocomplete="off"></label><div>${knopf("regelDazu", "Regel hinzufügen")}</div></div>
${da ? `<div class="gruppe"><span class="marke">Wie streng?</span>${regelZeilen(r, "r")}${stufenErklaert}</div>` : ""}${(da || stdDa) && !gleich ? `<div class="band"><p>${stdDa ? "Diese Reise weicht von deinen Reiseregeln ab. Das ist völlig in Ordnung." : "Sollen diese Regeln für jede neue Reise gelten?"}</p><div class="reihe">${stdDa ? knopf("regelnEinsetzen", "Meine Reiseregeln einsetzen") : ""}${da ? knopf("regelnMerken", "Für neue Reisen merken") : ""}</div></div>` : ""}`;
}

const begleiterAktionen = {
  status(k) { const r = hier(); r.status = k; if (k === "gebucht") for (const x of reisen) if (x.gruppe === r.gruppe && x !== r && x.status === "gebucht") x.status = ""; fertigAendern(r); },
  buchDazu() { const r = hier(), f = $("#buchNeu"), t = f.value.trim(); if (!t) return f.focus(); if (r.buchEigene.length >= 60) return melden("Mehr als 60 eigene Punkte passen nicht auf die Liste."); r.buchEigene.push({ id: neueId(), text: t.slice(0, 160) }); f.value = ""; fertigAendern(r); },
  buchWeg(id) { const r = hier(); r.buchEigene = r.buchEigene.filter(x => x.id !== id); delete r.buchungen["eigen:" + id]; fertigAendern(r); },
  buchPasst(id) { const r = hier(), x = buchListe(r).find(y => y.id === id); if (x) r.buchungen[id].stand = x.stand; fertigAendern(r); },
  ausgabeDazu() {
    const r = hier(), n = betragLesen(kasseNeu.betrag), fremd = kasseNeu.fremd && r.kasseKurs;
    if (!n) { melden("Trag einen Betrag ein, zum Beispiel 24,50."); $("#kBetrag").focus(); return; }
    const betrag = Math.round((fremd ? n / r.kasseKurs : n) * 100) / 100;
    if (!betrag) { melden("Der Betrag ist umgerechnet kleiner als ein Cent."); return; }
    r.ausgaben.push({ id: neueId(), betrag, fremd: fremd ? n : null, text: kasseNeu.text.trim().slice(0, 80), art: kasseNeu.art, tag: kasseNeu.tag || heute() });
    kasseNeu = { ...kasseNeu, betrag: "", text: "", tag: "" }; document.activeElement.blur(); fertigAendern(r); melden(`${geldGenau(betrag, r.waehrung)} eingetragen.`);
  },
  ausgabeWeg(id) { const r = hier(); r.ausgaben = r.ausgaben.filter(x => x.id !== id); fertigAendern(r); },
  tachelesNehmen() { const r = hier(); r.tacheles = { stand: heute(), punkte: gem.ergebnis }; blattZu(); sichern(r); gehe(`reise/${r.id}/route`); },
  tachelesWeg() { const r = hier(); r.tacheles = null; fertigAendern(r); },
  planBWahl(k) { const oben = blatt.scrollTop; if (gem.gewaehlt[k]) delete gem.gewaehlt[k]; else gem.gewaehlt[k] = true; setzen(blatt, expertenBlatt(hier())); blatt.scrollTop = oben; },
  planBNehmen() { const r = hier(), s = r.stationen.find(x => x.id === gem.station), l = gem.ergebnis.filter((_, k) => gem.gewaehlt[k]); if (!l.length) return melden("Tippe erst an, was du behalten willst."); if (s) s.planb = [...s.planb, ...l].slice(-6); blattZu(); sichern(r); gehe(`reise/${r.id}/unterwegs`); },
  planBWeg(w) { const r = hier(), [i, k] = w.split("|").map(Number); r.stationen[i].planb.splice(k, 1); fertigAendern(r); },
  regelnAuf() { blattAuf(regelnBlatt); },
  stdRegel(k) { const q = standardRegeln(); q.regeln = q.regeln.includes(k) ? q.regeln.filter(x => x !== k) : [...q.regeln, k]; standardRegelnMerken(q); zeigen(); },
  stdRegelDazu() { const q = standardRegeln(), f = $("#stdRegelNeu"), t = f.value.trim(); if (!t) return f.focus(); q.eigeneRegeln.push(t); f.value = ""; standardRegelnMerken(q); zeigen(); },
  stdRegelWeg(i) { const q = standardRegeln(); q.eigeneRegeln.splice(+i, 1); standardRegelnMerken(q); zeigen(); },
  regelnMerken() { const ok = standardRegelnMerken(hier()); zeigen(); melden(ok ? "Gemerkt. Neue Reisen starten mit diesen Regeln." : "Das konnte nicht gespeichert werden."); },
  regelnEinsetzen() { const r = hier(); Object.assign(r, standardRegeln()); fertigAendern(r); },
};
/** Eingaben dieser Seiten. Liefert true, wenn das Feld hierher gehört. */
function begleiterEingabe(el, r) {
  if (el.id === "kBetrag") kasseNeu.betrag = el.value; else if (el.id === "kText") kasseNeu.text = el.value; else return false;
  return true;
}
function begleiterWahl(el, r) {
  const d = el.dataset;
  if (d.stufe) {
    const wo = d.stufe[0], id = d.stufe.slice(2), q = wo === "s" ? standardRegeln() : r;
    q.regelStufen = { ...q.regelStufen, [id]: el.value };
    if (wo === "s") standardRegelnMerken(q); else sichern(r);
  } else if (el.id === "planBStation") gem.station = el.value;
  else if (el.id === "planBLage") gem.lage = +el.value;
  else if (el.id === "kTag") { kasseNeu.tag = el.value; return true; }
  else if (el.id === "kArt") { kasseNeu.art = el.value; return true; }
  else if (el.id === "kFremd") { kasseNeu.fremd = el.checked; return true; }
  else if (el.id === "kBetrag" || el.id === "kText") return true;
  else if (el.id === "kKurs") { r.kasseKurs = betragLesen(el.value); sichern(r); }
  else if (d.buch) { const x = buchListe(r).find(y => y.id === d.buch); r.buchungen[d.buch] = { ok: el.checked, nr: nummerVon(r, d.buch), stand: x ? x.stand : "" }; sichern(r); }
  else return false;
  setTimeout(zeigenWennFrei, 180);
  return true;
}

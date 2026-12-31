// Flüge, Bahn, Bus und Fähre: Vorschläge mit Kosten, Buchungstipps und das Kapitel im Heft.
"use strict";

/** Der übliche Ankunftsflughafen, wo es einen eindeutigen gibt. */
const ZIELFLUGHAFEN = Object.fromEntries(("CR SJO PA PTY CO BOG PE LIM EC UIO CU HAV DO PUJ JM MBJ BB BGI GD GND TT POS LC UVF VC SVD AG ANU GP PTP MQ FDF CW CUR AW AUA BQ BON BS NAS BZ BZE GT GUA NI MGA CL SCL AR EZE UY MVD PY ASU IS KEF IE DUB MT MLA CY LCA EE TLL LV RIX LT VNO HU BUD CZ PRG AT VIE FI HEL DK CPH NO OSL SE ARN BG SOF RO OTP RS BEG ME TIV AL TIA MK SKP BA SJJ SI LJU GE TBS AM EVN AZ GYD JO AMM OM MCT QA DOH AE DXB KW KWI BH BAH IL TLV MA RAK TN TUN CV SID KE NBO UG EBB RW KGL ET ADD NA WDH BW MUB ZW VFA MU MRU SC SEZ MG TNR RE RUN SN DSS GM BJL GH ACC LK CMB MV MLE NP KTM BT PBH TH BKK MY KUL SG SIN PH MNL TW TPE KR ICN HK HKG MN UBN UZ TAS KZ ALA FJ NAN NZ AKL PF PPT NC NOU LU LUX NL AMS BE BRU PL WAW SK BTS").split(" ").reduce((l, x, i, a) => (i % 2 ? l : [...l, [x, a[i + 1]]]), []));
const abCode = r => (r.abreiseort.match(/\(([A-Z]{3})\)/) || [])[1] || "";
const OEFFENTLICH = new Set(["flug", "faehre", "oeffentlich"]);
const VERKEHR = { flug: "Flug", faehre: "Fähre", bus: "Bus", bahn: "Bahn", shuttle: "Shuttle", taxi: "Taxi" };
const stoppText = n => (n === 0 ? "nonstop" : mehr(n, "Stopp", "Stopps"));
/** Umstiege heißen beim Flug Stopps. */
const umstiegText = r => (anreiseArt(r) === "bahn" ? { egal: "Umstiege egal", direkt: "nur direkt", einer: "höchstens ein Umstieg" } : WAHL.umstiege)[r.umstiege];

/** Alle Etappen, für die man etwas buchen muss. Der Flug ab der letzten Station ist der Rückflug. */
const buchEtappen = r => r.stationen.map((s, i) => ({ s, i, nach: r.stationen[i + 1] })).filter(e => {
  const art = e.s.weiter === "offen" && r.unterwegs === "oeffentlich" ? "oeffentlich" : e.s.weiter;
  return OEFFENTLICH.has(art) && !(art === "flug" && !e.nach && anreiseArt(r) === "flug");
}).map(e => ({ ...e, art: e.s.weiter === "offen" ? "oeffentlich" : e.s.weiter, tag: r.hatDatum ? tagPlus(anreise(r, e.i), e.s.naechte) : "" }));
const etappenName = (r, e) => `${ortsName(e.s)} – ${e.nach ? ortsName(e.nach) : anreiseArt(r) === "flug" ? "Flughafen" : "Abreiseort"}`;

// ---------- Vorschläge ----------
const verbindungsBasis = r => [r.hatDatum ? `${abfahrt(r)}|${heimkehr(r)}` : "", startText(r), r.laender.join(), r.anreiseMit].join("|");
const anreiseWahl = r => (r.verbindungen && r.verbindungen.gewaehlt !== null && r.verbindungen.art === anreiseArt(r) && r.verbindungen.anreise[r.verbindungen.gewaehlt]) || null;
const wegVorschlag = (r, id) => (r.verbindungen && (id !== "start" || (r.verbindungen.art === "flug" && anreiseArt(r) === "flug")) && r.verbindungen.wege.find(w => w.id === id)) || null;
const anreiseKurz = v => [v.titel, v.preis && `ca. ${geld(v.preis)} pro Person`].filter(Boolean).join(", ");
/** Kosten vor Ort je Person in Euro: Vorschlag, wo es einen gibt. Liefert null für Etappen ohne Preis. */
const wegKosten = (r, id) => { const w = wegVorschlag(r, id); return w && w.preis ? w.preis : null; };

function verbindungenSaeubern(v) {
  if (!v || typeof v !== "object" || !/^\d{4}-\d\d-\d\d$/.test(v.stand) || isNaN(new Date(v.stand))) return null;
  const t = (w, n) => (typeof w === "string" ? w.trim().slice(0, n) : ""), z = w => (Number.isFinite(+w) && +w > 0 && +w < 1e5 ? Math.round(+w) : null), code = w => (/^[A-Z]{3}$/.test(t(w, 9).toUpperCase()) ? t(w, 9).toUpperCase() : "");
  const liste = (l, n) => (Array.isArray(l) ? l : []).filter(x => x && typeof x === "object").slice(0, n);
  const anreise = liste(v.anreise, 4).map(x => ({ titel: t(x.titel, 90), von: code(x.von), nach: code(x.nach), zurueck: code(x.zurueck), stopps: (Array.isArray(x.stopps) ? x.stopps : []).map(s => t(s, 40)).filter(Boolean).slice(0, 4), dauer: t(x.dauer, 40), hin: t(x.hin, 120), rueck: t(x.rueck, 120), preis: z(x.preis), gefunden: x.gefunden === true, buchen: t(x.buchen, 80), warum: t(x.warum, 300) })).filter(x => x.titel);
  const wege = liste(v.wege, 31).map(x => ({ id: t(x.id, 60), art: Object.hasOwn(VERKEHR, x.art) ? x.art : "bus", anbieter: t(x.anbieter, 90), dauer: t(x.dauer, 40), preis: z(x.preis), buchen: t(x.buchen, 90), tipp: t(x.tipp, 300) })).filter(x => x.id && (x.anbieter || x.tipp || x.buchen));
  if (!anreise.length && !wege.length) return null;
  return { stand: v.stand, basis: t(v.basis, 300), art: v.art === "bahn" || v.art === "auto" ? v.art : "flug", anreise, gewaehlt: Number.isInteger(v.gewaehlt) && anreise[v.gewaehlt] ? v.gewaehlt : null, wege, hinweise: (Array.isArray(v.hinweise) ? v.hinweise : []).map(h => t(h, 300)).filter(Boolean).slice(0, 6) };
}
/** Liest Anreise und Etappen aus einer Antwort. Die Nummern gehören zu den Stationen von r, 0 ist der Weg zur ersten Station. */
function verbindungenLesen(r, j) {
  const s = (w, n) => satz(w, n), sauber = (x, k) => Object.fromEntries(Object.entries(x).map(([a, b]) => [a, typeof b === "string" ? s(b, k) : Array.isArray(b) ? b.map(c => s(c, 40)) : b]));
  const wege = (Array.isArray(j.etappen) ? j.etappen : []).filter(x => x && typeof x === "object").map(x => { const n = Math.round(+x.station); return { ...sauber(x, 300), id: n === 0 ? "start" : (r.stationen[n - 1] || {}).id }; }).filter((x, i, l) => x.id && l.findIndex(y => y.id === x.id) === i);
  return verbindungenSaeubern({ stand: heute(), basis: verbindungsBasis(r), art: anreiseArt(r), anreise: anreiseArt(r) === "auto" ? [] : (Array.isArray(j.anreise) ? j.anreise : []).filter(x => x && typeof x === "object").map(x => sauber(x, 300)), wege, hinweise: (Array.isArray(j.reisehinweise) ? j.reisehinweise : []).map(h => s(h, 300)), gewaehlt: null });
}
function verbindungenAusAntwort(r, j) {
  const v = verbindungenLesen(r, j);
  if (!v) throw new Error("In der Antwort stehen keine Verbindungen.");
  return v;
}

/** Der Teil der Frage an Claude, den Route und Verbindungen gemeinsam haben. */
function verbindungsAuftrag(r) {
  const art = anreiseArt(r), flex = r.hatDatum && r.flexTage ? ` Wir sind plus/minus ${mehr(r.flexTage, "Tag", "Tage")} flexibel, nenne deutlich günstigere Tage unter "reisehinweise".` : "";
  const termin = r.hatDatum ? `Unser Zeitraum steht: Hinreise am ${datum(abfahrt(r), true)}, Rückreise ab dem Reiseziel am ${datum(abreiseVorOrt(r), true)}, zu Hause am ${datum(heimkehr(r), true)}. Such mit der Websuche nach Verbindungen und Preisen für genau diese Tage.${flex}` : "Unser Termin ist noch offen: Nenne die Verbindungen, die es in dieser Reisezeit gibt, und den üblichen Preis.";
  const stopps = { direkt: "Nimm nur Nonstop-Flüge. Gibt es keine, sag das unter \"reisehinweise\" und nenne die beste Verbindung mit einem Stopp.", einer: "Nonstop geht vor. Gibt es das nicht, höchstens ein Stopp mit entspannter Umsteigezeit. Mehr Stopps nur, wenn es gar nicht anders geht, und dann mit Begründung.", egal: "Nonstop geht vor, dann möglichst wenige Stopps." }[r.umstiege];
  const anreise = art === "flug" ? `Unter "anreise" nennst du zwei bis drei Flugverbindungen ab ${r.abreiseort}, ${WAHL.flugklasse[r.flugklasse]}, die beste zuerst. ${stopps} Ist ein anderer Flughafen in der Nähe klar besser, nimm ihn als eine der Möglichkeiten dazu. Am liebsten alles auf einem Ticket. ${termin}`
    : art === "bahn" ? `Unter "anreise" nennst du zwei Bahnverbindungen${startText(r) ? ` ab ${startText(r)}` : ""}, ${umstiegText(r)}, ${WAHL.bahnKlasse[r.bahnKlasse]}. ${termin}` : `"anreise" bleibt leer, wir kommen mit dem eigenen Auto. ${termin}`;
  return `${anreise}
Unter "etappen" sagst du zu jeder Etappe mit Inlandsflug, Fähre, Bus oder Bahn, womit wir am besten fahren und wo wir am besten buchen: Anbieter, Dauer, Preis, Website oder Schalter, wie früh. Lässt sich etwas nur vor Ort kaufen, sag das. Etappen mit Mietwagen, eigenem Auto oder Fahrer lässt du weg. ${art === "flug" ? "\"station\":0 ist der Weg vom Ankunftsflughafen zur ersten Station, falls wir dort nicht selbst fahren." : ""}
Alle Preise sind in Euro pro Person, bei "anreise" für hin und zurück zusammen. Setz "gefunden" nur auf true, wenn du den Preis für unsere Tage wirklich gefunden hast, sonst auf false. Erfinde keine Flugnummern, Uhrzeiten oder Preise. Was du nicht belegen kannst, lässt du leer.`;
}
const VERBINDUNGS_FORM = r => `"anreise":[{"titel":"Airline und Weg, z. B. Air France über Paris","von":"${abCode(r) || "DUS"}","nach":"IATA-Code Ankunft","zurueck":"IATA-Code Abflug zurück","stopps":["Paris"],"dauer":"14 Std. 30","hin":"Tag und Uhrzeiten, falls gefunden","rueck":"Tag und Uhrzeiten, falls gefunden","preis":1200,"gefunden":false,"buchen":"Website der Airline","warum":"ein kurzer Satz"}],"etappen":[{"station":1,"art":"flug, faehre, bahn, bus, shuttle oder taxi","anbieter":"Name","dauer":"1 Std.","preis":60,"buchen":"Website oder Verkaufsstelle","tipp":"wann buchen, worauf achten"}],"reisehinweise":["wichtiger Hinweis zu Flügen und Tickets"]`;

// ---------- Selbst suchen ----------
/** Suchlink zu Google Flüge mit Tagen, Personen, Klasse und Stopps. Das Format ist nicht offiziell beschrieben. */
function flugSuche(r, von, nach, zurueck) {
  if (!von || !nach || !r.hatDatum) return "https://www.google.com/travel/flights?hl=de&curr=EUR";
  const zahlen = n => { const o = []; do { const b = n & 127; n >>>= 7; o.push(n ? b | 128 : b); } while (n); return o; };
  const feld = (f, w) => { if (typeof w === "number") return [...zahlen(f << 3), ...zahlen(w)]; const b = typeof w === "string" ? [...w].map(c => c.charCodeAt(0)) : w; return [...zahlen(f << 3 | 2), ...zahlen(b.length), ...b]; };
  const stopps = { direkt: 0, einer: 1 }[r.umstiege], strecke = (tag, a, b) => feld(3, [...feld(2, tag), ...(stopps === undefined ? [] : feld(5, stopps)), ...feld(13, feld(2, a)), ...feld(14, feld(2, b))]);
  const klasse = { economy: 1, beinfreiheit: 1, premium: 2, business: 3 }[r.flugklasse], n = Math.min(9, personen(r)), klein = Math.min(kinder(r), n - 1);
  const alles = [...strecke(abfahrt(r), von, nach), ...strecke(abreiseVorOrt(r), zurueck || nach, von), ...Array.from({ length: n }, (_, i) => feld(8, i < n - klein ? 1 : 2)).flat(), ...feld(9, klasse), ...feld(19, 1)];
  return `https://www.google.com/travel/flights?hl=de&curr=EUR&tfs=${btoa(String.fromCharCode(...alles)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}
function rome2rio(a, b) {
  const x = lage(a), y = b && lage(b), teil = (s, l) => (l ? `${l.breite.toFixed(4)},${l.laenge.toFixed(4)}` : encodeURIComponent(ortsName(s).replace(/\s+/g, "-")));
  return b ? `https://www.rome2rio.com/de/map/${teil(a, x)}/${teil(b, y)}` : "https://www.rome2rio.com/de/";
}
/** Allgemeiner Rat je Verkehrsmittel und Gegend: [Text, Portale]. */
function buchungsRat(r, e) {
  const k = (kontinentVon(landVon(r, e.s)) || {}).id;
  const P = { omio: ["Omio", "https://www.omio.de/"], go: ["12Go", "https://12go.asia/"], busbud: ["Busbud", "https://www.busbud.com/de"], faehre: ["Direct Ferries", "https://www.directferries.de/"], bahn: ["Deutsche Bahn", "https://www.bahn.de/"], google: ["Google Flüge", "https://www.google.com/travel/flights?hl=de&curr=EUR"] };
  if (e.art === "flug") return ["Bei Google Flüge siehst du, welche Airline die Strecke fliegt. Buch dann auf der Seite der Airline. Achte auf das Freigepäck: Auf Inlandsflügen ist oft weniger erlaubt als auf dem Langstreckenflug.", [P.google]];
  if (e.art === "faehre") return k === "europa" ? ["Vergleich die Reedereien und buch früh, vor allem mit Auto. Kleine Inselfähren gibt es oft nur am Hafen.", [P.faehre]] : k === "asien" ? ["Viele Fähren lassen sich online buchen. Plane bei Wind und Regenzeit einen Puffer ein.", [P.go]] : ["Frag in der Unterkunft nach der Reederei und den Zeiten. Viele Boote bucht man direkt beim Anbieter oder am Hafen.", []];
  if (k === "europa") return ["Vergleich Bahn und Bus und buch dann direkt bei der Bahngesellschaft. Sparpreise gibt es meist einige Wochen bis Monate vorher.", [P.bahn, P.omio]];
  if (k === "asien") return ["Züge, Busse und Boote lassen sich über regionale Portale buchen. Nachtzüge und Feiertage früh sichern.", [P.go]];
  if (["nordamerika", "mittelamerika", "suedamerika"].includes(k)) return ["Fernbusse kannst du oft online buchen. Auf touristischen Strecken sind Shuttles von Hotel zu Hotel bequemer, die Unterkunft vermittelt sie.", [P.busbud]];
  return ["Frag die Unterkunft nach dem üblichen Anbieter. Tickets gibt es oft direkt am Busbahnhof oder beim Fahrer.", []];
}
const FLUG_RAT = ["Vergleich die Preise in einer Suchmaschine und buch dann direkt bei der Airline. Bei Problemen hast du so nur einen Ansprechpartner.", "Buch die ganze Strecke auf einem Ticket. Verpasst du einen Anschluss, muss dich die Airline weiterbringen.", "Schau auf den Tarif: Der günstigste enthält oft kein Aufgabegepäck und keine Sitzplatzwahl."];

// ---------- Der Reiter ----------
const flugWeg = v => [v.von, ...v.stopps, v.nach].filter(Boolean).join(" – ");
function anreiseKarten(r, l, aktion, gewaehlt) {
  return `<div class="stapel">${l.map((v, k) => `<div class="fluege"><button class="kachel option" data-a="${aktion}" data-w="${k}" aria-pressed="${gewaehlt === k}"><span class="zeile"><b>${esc(v.titel)}</b>${v.preis ? `<b>ca. ${geld(v.preis)}</b>` : ""}</span><span class="klein">${[flugWeg(v) && esc(flugWeg(v)), anreiseArt(r) === "flug" ? stoppText(v.stopps.length) : v.stopps.length ? mehr(v.stopps.length, "Umstieg", "Umstiege") : "ohne Umstieg", v.dauer && esc(v.dauer)].filter(Boolean).join(", ")}</span>${v.hin ? `<span class="klein">Hin: ${esc(v.hin)}</span>` : ""}${v.rueck ? `<span class="klein">Zurück: ${esc(v.rueck)}</span>` : ""}${v.preis ? `<span class="klein">pro Person hin und zurück, ${v.gefunden ? "Preis gefunden" : "Preis geschätzt"}${personen(r) > 1 ? `, zusammen ca. ${geld(v.preis * personen(r))}` : ""}</span>` : `<span class="klein">Kein Preis gefunden</span>`}${v.warum ? `<span class="klein">${esc(v.warum)}</span>` : ""}</button>${v.buchen ? `<p class="klein">Buchen: ${esc(v.buchen)}. ${nachDraussen(`https://www.google.com/search?q=${encodeURIComponent(`${v.titel} ${v.buchen} buchen`)}`, "Im Netz suchen")}</p>` : ""}</div>`).join("")}</div>`;
}
const wegZeile = (r, w) => [VERKEHR[w.art], w.anbieter && esc(w.anbieter), w.dauer && esc(w.dauer), w.preis && `ca. ${geld(w.preis)} pro Person`].filter(Boolean).join(", ");
function wegBlock(r, w) { return `<p><b>${wegZeile(r, w)}</b></p>${w.buchen ? `<p class="klein">Buchen: ${esc(w.buchen)}</p>` : ""}${w.tipp ? `<p class="klein leise">${esc(w.tipp)}</p>` : ""}`; }

function verbindungenInhalt(r) {
  if (!r.laender.length) return `<section class="stapel"><h2>Wohin soll es gehen?</h2><p>Mit einem Reiseziel zeigt dir die App hier Flüge und Verbindungen.</p><div>${knopf("frage", "Reiseziel wählen", { w: ZIEL_FRAGE, klasse: "haupt" })}</div></section>`;
  const art = anreiseArt(r), v = r.verbindungen, passt = v && v.art === art, alt = v && v.basis !== verbindungsBasis(r), tage = v ? tageBis(v.stand, heute()) : 0, wahl = anreiseWahl(r), beste = wahl || (passt && v.anreise[0]) || {};
  const von = beste.von || abCode(r), nach = beste.nach || ZIELFLUGHAFEN[landVon(r, r.stationen[0] || {})] || "", etappen = buchEtappen(r), start = wegVorschlag(r, "start");
  const wann = r.hatDatum ? `${datum(abfahrt(r))} bis ${datum(heimkehr(r), true)}` : "Termin noch offen", selbst = r.stationen.filter(s => ["mietwagen", "eigenes", "fahrer"].includes(s.weiter)).length;
  const holen = aufgabeStart("verbindungen", v ? "Neu suchen lassen" : r.hatDatum ? "Vorschläge mit Preisen holen" : "Vorschläge holen", v && !alt ? "knopf" : "knopf haupt");
  const titel = { flug: "Flüge", bahn: "Anreise mit der Bahn", auto: "Anreise mit dem Auto" }[art];
  const stand = v ? `${alt ? `<p class="fehler">Diese Vorschläge galten für andere Angaben. Lass sie neu suchen.</p>` : ""}<p class="leise klein">Stand ${datum(v.stand, true)}${tage > 6 && !alt ? `, die Preise sind ${tage} Tage alt` : ""}. Preise ändern sich laufend, prüfe sie vor dem Buchen.</p>` : "";
  const oben = art === "auto" ? `<section class="stapel"><h2>${titel}</h2><p>${esc(anreiseText(r))}. Strecke und Karte stehen unter „Route“.</p><div>${knopf("reiter", "Zur Route", { w: "route" })}</div></section>`
    : `<section class="stapel"><h2>${titel}</h2><p>${[startText(r) && `Ab ${esc(startText(r))}`, wann, mehr(personen(r), "Person", "Personen"), umstiegText(r)].filter(Boolean).join(", ")}</p>${passt && v.anreise.length ? `<p>Tippe an, was du nehmen willst. Der Preis geht dann in deine Kosten ein.</p>${anreiseKarten(r, v.anreise, "anreiseWahl", v.gewaehlt)}` : `<p>${r.hatDatum ? "Euer Termin steht. Der Reiseexperte sucht passende Verbindungen mit Preisen." : "Der Reiseexperte nennt dir passende Verbindungen und übliche Preise. Mit festem Termin sucht er für genau eure Tage."}</p>`}${stand}<div class="reihe">${holen}${r.hatDatum ? "" : knopf("frage", "Termin eintragen", { w: ZEIT_FRAGE })}</div>${art === "flug" ? `<div class="band"><h3>Selbst suchen</h3><p>${nach && r.hatDatum ? `Die Suche öffnet sich mit euren Tagen. Fehlen Start und Ziel, trag <b>${esc(von || "deinen Flughafen")}</b> und <b>${esc(nach)}</b> ein.` : nach ? `Start ist <b>${esc(von || "dein Flughafen")}</b>, Ziel ist meist <b>${esc(nach)}</b>.` : "Such nach deinem Abflugort und dem nächsten Flughafen am Ziel."}</p><div><a class="knopf" href="${esc(flugSuche(r, von, nach, beste.zurueck))}" target="_blank" rel="noopener">Google Flüge öffnen ${ZEICHEN.raus}</a></div></div><details class="mehr"><summary>So bucht ihr am besten</summary><ul class="impf">${FLUG_RAT.map(t => `<li>${t}</li>`).join("")}</ul></details>` : `<p>${nachDraussen("https://www.bahn.de/", "Verbindungen bei der Deutschen Bahn suchen")}</p>`}</section>`;
  const teil = e => {
    const w = wegVorschlag(r, e.s.id), [rat, portale] = buchungsRat(r, e);
    return `<div class="weg"><h3>${esc(etappenName(r, e))}</h3><p class="leise klein">${[{ flug: "Flug", faehre: "Fähre, Boot", oeffentlich: "Bus oder Bahn" }[e.art], e.tag && datum(e.tag, true)].filter(Boolean).join(", ")}</p>${w ? wegBlock(r, w) : `<p>${rat}</p>`}<p class="reihe klein">${e.nach ? nachDraussen(esc(rome2rio(e.s, e.nach)), "Verbindungen bei Rome2Rio") : ""}${portale.map(([n, u]) => nachDraussen(u, n)).join("")}</p></div>`;
  };
  const unten = `<section class="stapel"><h2>Unterwegs vor Ort</h2>${start ? `<div class="weg"><h3>Vom Flughafen zur ersten Station</h3>${wegBlock(r, start)}</div>` : ""}${etappen.map(teil).join("")}${!etappen.length ? `<p>${!r.stationen.length ? "Sobald deine Route steht, siehst du hier jede Etappe mit Flug, Fähre, Bus oder Bahn." : "Auf deiner Route gibt es keine Etappe mit Flug, Fähre, Bus oder Bahn."}</p>` : ""}${selbst ? `<p class="leise klein">${mehr(selbst, "Etappe fährst", "Etappen fährst")} du mit Auto oder Fahrer, dafür brauchst du kein Ticket.</p>` : ""}${art === "auto" && etappen.length ? `${stand}<div>${holen}</div>` : ""}</section>`;
  return oben + unten + (v && v.hinweise.length ? `<section class="stapel"><h2>Hinweise</h2><ul class="impf">${v.hinweise.map(h => `<li>${esc(h)}</li>`).join("")}</ul></section>` : "");
}
/** Vorschau im Ergebnisblatt des Reiseexperten. */
function verbindungenVorschau(r, v, gewaehlt) {
  const namen = id => { const i = r.stationen.findIndex(s => s.id === id), n = r.stationen[i + 1]; return id === "start" ? "Vom Flughafen zur ersten Station" : i < 0 ? "" : etappenName(r, { s: r.stationen[i], nach: n }); };
  return `${v.anreise.length ? `<section class="routenort"><h3>${v.art === "bahn" ? "Anreise mit der Bahn" : "Flüge"}</h3>${anreiseKarten(r, v.anreise, "flugVorwahl", gewaehlt)}</section>` : ""}${v.wege.length ? `<section class="routenort"><h3>Unterwegs vor Ort</h3>${v.wege.map(w => `<div class="weg"><h4>${esc(namen(w.id))}</h4>${wegBlock(r, w)}</div>`).join("")}</section>` : ""}${v.hinweise.length ? `<ul class="impf">${v.hinweise.map(h => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}`;
}

// ---------- Kapitel im Heft ----------
const heftWegeDa = r => r.heftWege && r.laender.length > 0 && (anreiseArt(r) !== "auto" || buchEtappen(r).length > 0);
/** Liefert fertige Seiten: [[Html, Titel, Text]]. */
function heftWege(r) {
  const art = anreiseArt(r), v = r.verbindungen, gueltig = v && v.art === art && v.basis === verbindungsBasis(r), wahl = gueltig ? anreiseWahl(r) : null;
  const l = gueltig ? (wahl ? [wahl, ...v.anreise.filter(x => x !== wahl)] : v.anreise) : [], titel = art === "bahn" ? "Bahn und Verbindungen" : art === "auto" ? "Verbindungen vor Ort" : "Flüge und Verbindungen";
  const zeilen = t => Math.ceil(t.length / 92), teile = [], dazu = (h, html) => teile.push({ h, html });
  if (art !== "auto") {
    dazu(66, `<p style="margin:10px 0 18px">${[startText(r) && `Ab ${esc(startText(r))}`, r.hatDatum ? `${datum(abfahrt(r))} bis ${datum(heimkehr(r), true)}` : "Termin noch offen", mehr(personen(r), "Person", "Personen"), art === "flug" && WAHL.flugklasse[r.flugklasse]].filter(Boolean).join(", ")}</p>`);
    l.slice(0, 3).forEach((x, i) => {
      const haupt = x === wahl, a = [flugWeg(x), art === "flug" ? stoppText(x.stopps.length) : "", x.dauer].filter(Boolean).join(", "), b = [x.hin && `Hin: ${x.hin}`, x.rueck && `Zurück: ${x.rueck}`].filter(Boolean).join(". "), c = [x.warum, x.buchen && `Buchen: ${x.buchen}`].filter(Boolean).join(" ");
      dazu(86 + 21 * (zeilen(a) + (b ? zeilen(b) : 0) + (c ? zeilen(c) : 0)), `<div class="b-flug ${haupt ? "haupt" : ""}">${haupt ? `<span class="b-marke">Unsere Wahl</span>` : wahl && i === 1 ? `<span class="b-marke">Alternativen</span>` : ""}<div class="b-kopfzeile"><h3>${esc(x.titel)}</h3>${x.preis ? `<b>ca. ${geld(x.preis)}<small> pro Person</small></b>` : ""}</div><p>${esc(a)}</p>${b ? `<p>${esc(b)}</p>` : ""}${c ? `<p>${esc(c)}</p>` : ""}</div>`);
    });
    if (!l.length) dazu(80, `<div class="b-flug"><p>${art === "flug" ? `Gesucht: ${esc(umstiegText(r))}.` : `Gesucht: ${esc(umstiegText(r))}.`} Eine Verbindung ist noch nicht ausgesucht.</p></div>`);
    if (art === "flug") dazu(150, `<div class="b-rat"><h3>Tipps zum Buchen</h3>${FLUG_RAT.map(t => `<p>${t}</p>`).join("")}</div>`);
  }
  const etappen = buchEtappen(r), start = wegVorschlag(r, "start"), block = (name, unter, w, rat) => {
    const a = w ? wegZeile(r, w) : "", b = w ? [w.buchen && `Buchen: ${w.buchen}.`, w.tipp].filter(Boolean).join(" ") : rat;
    dazu(62 + 21 * ((a ? zeilen(a) : 0) + zeilen(b)), `<div class="b-weg"><div class="b-kopfzeile"><h3>${esc(name)}</h3><span>${unter}</span></div>${a ? `<p><b>${a}</b></p>` : ""}${b ? `<p>${esc(b)}</p>` : ""}</div>`);
  };
  if (etappen.length || start) dazu(64, `<h2 style="font-size:32px;margin:26px 0 6px">Unterwegs vor Ort</h2>`);
  if (start) block("Vom Flughafen zur ersten Station", "", start, "");
  for (const e of etappen) block(etappenName(r, e), [{ flug: "Flug", faehre: "Fähre, Boot", oeffentlich: "Bus oder Bahn" }[e.art], e.tag && datum(e.tag)].filter(Boolean).join(", "), wegVorschlag(r, e.s.id), buchungsRat(r, e)[0]);
  if (gueltig) for (const h of v.hinweise) dazu(14 + 21 * zeilen(h), `<p style="margin-top:12px">${esc(h)}</p>`);
  // Echte Höhen messen, damit die Seiten voll werden und nichts überläuft.
  const probe = Object.assign(document.createElement("div"), { className: "blatt", innerHTML: `<div class="b-innen">${teile.map(t => `<div style="display:flow-root">${t.html}</div>`).join("")}</div>` });
  probe.style.cssText = "position:absolute;left:-10000px;top:0;height:auto;overflow:visible"; document.body.append(probe);
  [...probe.firstElementChild.children].forEach((e, i) => { teile[i].h = Math.ceil(e.getBoundingClientRect().height) || teile[i].h; }); probe.remove();
  const seiten = [[]]; let hoehe = 0;
  teile.forEach((t, i) => { const mit = t.html.startsWith("<h2") && teile[i + 1] ? t.h + teile[i + 1].h : t.h; if (hoehe + mit > 920 && seiten[seiten.length - 1].length) { seiten.push([]); hoehe = 0; } seiten[seiten.length - 1].push(t.html); hoehe += t.h; });
  const fuss = `<div class="grau" style="position:absolute;left:58px;right:58px;bottom:62px;font-size:12px">${gueltig ? `Vorschläge vom Reiseexperten, Stand ${datum(v.stand, true)}. Preise ändern sich laufend, vor dem Buchen prüfen.` : "Preise und Zeiten vor dem Buchen prüfen."}</div>`;
  return seiten.map((s, i) => [`<div class="b-innen"><h2>${i ? "Verbindungen, weiter" : titel}</h2>${s.map(x => `<div style="display:flow-root">${x}</div>`).join("")}</div>${fuss}`, i ? "" : titel, "Womit wir reisen und wo wir buchen"]);
}

const verbindungsAktionen = {
  anreiseWahl(k) { const r = hier(), v = r.verbindungen; v.gewaehlt = v.gewaehlt === +k ? null : +k; fertigAendern(r); if (v.gewaehlt !== null && r.eigeneBetraege.flug !== undefined) melden("In den Kosten steht schon dein eigener Betrag. Der bleibt."); },
  flugVorwahl(k) { const oben = blatt.scrollTop; gem.flug = gem.flug === +k ? null : +k; setzen(blatt, expertenBlatt(hier())); blatt.scrollTop = oben; },
  verbindungenNehmen() { const r = hier(); r.verbindungen = { ...gem.ergebnis, gewaehlt: gem.flug ?? null }; blattZu(); sichern(r); gehe(`reise/${r.id}/verbindungen`); },
};

// Der FernSeiten-Reiseexperte ist Claude. Mit eigenem API-Schlüssel fragt die App direkt, ohne Schlüssel läuft es über die Zwischenablage.
"use strict";

const CLAUDE = "https://claude.ai/new";
const AUFGABEN = {
  route: { titel: "Route komplett", text: "Orte und Nächte, zwei Unterkünfte je Ort, dazu Flüge und Verbindungen mit Kosten.", liest: true, suchen: 20 },
  verbindungen: { titel: "Flüge und Verbindungen", text: "Flüge mit höchstens einem Stopp, dazu Bus, Bahn und Fähre: Anbieter, Preis und wo ihr am besten bucht.", liest: true, suchen: 15 },
  unterkunft: { titel: "Unterkünfte finden", text: "Zu jeder Station deiner Route zwei Häuser, die zu Stil und Budget passen.", liest: true, brauchtRoute: true },
  texte: { titel: "Magazintexte schreiben", text: "Ein Vorwort und zu jeder Station ein Artikel mit Tipps.", liest: true, brauchtRoute: true },
  packen: { titel: "Packliste ergänzen", text: "Der Experte schaut auf Klima und Jahreszeit und nennt, was auf deiner Liste noch fehlt.", liest: true },
  tacheles: { titel: "Tacheles", text: "Vier bis sechs ehrliche Punkte: Risiken, Saison und was an deiner Reise nicht passt.", liest: true },
  planb: { titel: "Plan B", text: "Regen, Ausfall oder Verspätung? Drei Alternativen für einen Ort deiner Route.", liest: true, brauchtRoute: true, fragt: true },
  tagebuch: { titel: "Tagebuch schreiben", text: "Ein schöner Text für jeden Reisetag, aus euren Fotos, Orten und Stichworten.", liest: true, fragt: true, suchen: 6 },
  frage: { titel: "Eigene Frage stellen", text: "Der Experte bekommt deine Reise mitgeliefert und kennt damit den Zusammenhang.", liest: false, fragt: true },
};

function reiseBeschreibung(r) {
  const liste = (g, k) => k.map(x => WAHL[g][x]).join(", ");
  const alter = r.reisende.map(p => p.alter).filter(a => a !== null);
  const z = [
    `Reiseziel: ${r.laender.map(landName).join(", ") || "noch offen"}${r.region ? ` (${r.region})` : ""}`,
    r.laender.some(c => vollWarnung(c) || teilWarnung(c)) && `Auswärtiges Amt, ${warnStand()}: ${r.laender.filter(c => vollWarnung(c) || teilWarnung(c)).map(c => `${vollWarnung(c) ? "Reisewarnung" : "Teilreisewarnung"} für ${landName(c)}`).join(", ")}`,
    `Dauer: ${naechteText(r.naechte)} vor Ort, mit An- und Abreise ${mehr(reisetage(r), "Reisetag", "Reisetage")}`,
    `Termin: ${r.hatDatum ? `erste Nacht vor Ort am ${datum(r.ankunft, true)}, letzter Tag vor Ort ${datum(abreiseVorOrt(r), true)}${r.flexTage ? `, plus/minus ${r.flexTage} Tage` : ""}` : `noch offen. ${offenerTermin(r)}. Plane mit dieser Zeit und sag es, wenn für unsere Orte eine andere besser passt`}`,
    `Reisende: ${mehr(personen(r), "Person", "Personen")}${alter.length ? `, Alter ${alter.join(", ")}` : ""}`,
    budgetGesamt(r) && `Budget: ${geld(budgetGesamt(r), r.waehrung)} für alle zusammen, Anreise ${r.budgetMitFlug ? "enthalten" : "kommt extra"}`,
    `Übernachten: ${r.unterkuenfte.length ? liste("unterkunft", r.unterkuenfte) + ", " : ""}Standard ${WAHL.standard[r.standard]}, Verpflegung ${WAHL.verpflegung[r.verpflegung]}${r.maxProNacht ? `, höchstens ${geld(r.maxProNacht, r.waehrung)} pro Zimmer und Nacht` : ""}`,
    `Unterwegs: ${WAHL.unterwegs[r.unterwegs]}${willFahren(r) ? `, höchstens ${r.maxFahrstunden} Stunden Fahrt am Tag, Linksverkehr ${WAHL.andereSeite[r.andereSeite]}${r.automatik ? ", nur Automatik" : ""}` : ""}`,
    `Anreise: ${anreiseText(r)}`,
    `Tempo: ${WAHL.tempo[r.tempo]}`,
    r.interessen.length && `Interessen: ${liste("interessen", r.interessen)}`,
    regelnMit(r, "ko").length && `K.-o.-Regeln, dürfen nie gebrochen werden: ${regelnMit(r, "ko").join("; ")}`,
    regelnMit(r, "std").length && `Feste Regeln, Ausnahme nur mit gutem Grund und klarer Ansage: ${regelnMit(r, "std").join("; ")}`,
    regelnMit(r, "wunsch").length && `Wünsche, schön, aber kein Muss: ${regelnMit(r, "wunsch").join("; ")}`,
  ];
  if (r.stationen.length) z.push("Bisherige Route:", ...r.stationen.map((s, i) => `${i + 1}. ${ortText(s)}${landVon(r, s) ? `, ${landName(landVon(r, s))}` : ""}: ${naechteText(s.naechte)}${s.unterkunft ? `, Unterkunft ${s.unterkunft}` : ""}`));
  return z.filter(Boolean).join("\n");
}

const NUR_JSON = "Antworte ausschließlich mit einem einzigen JSON-Block in genau diesem Aufbau, ohne Text davor oder danach, direkt im Chat und nicht als Datei oder eigenes Dokument. Verwende gerade Anführungszeichen für den JSON-Aufbau und keine Quellenverweise im Text.";

function expertenFrage(r, aufgabe, eigene) {
  const kopf = `Du bist der FernSeiten-Reiseexperte. Du planst seit vielen Jahren individuelle Reisen, keine Pauschalreisen, und denkst mit wie ein guter Freund mit Ortskenntnis. So arbeitest du:
- Unsere Angaben und festen Regeln gehen vor. Lässt sich etwas nicht einhalten, sag es, statt es zu übergehen.
- Lieber weniger Orte mit Zeit zum Genießen als viele Haken auf einer Liste.
- Rechne realistisch: Straßenzustand, Tageslicht, Fähr- und Flugzeiten, Klima im Reisemonat.
- Erfinde nichts. Was du nicht sicher weißt, prüfst du mit der Websuche oder lässt es weg.
- Plane keine Orte in Regionen ein, für die das Auswärtige Amt eine Reisewarnung oder Teilreisewarnung ausgesprochen hat. Prüfe den aktuellen Stand mit der Websuche.
- Sag Unbequemes direkt, zum Beispiel wenn Budget, Zeitraum oder Tempo nicht passen.

Das ist unsere Reise:\n\n${reiseBeschreibung(r)}\n\n`;
  if (aufgabe === "route") return kopf + `Aufgabe: Stelle eine Route zusammen, die genau ${naechteText(r.naechte)} füllt. Halte die festen Regeln und die Höchstfahrzeit ein, vermeide Zickzack und plane die letzte Nacht so, dass die Heimreise gut klappt.${anreiseArt(r) === "auto" ? " Wir kommen mit dem eigenen Auto. Nenne unter \"hinweise\" einen schönen Zwischenstopp auf dem Weg und was bei Maut, Vignetten, Umweltzonen und Fähren zu beachten ist." : anreiseArt(r) === "bahn" ? " Wir kommen mit der Bahn. Nenne unter \"hinweise\" eine sinnvolle Verbindung und wo ein Zwischenstopp lohnt." : ""} Nimm nur Orte, die es wirklich gibt. Passt etwas an unseren Angaben nicht zusammen, schreib es unter "hinweise". Schlage außerdem zu jeder Station genau zwei verschiedene Unterkünfte vor, die zu Standard, Budget und Regeln passen. Prüfe mit der Websuche, dass es sie gibt und dass sie geöffnet sind. Bist du dir bei einem Haus nicht sicher, lass es weg. Preise nur als grobe Angabe pro Zimmer und Nacht in Euro.

Plane auch die Verbindungen. ${verbindungsAuftrag(r)}

${NUR_JSON}
{"stationen":[{"ort":"Name des Orts","land":"Ländercode mit zwei Buchstaben, z. B. ${r.laender[0] || "NA"}","naechte":2,"breite":-22.56,"laenge":17.08,"weiter":"${anreiseArt(r) === "auto" ? "eigenes" : "mietwagen"}","fahrstunden":4.5,"warum":"ein kurzer Satz","unterkuenfte":[{"name":"Name des Hauses","warum":"ein kurzer Satz","preis":120},{"name":"Zweites Haus","warum":"ein kurzer Satz","preis":150}]}],"hinweise":["wichtiger Hinweis, z. B. Regenzeit oder früh buchen"],${VERBINDUNGS_FORM(r)}}

"weiter" sagt, wie es zur nächsten Station geht: ${anreiseArt(r) === "auto" ? "eigenes (unser Auto), " : ""}mietwagen, fahrer, flug, faehre oder oeffentlich. "fahrstunden" ist die reine Fahrzeit bis dorthin. In "etappen" ist "station" die Nummer in deiner Liste, von der aus es weitergeht.`;
  if (aufgabe === "verbindungen") return kopf + `Aufgabe: Finde die besten Flüge und Verbindungen für unsere Reise. ${verbindungsAuftrag(r)}

${buchEtappen(r).length ? `Diese Etappen brauchen ein Ticket: ${buchEtappen(r).map(e => `Station ${e.i + 1}, ${etappenName(r, e)}, ${{ flug: "Flug", faehre: "Fähre", oeffentlich: "Bus oder Bahn" }[e.art]}${e.tag ? ` am ${datum(e.tag, true)}` : ""}`).join("; ")}.` : r.stationen.length ? "Zwischen unseren Stationen brauchen wir keine Tickets." : ""}

${NUR_JSON}
{${VERBINDUNGS_FORM(r)}}

"station" ist die Nummer der Station oben, von der aus es weitergeht.`;
  if (aufgabe === "unterkunft") return kopf + `Aufgabe: Schlage zu jeder Station zwei Unterkünfte vor, die zu Standard, Budget und Regeln passen. Prüfe mit der Websuche, dass es sie gibt und dass sie geöffnet sind. Bist du dir bei einem Haus nicht sicher, lass es weg. Preise nur als grobe Angabe pro Zimmer und Nacht in Euro.

${NUR_JSON}
{"unterkuenfte":[{"station":1,"name":"Name des Hauses","warum":"ein kurzer Satz","preis":120}]}

"station" ist die Nummer aus der Route oben.`;
  if (aufgabe === "texte") return kopf + `Aufgabe: Schreibe Texte für unser persönliches Reisemagazin. Ein Vorwort (400 bis 600 Zeichen) und zu jeder Station einen Artikel (900 bis 1300 Zeichen, zwei bis drei Absätze, getrennt durch \\n\\n) und drei kurze, konkrete Tipps. Stil: lebendig und anschaulich, ohne Werbesprache und ohne Übertreibung. Schreib nur, was stimmt: keine erfundenen Lokale, Preise oder Öffnungszeiten. Sprich uns mit „ihr“ an.

${NUR_JSON}
{"vorwort":"...","texte":[{"station":1,"text":"...","tipps":["...","...","..."]}]}

"station" ist die Nummer aus der Route oben.`;
  if (aufgabe === "packen") return kopf + `Das steht schon auf unserer Packliste:\n${packliste(r).flatMap(g => g.teile.map(t => t.text)).join("; ")}\n\nAufgabe: Beschreibe in zwei bis drei Sätzen das Wetter an unseren Orten zur Reisezeit (Temperatur tags und nachts, Regen). Nenne dann höchstens zwölf Dinge, die auf der Liste fehlen und für genau diese Reise sinnvoll sind. Nichts wiederholen. Keine Medikamente mit Dosierung nennen, das klärt unsere Arztpraxis.

${NUR_JSON}
{"klima":"...","dazu":["...","..."]}`;
  if (aufgabe === "tacheles") return kopf + `Die App schätzt die Kosten auf ca. ${geld(kosten(r).gesamt, r.waehrung)} für alle zusammen.

Aufgabe: Sag uns ohne Beschönigung, wo diese Reise hakt. Nenne vier bis sechs Punkte, den wichtigsten zuerst: Risiken, Saison und Wetter, Tempo und Fahrzeiten, Budget, Schließungen oder Baustellen, Widersprüche in unseren Angaben. Sag bei jedem Punkt, was wir konkret ändern können. Prüfe Aktuelles mit der Websuche. Passt etwas richtig gut, darf das der letzte Punkt sein. Erfinde keine Probleme.

${NUR_JSON}
{"punkte":[{"titel":"kurze Überschrift","text":"ein bis drei Sätze"}]}`;
  if (aufgabe === "planb") return kopf + `Wir brauchen einen Plan B.\n${eigene}\n\nAufgabe: Nenne genau drei machbare Alternativen, die ruhigste zuerst, mit Zeitbedarf. Halte unsere Regeln ein und prüfe mit der Websuche, dass es die Orte gibt und dass sie geöffnet haben. Hängt an der Änderung etwas, zum Beispiel eine Buchung oder die nächste Etappe, sag es dazu. Geht es jemandem nicht gut, nenne zuerst ärztliche Hilfe vor Ort und den örtlichen Notruf und empfiehl keine Medikamente.

${NUR_JSON}
{"optionen":[{"titel":"kurzer Titel","text":"zwei bis drei Sätze mit Zeitbedarf"}]}`;
  return kopf + `Unsere Frage: ${eigene.trim() || "..."}\n\nAntworte auf Deutsch, kurz und konkret. Sag dazu, was wir vor dem Buchen noch prüfen sollten.`;
}

/** Holt den JSON-Teil aus einer Antwort, auch mit Text drumherum. */
function antwortLesen(text) {
  const von = text.indexOf("{"), bis = text.lastIndexOf("}");
  if (von < 0 || bis <= von) throw new Error("Darin steckt keine Antwort, die die App lesen kann. Kopiere die ganze Antwort, am besten mit dem Kopieren-Knopf darunter.");
  const kern = text.slice(von, bis + 1).replace(/\u00a0/g, " ");
  const versuche = [
    k => k,
    k => k.replace(/,\s*([}\]])/g, "$1"),
    k => k.replace(/,\s*([}\]])/g, "$1").replace(/([{\[,:]\s*)[„“”]|[“”](\s*[}\],:])/g, (_, a, b) => (a ? a + '"' : '"' + b)),
  ];
  for (const f of versuche) { try { return JSON.parse(f(kern)); } catch {} }
  throw new Error("Die Antwort ist unvollständig oder hat einen Tippfehler. Schreib dort: „Gib mir den JSON-Block noch mal vollständig“, und füge ihn dann neu ein.");
}

const satz = (w, max) => (typeof w === "string" ? w.replace(/\[(?:cite|\d)[^\]]*\]/g, "").trim().slice(0, max) : "");

/** Findet den Katalogort zu einem Namen, damit Fahrzeiten und Fotos passen. */
function katalogOrt(name, land) {
  const n = flach(name).replace(/[^a-z0-9]+/g, " ").trim();
  if (n.length < 3) return null;
  const teile = t => t.split(",").map(x => flach(x).replace(/[^a-z0-9]+/g, " ").trim());
  return ORTE.find(o => (!land || o.land === land) && [...teile(o.name), ...teile(o.suche)].some(t => t === n || n.split(" ").slice(0, t.split(" ").length).join(" ") === t)) || null;
}

/** Häuser aus einer Antwort, höchstens zwei je Station. */
const haeuserLesen = l => (Array.isArray(l) ? l : []).filter(x => x && typeof x === "object").map(x => ({ name: satz(x.name, 100), warum: satz(x.warum, 240), preis: +x.preis > 0 ? Math.round(+x.preis) : null })).filter((x, i, a) => x.name && a.findIndex(y => y.name === x.name) === i).slice(0, 2);

function routeAusAntwort(r, j) {
  if (!Array.isArray(j.stationen) || !j.stationen.length) throw new Error("In der Antwort fehlt die Liste der Stationen.");
  const neu = klon(r);
  neu.stationen = [];
  const warum = [];
  for (const x of j.stationen.slice(0, 30)) {
    const name = satz(x.ort, 80);
    if (!name) continue;
    const code = typeof x.land === "string" ? x.land.toUpperCase() : "";
    const land = neu.laender.includes(code) ? code : neu.laender[0] || (code in RICHTWERTE ? code : "");
    if (!neu.laender.length && land) neu.laender.push(land);
    const s = { ...klon(LEERE_STATION), id: neueId(), ort: name, land, naechte: Math.min(60, Math.max(1, Math.round(+x.naechte) || 1)) };
    const o = katalogOrt(name, land);
    if (o) Object.assign(s, { ortId: o.id, ort: o.name });
    else if (Number.isFinite(+x.breite) && Number.isFinite(+x.laenge) && Math.abs(x.breite) <= 90 && Math.abs(x.laenge) <= 180) Object.assign(s, { breite: +x.breite, laenge: +x.laenge });
    if (x.weiter in WAHL.weiter) s.weiter = x.weiter === "eigenes" && anreiseArt(neu) !== "auto" ? "offen" : x.weiter;
    const std = +x.fahrstunden;
    if (std > 0 && std <= 30) { s.halbeStunden = Math.max(1, Math.round(std * 2)); s.geschaetzt = true; }
    s.haeuser = haeuserLesen(x.unterkuenfte);
    neu.stationen.push(s);
    warum.push(satz(x.warum, 240));
  }
  if (!neu.stationen.length) throw new Error("In der Antwort steht kein Ort.");
  // Bekannte Strecken schätzt die App selbst, sonst gilt die Angabe aus der Antwort.
  const vorher = neu.stationen.map(s => s.halbeStunden);
  etappenSchaetzen(neu);
  neu.stationen.forEach((s, i) => { if (!s.halbeStunden && vorher[i] && i < neu.stationen.length - 1) { s.halbeStunden = vorher[i]; s.geschaetzt = true; } });
  neu.verbindungen = verbindungenLesen(neu, j);
  return { reise: neu, warum, hinweise: (Array.isArray(j.hinweise) ? j.hinweise : []).map(h => satz(h, 300)).filter(Boolean).slice(0, 8) };
}

function unterkuenfteAusAntwort(r, j) {
  const alle = Array.isArray(j.unterkuenfte) ? j.unterkuenfte : [];
  const je = r.stationen.map((_, i) => haeuserLesen(alle.filter(x => x && Math.round(+x.station) - 1 === i)));
  if (!je.some(l => l.length)) throw new Error("In der Antwort steht keine Unterkunft zu deinen Stationen.");
  return je;
}

function packenAusAntwort(r, j) {
  const da = new Set(packliste(r).flatMap(g => g.teile.map(t => flach(t.text))));
  const dazu = [...new Set((Array.isArray(j.dazu) ? j.dazu : []).map(t => satz(t, 160)).filter(Boolean))].filter(t => !da.has(flach(t))).slice(0, 20);
  if (!dazu.length) throw new Error("In der Antwort steht nichts Neues für die Packliste.");
  return { klima: satz(j.klima, 800), dazu };
}

const paareAus = (l, max) => (Array.isArray(l) ? l : []).filter(x => x && typeof x === "object").map(x => ({ titel: satz(x.titel, 120), text: satz(x.text, 600) })).filter(x => x.titel).slice(0, max);
function tachelesAusAntwort(r, j) { const l = paareAus(j.punkte, 8); if (!l.length) throw new Error("In der Antwort stehen keine Punkte."); return l; }
function planBAusAntwort(r, j) { const l = paareAus(j.optionen, 4); if (!l.length) throw new Error("In der Antwort steht keine Alternative."); return l; }

function texteAusAntwort(r, j) {
  const texte = (Array.isArray(j.texte) ? j.texte : []).map(x => ({ i: Math.round(+x.station) - 1, text: satz(x.text, 6000), tipps: (Array.isArray(x.tipps) ? x.tipps : []).map(t => satz(t, 200)).filter(Boolean).slice(0, 5) })).filter(x => x.text && r.stationen[x.i]);
  if (!texte.length) throw new Error("In der Antwort steht kein Text zu deinen Stationen.");
  return { vorwort: satz(j.vorwort, 1500), texte };
}

// ---------- Direkt fragen mit eigenem API-Schlüssel ----------
const MODELL = "claude-sonnet-5-6", PREIS = { ein: 2, aus: 10, suche: 0.01 }; // US-Dollar je Million Tokens und je Suche, Stand Dezember 2026
const SCHLUESSEL_LAGER = "fernseiten.schluessel", AUSGABEN_LAGER = "fernseiten.ausgaben";
const schluessel = () => { try { return localStorage.getItem(SCHLUESSEL_LAGER) || ""; } catch { return ""; } };
const schluesselGueltig = t => /^sk-ant-[\w-]{20,}$/.test(t);
const ausgaben = () => { try { return +localStorage.getItem(AUSGABEN_LAGER) || 0; } catch { return 0; } };
const dollar = x => `${x.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} US-Dollar`;

const kostenVon = u => ((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 1.25 + (u.cache_read_input_tokens || 0) * 0.1) / 1e6 * PREIS.ein + (u.output_tokens || 0) / 1e6 * PREIS.aus + ((u.server_tool_use || {}).web_search_requests || 0) * PREIS.suche;

function apiFehler(status, meldung = "") {
  if (/credit balance/i.test(meldung)) return "Dein Guthaben bei Anthropic ist aufgebraucht. Lade es in der Claude Console auf.";
  if (/usage limit|spend limit/i.test(meldung)) return "Dein Ausgabenlimit bei Anthropic ist erreicht.";
  if (status === 401 || status === 403) return "Anthropic nimmt den Schlüssel nicht an. Prüfe ihn oder lege einen neuen an.";
  if (status === 429) return "Gerade gingen zu viele Anfragen raus. Warte eine Minute und versuch es noch mal.";
  if (status === 529 || status >= 500 || /overloaded/i.test(meldung)) return "Claude ist gerade überlastet. Versuch es in ein paar Minuten noch mal.";
  return `Claude hat die Anfrage abgelehnt${meldung ? `: ${meldung}` : "."}`;
}

/** Eine Runde mit Claude. Baut die Antwort aus dem Datenstrom wieder zusammen, damit eine Pause unverändert fortgesetzt werden kann. */
async function claudeRunde(nachrichten, signal, beiSchritt, suchen = 12) {
  let antwort;
  try {
    antwort = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal,
      headers: { "content-type": "application/json", "x-api-key": schluessel(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: MODELL, max_tokens: 32000, stream: true, messages: nachrichten, tools: [{ type: "web_search_20250305", name: "web_search", max_uses: suchen, user_location: { type: "approximate", country: "DE", timezone: "Europe/Berlin" } }] }),
    });
  } catch (f) { if (f.name === "AbortError") throw f; throw new Error("Keine Verbindung zu Claude. Prüfe dein Internet."); }
  if (!antwort.ok) { let m = ""; try { m = (await antwort.json()).error.message; } catch {} throw new Error(apiFehler(antwort.status, m)); }
  const teile = [], roh = [], verbrauch = {};
  let grund = "", rest = "", fertig = false;
  const lesen = d => {
    if (d.type === "message_start") Object.assign(verbrauch, d.message.usage);
    else if (d.type === "content_block_start") { teile[d.index] = d.content_block; roh[d.index] = ""; if (d.content_block.type === "text") beiSchritt("Claude schreibt die Antwort"); }
    else if (d.type === "content_block_delta") {
      const b = teile[d.index], x = d.delta;
      if (x.type === "text_delta") b.text += x.text;
      else if (x.type === "input_json_delta") roh[d.index] += x.partial_json;
      else if (x.type === "thinking_delta") b.thinking = (b.thinking || "") + x.thinking;
      else if (x.type === "signature_delta") b.signature = (b.signature || "") + x.signature;
      else if (x.type === "citations_delta") b.citations = [...(b.citations || []), x.citation];
    } else if (d.type === "content_block_stop") {
      const b = teile[d.index];
      if (b && b.type === "server_tool_use" && roh[d.index]) { b.input = JSON.parse(roh[d.index]); if (b.input.query) beiSchritt(`Claude sucht: ${b.input.query}`); }
    } else if (d.type === "message_delta") { grund = d.delta.stop_reason || grund; Object.assign(verbrauch, d.usage); }
    else if (d.type === "message_stop") fertig = true;
    else if (d.type === "error") throw new Error(apiFehler(0, d.error.message || d.error.type));
  };
  const strom = antwort.body.getReader(), text = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await strom.read();
      rest += done ? text.decode() : text.decode(value, { stream: true });
      const zeilen = rest.split(/\r?\n/); rest = done ? "" : zeilen.pop();
      for (const z of zeilen) if (z.startsWith("data:")) lesen(JSON.parse(z.slice(5)));
      if (done) break;
    }
  } catch (f) { if (f instanceof TypeError) throw new Error("Die Verbindung ist abgerissen. Lass die App offen, bis die Antwort da ist, und versuch es noch mal."); throw f; }
  if (!fertig) throw new Error("Die Verbindung ist abgerissen. Lass die App offen, bis die Antwort da ist, und versuch es noch mal.");
  return { teile: teile.filter(Boolean), grund, verbrauch };
}
/** Stellt eine Frage und liefert den Text der fertigen Antwort. beiKosten bekommt den Betrag jeder Runde, auch wenn danach etwas schiefgeht. */
async function claudeFragen(frage, { signal, beiSchritt, beiKosten, suchen }) {
  const nachrichten = [{ role: "user", content: frage }];
  let alle = [];
  for (let runde = 0; runde < 5; runde++) {
    const a = await claudeRunde(nachrichten, signal, beiSchritt, suchen);
    beiKosten(kostenVon(a.verbrauch));
    alle = alle.concat(a.teile);
    if (a.grund === "pause_turn") { nachrichten.length = 1; nachrichten.push({ role: "assistant", content: alle }); continue; }
    if (a.grund === "max_tokens") throw new Error("Die Antwort war zu lang und brach ab. Versuch es noch mal oder plane weniger Stationen.");
    if (a.grund === "refusal") throw new Error("Claude wollte diese Frage nicht beantworten. Prüfe deine Angaben oder Regeln.");
    // Nur der Text nach der letzten Suche ist die Antwort, davor stehen Zwischenbemerkungen.
    const letzte = alle.reduce((n, b, i) => (b.type === "text" ? n : i), -1);
    return alle.slice(letzte + 1).map(b => b.text).join("");
  }
  throw new Error("Claude ist nicht fertig geworden. Versuch es noch mal.");
}

// Der FernSeiten-Reiseexperte: Die App schreibt die Frage, Claude oder Gemini antwortet, die App liest die Antwort ein.
// Läuft über die normalen Apps der beiden, ohne Schlüssel.
"use strict";

const HELFER = {
  claude: { name: "Claude", text: "mit deinem Claude-Konto", adresse: "https://claude.ai/new" },
  gemini: { name: "Gemini", text: "mit deinem Google-Konto", adresse: "https://gemini.google.com/app" },
};
const AUFGABEN = {
  route: { titel: "Route vorschlagen", text: "Orte, Nächte und Etappen, passend zu deinen Angaben.", liest: true },
  unterkunft: { titel: "Unterkünfte finden", text: "Zu jeder Station zwei Häuser, die zu Stil und Budget passen.", liest: true, brauchtRoute: true },
  texte: { titel: "Magazintexte schreiben", text: "Ein Vorwort und zu jeder Station ein Artikel mit Tipps.", liest: true, brauchtRoute: true },
  packen: { titel: "Packliste ergänzen", text: "Der Experte schaut auf Klima und Jahreszeit und nennt, was auf deiner Liste noch fehlt.", liest: true },
  frage: { titel: "Eigene Frage stellen", text: "Der Experte bekommt deine Reise mitgeliefert und kennt damit den Zusammenhang.", liest: false },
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
    r.regeln.length + r.eigeneRegeln.length && `Feste Regeln: ${[...r.regeln.map(k => WAHL.regeln[k]), ...r.eigeneRegeln].join("; ")}`,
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
  if (aufgabe === "route") return kopf + `Aufgabe: Stelle eine Route zusammen, die genau ${naechteText(r.naechte)} füllt. Halte die festen Regeln und die Höchstfahrzeit ein, vermeide Zickzack und plane die letzte Nacht so, dass die Heimreise gut klappt.${anreiseArt(r) === "auto" ? " Wir kommen mit dem eigenen Auto. Nenne unter \"hinweise\" einen schönen Zwischenstopp auf dem Weg und was bei Maut, Vignetten, Umweltzonen und Fähren zu beachten ist." : anreiseArt(r) === "bahn" ? " Wir kommen mit der Bahn. Nenne unter \"hinweise\" eine sinnvolle Verbindung und wo ein Zwischenstopp lohnt." : ""} Nimm nur Orte, die es wirklich gibt. Passt etwas an unseren Angaben nicht zusammen, schreib es unter "hinweise".

${NUR_JSON}
{"stationen":[{"ort":"Name des Orts","land":"Ländercode mit zwei Buchstaben, z. B. ${r.laender[0] || "NA"}","naechte":2,"breite":-22.56,"laenge":17.08,"weiter":"${anreiseArt(r) === "auto" ? "eigenes" : "mietwagen"}","fahrstunden":4.5,"warum":"ein kurzer Satz"}],"hinweise":["wichtiger Hinweis, z. B. Regenzeit oder früh buchen"]}

"weiter" sagt, wie es zur nächsten Station geht: ${anreiseArt(r) === "auto" ? "eigenes (unser Auto), " : ""}mietwagen, fahrer, flug, faehre oder oeffentlich. "fahrstunden" ist die reine Fahrzeit bis dorthin.`;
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
    neu.stationen.push(s);
    warum.push(satz(x.warum, 240));
  }
  if (!neu.stationen.length) throw new Error("In der Antwort steht kein Ort.");
  // Bekannte Strecken schätzt die App selbst, sonst gilt die Angabe aus der Antwort.
  const vorher = neu.stationen.map(s => s.halbeStunden);
  etappenSchaetzen(neu);
  neu.stationen.forEach((s, i) => { if (!s.halbeStunden && vorher[i] && i < neu.stationen.length - 1) { s.halbeStunden = vorher[i]; s.geschaetzt = true; } });
  return { reise: neu, warum, hinweise: (Array.isArray(j.hinweise) ? j.hinweise : []).map(h => satz(h, 300)).filter(Boolean).slice(0, 8) };
}

function unterkuenfteAusAntwort(r, j) {
  const l = (Array.isArray(j.unterkuenfte) ? j.unterkuenfte : []).map(x => ({ i: Math.round(+x.station) - 1, name: satz(x.name, 100), warum: satz(x.warum, 240), preis: +x.preis > 0 ? Math.round(+x.preis) : null })).filter(x => x.name && r.stationen[x.i]);
  if (!l.length) throw new Error("In der Antwort steht keine Unterkunft zu deinen Stationen.");
  return l;
}

function packenAusAntwort(r, j) {
  const da = new Set(packliste(r).flatMap(g => g.teile.map(t => flach(t.text))));
  const dazu = [...new Set((Array.isArray(j.dazu) ? j.dazu : []).map(t => satz(t, 160)).filter(Boolean))].filter(t => !da.has(flach(t))).slice(0, 20);
  if (!dazu.length) throw new Error("In der Antwort steht nichts Neues für die Packliste.");
  return { klima: satz(j.klima, 800), dazu };
}

function texteAusAntwort(r, j) {
  const texte = (Array.isArray(j.texte) ? j.texte : []).map(x => ({ i: Math.round(+x.station) - 1, text: satz(x.text, 6000), tipps: (Array.isArray(x.tipps) ? x.tipps : []).map(t => satz(t, 200)).filter(Boolean).slice(0, 5) })).filter(x => x.text && r.stationen[x.i]);
  if (!texte.length) throw new Error("In der Antwort steht kein Text zu deinen Stationen.");
  return { vorwort: satz(j.vorwort, 1500), texte };
}

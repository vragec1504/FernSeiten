// Vorbereitung: Impfungen nach STIKO und DTG, Malaria-Hinweise und Packliste.
// Impfungen: Ländertabellen zum Epidemiologischen Bulletin 27/2026 (STIKO, DTG), Stand 18.11.2026.
// Wann eine Impfung sinnvoll ist: STIKO-Empfehlungen, Epidemiologisches Bulletin 4/2026.
// Malaria-Gebiete: Reise- und Sicherheitshinweise des Auswärtigen Amts, abgerufen Ende Dezember 2026.
"use strict";

const QUELLEN = {
  laender: "https://www.rki.de/DE/Aktuelles/Publikationen/Epidemiologisches-Bulletin/2026/27_26_Anhang_interaktiv.html?__blob=publicationFile&v=3",
  stiko: "https://www.rki.de/DE/Themen/Infektionskrankheiten/Impfen/Staendige-Impfkommission/Empfehlungen-der-STIKO/Empfehlungen/empfehlungen-node.html",
  malaria: "https://www.dtg.org/images/Startseite-Download-Box/Laendertabelle%202026.pdf",
  amt: "https://www.auswaertiges-amt.de/de/ReiseUndSicherheit/reise-gesundheit",
};
const IMPF_STAND = "18.11.2026";

// Kürzel: HA Hepatitis A, HB Hepatitis B, PO Polio, GF Gelbfieber, TW Tollwut, TY Typhus, DE Dengue, CH Chikungunya, JE Japanische Enzephalitis, FS FSME, ME Meningokokken
const IMPFUNGEN = {
  GF: ["Gelbfieber", "nur für bestimmte Gebiete, Einzelheiten beim Land"],
  HA: ["Hepatitis A", ""],
  PO: ["Polio", "fehlende Impfungen nachholen oder auffrischen"],
  HB: ["Hepatitis B", "je nach persönlichem Risiko, das klärt die Beratung"],
  TW: ["Tollwut", "wenn Kontakt mit Hunden, Affen oder Fledermäusen möglich ist"],
  TY: ["Typhus", "wenn ihr unter schlechten hygienischen Bedingungen wohnt"],
  DE: ["Dengue", "nur wer nachweislich schon einmal Dengue hatte"],
  CH: ["Chikungunya", "bei einem aktuellen Ausbruch, oder bei langen und wiederholten Aufenthalten mit erhöhtem Risiko, z. B. ab 60 Jahren"],
  JE: ["Japanische Enzephalitis", "bei mehr als 4 Wochen, wiederholten Aufenthalten, Ausbrüchen oder nahe Reisfeldern und Schweinezucht"],
  FS: ["FSME", "wenn ihr in Risikogebieten Zecken ausgesetzt seid"],
  ME: ["Meningokokken ACWY", "vor allem bei engem Kontakt zur Bevölkerung oder langen Aufenthalten"],
};
const POLIO_VIER = "Polio: Bis 4 Wochen Aufenthalt reicht es, den Schutz zu vervollständigen oder aufzufrischen. Bei mehr als 4 Wochen soll die letzte Impfung 12 Monate bis 4 Wochen vor der Ausreise liegen und im Internationalen Impfausweis stehen.";
/** alle: für alle Reisenden. risiko: nur bei passendem Reiseverlauf. frei: 1 = aus Deutschland nichts vorgeschrieben, 2 = aus keinem Land. */
const LAND_IMPFUNGEN = {
  NA: { alle: "HA PO", risiko: "HB TW TY CH DE", malaria: 1, notiz: [POLIO_VIER], frei: 1 },
  ZA: { alle: "HA", risiko: "HB TW TY", malaria: 1, frei: 1 },
  CR: { alle: "HA", risiko: "HB TY CH DE", malaria: 1, notiz: ["Reist ihr vorher durch Kolumbien, Ecuador, Peru, Tansania oder ein anderes Gelbfieberland, gelten besondere Nachweisregeln."], frei: 1 },
  TH: { alle: "HA", risiko: "HB TW TY CH DE JE", malaria: 1, notiz: ["Japanische Enzephalitis: ganzjährig im ganzen Land, vor allem Mai bis Oktober und im Norden."], frei: 1 },
  MY: { alle: "HA", risiko: "HB TW TY CH DE JE", malaria: 1, notiz: ["Japanische Enzephalitis: ganzjährig im ganzen Land, in Sarawak vor allem Oktober bis Dezember."], frei: 1 },
  VN: { alle: "HA", risiko: "HB TW TY CH DE JE", malaria: 1, notiz: ["Japanische Enzephalitis: ganzjährig im ganzen Land, vor allem Mai bis Oktober und im Norden.", "Typhus: hohes Risiko."], frei: 2 },
  LK: { alle: "HA", risiko: "HB TW TY CH DE JE", notiz: ["Japanische Enzephalitis: ganzjährig außer in den Bergen, vor allem November bis Februar.", "Tollwut und Typhus: hohes Risiko."], frei: 1 },
  SC: { alle: "HA", risiko: "HB TW TY CH DE", notiz: ["Tollwut und Typhus: hohes Risiko laut Ländertabelle."], frei: 1 },
  MU: { alle: "HA", risiko: "HB TW TY CH DE", notiz: ["Tollwut: hohes Risiko laut Ländertabelle."], frei: 2 },
  JP: { alle: "", risiko: "HB JE FS", notiz: ["Japanische Enzephalitis: alle Inseln, Juni bis Oktober.", "FSME: sehr selten, bisher nur auf Hokkaido."], frei: 2 },
  PT: { alle: "", risiko: "HB", frei: 2 },
  NZ: { alle: "", risiko: "HB", frei: 2 },
  CO: { alle: "GF HA", risiko: "HB TY CH DE", malaria: 1, notiz: ["Gelbfieber: empfohlen für fast das ganze Land. Nicht empfohlen, wenn ihr nur in Bogotá, Barranquilla, Cali, Cartagena oder Medellín, auf San Andrés und Providencia oder über 2.300 m Höhe unterwegs seid."], frei: 1 },
  ID: { alle: "HA PO", risiko: "HB TW TY CH DE JE", malaria: 1, notiz: ["Japanische Enzephalitis: ganzjährig im ganzen Land.", "Tollwut: hohes Risiko."], frei: 1 },
  PH: { alle: "HA", risiko: "HB TW TY CH DE JE", malaria: 1, notiz: ["Japanische Enzephalitis: ganzjährig im ganzen Land, vor allem Juli bis Oktober.", "Tollwut: hohes Risiko."], frei: 1 },
  MV: { alle: "HA", risiko: "HB TY CH DE", notiz: ["Typhus: hohes Risiko laut Ländertabelle."], frei: 1 },
  PA: { alle: "GF HA", risiko: "HB TY CH DE", malaria: 1, notiz: ["Gelbfieber: empfohlen für Darién, Emberá-Wounaan, die Comarca Guna Yala und die Gebiete der Provinzen Colón und Panamá östlich des Kanals. Nicht empfohlen, wenn ihr nur westlich des Kanals, in Panama-Stadt, auf den Balboa-Inseln oder auf den San-Blas-Inseln seid."], frei: 1 },
  GP: { alle: "HA", risiko: "HB TY CH DE", frei: 1 },
  MQ: { alle: "HA", risiko: "HB TY CH DE", frei: 1 },
  DM: { alle: "HA", risiko: "HB TY CH DE", frei: 1 },
  DO: { alle: "HA", risiko: "HB TY CH DE", malaria: 1, frei: 1 },
  MX: { alle: "HA", risiko: "HB TY CH DE", malaria: 1, frei: 2 },
  AU: { alle: "", risiko: "HB CH DE JE", notiz: ["Japanische Enzephalitis: Torres-Strait-Inseln, Tiwi-Inseln und weite Teile des Festlands, November bis Mai."], frei: 1 },
  KE: { alle: "GF HA PO", risiko: "HB TW TY CH DE ME", malaria: 1, notiz: ["Gelbfieber: nach Fällen im Landesinneren soll die Impfung für ganz Kenia großzügig empfohlen werden. Sonst ausgenommen sind der Nordosten, Teile der Küste, Nairobi und Mombasa.", POLIO_VIER, "Tollwut und Typhus: hohes Risiko."], frei: 1 },
  TZ: { alle: "HA PO", risiko: "HB TW TY CH DE ME", malaria: 1, notiz: [POLIO_VIER, "Tollwut: hohes Risiko."], frei: 1 },
  ES: { alle: "", risiko: "HB", frei: 2 },
  GR: { alle: "", risiko: "HB FS", notiz: ["FSME: nur einzelne Fälle, keine festen Risikogebiete."], frei: 2 },
};
const MALARIA = {
  NA: "Hoch im Norden und Nordosten (Sambesi, Kavango, Ohangwena), von September bis Mai auch im übrigen nördlichen Drittel mit Etosha. Malariafrei sind der Süden mit Windhoek, die Namib und die Küste. Für Gebiete mit hohem Risiko sind vorbeugende Tabletten sinnvoll, welche, entscheidet der Arzt.",
  ZA: "Von September bis Mai hoch im Nordosten von Limpopo und Mpumalanga mit dem Krüger-Nationalpark, dort sind vorbeugende Tabletten sinnvoll. Gering in KwaZulu-Natal und im übrigen Norden. Der Süden ist malariafrei.",
  CR: "Mittleres Risiko nur im Norden von Alajuela an der Grenze zu Nicaragua, gering im übrigen Alajuela, in Limón und Teilen von Puntarenas. San José und der Rest des Landes sind malariafrei.",
  TH: "Mittleres Risiko nur an der Grenze zu Myanmar und auf Little Koh Chang (Ranong). Bangkok, Chiang Mai, Chiang Rai und Pattaya sind malariafrei, sonst ist das Risiko gering.",
  MY: "Mittleres Risiko auf Borneo, gering auf dem Festland. Die Zentren der Großstädte wie Kuala Lumpur und Georgetown sind malariafrei.",
  CO: "Unter 2.000 m gibt es Gebiete mit hohem Risiko, vor allem an der Pazifikküste und in Amazonien, dort sind vorbeugende Tabletten sinnvoll. Bogotá, Cartagena, Medellín und San Andrés sind malariafrei.",
  ID: "Hoch in West-Papua und auf Sumba, dort sind vorbeugende Tabletten sinnvoll. Mittel unter anderem in Kalimantan, Teilen Sulawesis und den Molukken. Gering auf Bali, Java und Sumatra. Jakarta ist malariafrei.",
  PH: "Hoch im südlichen Drittel von Palawan, dort werden vorbeugende Tabletten empfohlen. Mittel in der Mitte, gering im Norden der Insel. Manila und die anderen großen Städte sind malariafrei.",
};
const kuerzel = t => t.split(" ").filter(Boolean);

/** Standardimpfungen, die ohnehin aktuell sein sollen. Richtet sich nach dem Alter der Reisenden. */
function standardImpfungen(r) {
  const alter = r.reisende.map(p => p.alter).filter(a => a !== null), l = ["Tetanus, Diphtherie: alle 10 Jahre auffrischen, die nächste Impfung einmalig mit Keuchhusten."];
  if (alter.length < r.reisende.length || alter.some(a => a >= 18 && a <= 57)) l.push("Masern: für alle, die nach 1970 geboren sind und nicht sicher zweimal geimpft wurden.");
  if (alter.some(a => a >= 60)) l.push("Ab 60: Pneumokokken, Gürtelrose und jährlich Grippe.");
  if (alter.some(a => a >= 75)) l.push("Ab 75: einmalig RSV und jährlich COVID-19.");
  if (alter.some(a => a < 18)) l.push("Kinder und Jugendliche: nach dem STIKO-Impfkalender, frag eure Kinderarztpraxis.");
  return l;
}

// ---------- Packliste ----------
const EU = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH".split(" "));
// Steckdosen: leer heißt, deutsche Stecker passen. Ein V dahinter heißt andere Netzspannung.
const STECKER = { NA: "D und M", ZA: "M und N", CR: "A und B V", TH: "A, B und O", MY: "G", VN: "A und C", LK: "D und G", SC: "G", MU: "G", JP: "A V", PT: "", NZ: "I", CO: "A und B V", ID: "", PH: "A und B", MV: "D und G", PA: "A und B V", GP: "", MQ: "", DM: "D und G", DO: "A und B V", MX: "A und B V", AU: "I", KE: "G", TZ: "D und G", ES: "", GR: "", US: "A und B V", CA: "A und B V", GB: "G", IE: "G" };

function packliste(r) {
  const g = new Map(), dazu = (gruppe, id, text) => { if (!g.has(gruppe)) g.set(gruppe, []); g.get(gruppe).push({ id, text }); };
  const mag = k => r.interessen.includes(k), regel = k => r.regeln.includes(k), fern = !r.laender.length || r.laender.some(c => !EU.has(c));
  const impf = r.laender.map(c => LAND_IMPFUNGEN[c]).filter(Boolean), muecken = !r.laender.length ? false : r.laender.some(c => { const x = LAND_IMPFUNGEN[c]; return x ? x.malaria || /DE|CH|JE/.test(x.risiko) : !EU.has(c); });
  const malaria = impf.some(x => x.malaria), alter = r.reisende.map(p => p.alter).filter(a => a !== null), kind = alter.some(a => a < 12), klein = alter.some(a => a < 4);
  const tage = Math.min(r.naechte + 1, 8), boot = r.unterkuenfte.includes("schiff") || r.stationen.some(s => s.weiter === "faehre");
  const D = "Dokumente und Geld", G = "Gesundheit", K = "Kleidung", T = "Technik", U = "Unterwegs", H = "Handgepäck";

  const art = anreiseArt(r), auto = art === "auto";
  dazu(D, "pass", fern ? "Reisepass, Gültigkeit geprüft (oft noch 6 Monate nötig)" : "Personalausweis oder Reisepass");
  if (fern) dazu(D, "visum", "Visum oder Einreiseformular, falls nötig");
  dazu(D, "kopien", "Kopien aller Ausweise, getrennt aufbewahrt");
  dazu(D, "buchungen", "Buchungen und Reisemagazin, auch offline gespeichert");
  dazu(D, "karte", jemandMietet(r) ? "Kreditkarte auf den Namen des Fahrers" : "Kreditkarte, am besten eine zweite");
  dazu(D, "bargeld", "Etwas Bargeld für die Ankunft");
  if (fern) dazu(D, "kranken", "Nachweis der Auslandskrankenversicherung mit Rücktransport");
  if (jemandFaehrt(r) || auto) dazu(D, "fuehrerschein", fern && !mitAuto(r) ? "Führerschein und internationaler Führerschein" : "Führerschein");
  if (r.laender.some(c => !EU.has(c))) dazu(D, "impfpass", "Internationaler Impfausweis");

  if (auto) {
    const A = "Eigenes Auto";
    dazu(A, "schein", "Fahrzeugschein und Versicherungskarte (früher Grüne Karte)");
    dazu(A, "schutz", "Schutzbrief oder Pannenhilfe, Nummer im Handy gespeichert");
    dazu(A, "westen", "Warnwesten für alle, griffbereit im Innenraum");
    dazu(A, "dreieck", "Warndreieck und Verbandkasten, Datum geprüft");
    dazu(A, "maut", "Vignetten, Maut und Umweltplaketten für alle Länder auf dem Weg");
    dazu(A, "check", "Reifendruck, Öl, Wischwasser und Licht geprüft");
    if (r.laender.some(c => LINKSVERKEHR.has(c))) dazu(A, "licht", "Scheinwerfer für Linksverkehr abkleben oder umstellen");
    if (!r.hatDatum || [10, 11, 12, 1, 2, 3, 4].includes(+abfahrt(r).slice(5, 7))) dazu(A, "winter", "Winterreifen, Eiskratzer und Schneeketten, falls nötig");
    dazu(A, "proviant", "Getränke und Proviant für die Fahrt");
    if (r.hinNaechte + r.rueckNaechte) dazu(A, "nacht", "Kleine Tasche für die Zwischenübernachtung");
  }
  dazu(G, "medis", "Eigene Medikamente für die ganze Reise plus Reserve");
  dazu(G, "apotheke", "Reiseapotheke: Schmerzen, Fieber, Durchfall, Pflaster, Desinfektion");
  dazu(G, "sonne", "Sonnencreme und Sonnenbrille");
  if (muecken) dazu(G, "muecken", "Mückenschutz für Haut und Kleidung");
  if (malaria) { dazu(G, "netz", "Moskitonetz, falls die Unterkunft keins hat"); dazu(G, "malaria", "Malaria-Medikamente, falls der Arzt dazu rät"); }
  if (boot) dazu(G, "seekrank", "Mittel gegen Reiseübelkeit");
  dazu(G, "kultur", "Kulturbeutel, Brille oder Kontaktlinsen");

  dazu(K, "waesche", `Unterwäsche und Socken für ${tage} Tage`);
  dazu(K, "oben", `T-Shirts oder Blusen, etwa ${Math.max(3, tage - 1)} pro Person`);
  dazu(K, "hosen", "Kurze und lange Hosen");
  dazu(K, "jacke", "Leichte Jacke oder Pullover, auch gegen Klimaanlagen");
  dazu(K, "regen", "Regenjacke");
  dazu(K, "schuhe", "Bequeme, eingelaufene Schuhe");
  dazu(K, "hut", "Hut oder Kappe");
  if (muecken) dazu(K, "langarm", "Lange, helle Kleidung für abends");
  if (mag("kultur")) dazu(K, "tempel", "Kleidung für Tempel und Kirchen: Schultern und Knie bedeckt");
  if (mag("strand") || mag("schnorcheln") || mag("wellness")) { dazu(K, "bade", "Badesachen"); dazu(K, "latschen", "Badelatschen"); }
  if (r.naechte > 8) dazu(K, "waschmittel", "Reisewaschmittel");
  if (r.standard === "luxus" || r.unterkuenfte.includes("schiff")) dazu(K, "abend", "Etwas Schickes für den Abend");

  dazu(T, "handy", "Handy und Ladegerät");
  dazu(T, "akku", art === "flug" ? "Powerbank, gehört ins Handgepäck" : "Powerbank");
  for (const c of r.laender) {
    const s = STECKER[c];
    if (s === undefined) { if (!EU.has(c)) dazu(T, "adapter-" + c, `Steckdosenadapter für ${landName(c)}, Typ prüfen`); }
    else if (s) dazu(T, "adapter-" + c, `Steckdosenadapter für ${landName(c)}: Typ ${s.replace(" V", "")}${s.endsWith(" V") ? ". Andere Netzspannung, Geräte müssen 100 bis 240 Volt können" : ""}`);
  }
  if (mag("fotografie")) { dazu(T, "kamera", "Kamera und Objektive"); dazu(T, "kameraakku", "Ersatzakkus, Ladegerät und Speicherkarten"); dazu(T, "putztuch", "Blasebalg und Putztuch"); }
  if (jemandFaehrt(r) || auto) dazu(T, "halter", "Handyhalterung, Kabel fürs Auto und Offline-Karten");

  if (mag("wandern")) { dazu(U, "wander", "Wanderschuhe"); dazu(U, "rucksack", "Tagesrucksack"); }
  if (mag("wandern") || mag("natur") || mag("tiere")) dazu(U, "flasche", "Trinkflasche");
  if (mag("tiere")) dazu(U, "fernglas", "Fernglas");
  if (mag("schnorcheln")) { dazu(U, "maske", "Taucherbrille und Schnorchel"); dazu(U, "uvshirt", "UV-Shirt statt Sonnencreme im Wasser"); }
  if (mag("strand")) dazu(U, "tuch", "Strandtuch");
  if (boot) dazu(U, "trocken", "Wasserdichter Beutel und weiche Tasche statt Hartschalenkoffer");
  if (mag("natur") || r.unterkuenfte.includes("camper") || r.unterkuenfte.includes("lodge")) dazu(U, "lampe", "Stirnlampe");
  if (r.unterkuenfte.includes("camper")) dazu(U, "schlafsack", "Schlafsack oder Bettwäsche, falls nicht gemietet");
  if (kind) dazu(U, "kind", "Spiele und Bücher für die Kinder");
  if (klein) dazu(U, "wickel", "Windeln und Wickelsachen für die ersten Tage");
  if (kind && (auto || jemandMietet(r))) dazu(U, "kindersitz", auto ? "Kindersitz" : "Kindersitz, falls nicht mitgemietet");
  if (regel("hund")) dazu(U, "hund", "Heimtierausweis, Leine und Futter für den Hund");
  dazu(U, "beutel", "Wäschebeutel und eine leere Tasche für Mitbringsel");

  if (art === "bahn") { dazu(U, "tickets", "Fahrkarten und Reservierungen, auch offline gespeichert"); dazu(U, "bahnproviant", "Getränke und Proviant für die Fahrt"); }
  if (art === "flug") {
  dazu(H, "hgmedis", "Medikamente und Wertsachen");
  dazu(H, "hgwechsel", "Wechselwäsche, falls der Koffer fehlt");
  if (r.hinNaechte + r.rueckNaechte > 0) dazu(H, "schlaf", "Nackenkissen, Ohrstöpsel und Schlafmaske");
  dazu(H, "fluessig", "Flüssigkeiten nach den Regeln des Flughafens");
  dazu(H, "stift", "Stift für Einreiseformulare");
  }

  const liste = [...g].map(([gruppe, teile]) => ({ gruppe, teile: teile.filter(t => !r.packWeg.includes(t.id)).map(t => ({ ...t, fertig: r.packFertig.includes(t.id) })) })).filter(x => x.teile.length);
  if (r.packEigene.length) liste.push({ gruppe: "Eigene Dinge", teile: r.packEigene.map(t => ({ ...t, fertig: r.packFertig.includes(t.id), eigen: true })) });
  return liste;
}
const packStand = l => { const alle = l.flatMap(x => x.teile); return { alle: alle.length, fertig: alle.filter(t => t.fertig).length }; };

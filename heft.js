// Das Reisemagazin: Seiten in A4 und das PDF daraus.
"use strict";

const esc = t => String(t ?? "").replace(/[&<>"']/g, z => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z]));

/** Bildfläche: unten ein Strand- oder Himmelfoto, darüber das eigentliche Foto, sobald es geladen ist. */
function fotoFlaeche(foto, motiv, { klasse = "", stil = "", innen = "", klein = false, quelle = "" } = {}) {
  return `<div class="foto ${motiv === "meer" ? "strand" : "himmel"} ${klasse}" style="${stil}">${foto ? `<div class="bild" data-klein="${klein ? 1 : 0}" data-foto="${esc(JSON.stringify(foto))}"></div>` : ""}${innen}${quelle}</div>`;
}
const quelleHeft = f => (fotoZeile(f) ? `<div class="quelle">Foto: ${esc(fotoZeile(f))}</div>` : "");

const ortsName = s => ortText(s).split(",")[0];
const tageText = (r, i) => { const s = r.stationen[i]; return r.hatDatum ? `${datum(anreise(r, i))} bis ${datum(tagPlus(anreise(r, i), s.naechte))}` : `Tag ${1 + r.stationen.slice(0, i).reduce((n, x) => n + x.naechte, 0)} bis ${1 + r.stationen.slice(0, i + 1).reduce((n, x) => n + x.naechte, 0)}`; };
const etappenText = (r, i) => {
  const s = r.stationen[i], art = s.weiter === "offen" ? (willMieten(r) ? "Mietwagen" : r.unterwegs === "eigenes" ? "Eigenes Auto" : "noch offen") : WAHL.weiter[s.weiter];
  return art + (s.halbeStunden ? `, ${s.geschaetzt ? "ca. " : ""}${stundenText(s.halbeStunden)}` : "");
};

function standardText(r, i) {
  const s = r.stationen[i], o = ortVon(s.ortId), n = r.stationen[i + 1];
  const mit = { eigenes: "mit dem Auto ", mietwagen: "mit dem Mietwagen ", fahrer: "mit Fahrer ", flug: "mit dem Flugzeug ", faehre: "mit dem Boot ", oeffentlich: "mit Bus oder Bahn ", offen: "" }[s.weiter];
  const teile = [`${s.naechte === 1 ? "Eine Nacht ist" : `${s.naechte} Nächte sind`} hier eingeplant. ${n ? `Danach geht es ${mit}weiter nach ${ortsName(n)}${s.halbeStunden ? `, ${s.geschaetzt ? "grob geschätzt " : ""}${zahl(s.halbeStunden / 2)} Stunden` : ""}.` : "Danach geht es zurück nach Hause."}`];
  if (o) teile.push(`Gut für: ${o.interessen.map(k => WAHL.interessen[k]).join(", ")}`);
  return teile.join("\n\n");
}

/** Teilt einen Text an Satzenden in Stücke von höchstens so vielen Zeichen. */
function stuecke(text, laengen) {
  const saetze = text.split(/\n{2,}/).flatMap(a => (a.trim().match(/[^.!?…]+(?:[.!?…]+["“”)]*|$)\s*/g) || [a]).flatMap(x => x.match(/[\s\S]{1,600}(?:\s|$)|[\s\S]{1,600}/g) || []).map((s, i, l) => (i === l.length - 1 ? s.trimEnd() + "\n\n" : s)));
  const teile = [""];
  for (const s of saetze) {
    const grenze = laengen[Math.min(teile.length - 1, laengen.length - 1)];
    if (teile[teile.length - 1] && (teile[teile.length - 1] + s).length > grenze) teile.push("");
    teile[teile.length - 1] += s;
  }
  return teile.map(t => t.trim()).filter(Boolean);
}
const absaetze = t => t.split(/\n{2,}/).map(a => `<p>${esc(a).replace(/\n/g, "<br>")}</p>`).join("");
function spalten(text) {
  if (text.length < 420) return `<div class="b-spalten">${`<div>${absaetze(text)}</div>`}</div>`;
  const [a, ...b] = stuecke(text, [text.length / 2 + 60, 1e9]);
  return `<div class="b-spalten"><div>${absaetze(a)}</div><div>${absaetze(b.join(" "))}</div></div>`;
}

/** Lageskizze nach Koordinaten. Orte ohne bekannte Lage fehlen darin. */
function karte(r, b = 678, h = 400) {
  const weg = strecke(r), punkte = [...(weg ? [{ start: true, i: -1, l: r.start }] : []), ...r.stationen.map((s, i) => ({ s, i, l: lage(s) })).filter(p => p.l)];
  if (punkte.length < 2) return "";
  const mitte = punkte.reduce((x, p) => x + p.l.breite, 0) / punkte.length, f = Math.cos(mitte * Math.PI / 180);
  const erste = punkte[0].l.laenge, lng = l => { let d = l.laenge - erste; if (d > 180) d -= 360; if (d < -180) d += 360; return d * f; };
  const spur = weg ? linieLesen(weg.linie).filter((_, i, a) => a.length < 400 || i % Math.ceil(a.length / 400) === 0 || i === a.length - 1) : [];
  const X = [...punkte.map(p => p.l), ...spur].map(lng), Y = [...punkte.map(p => p.l), ...spur].map(l => -l.breite);
  const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const m = Math.min((b - 260) / (x1 - x0 || 1e-6), (h - 80) / (y1 - y0 || 1e-6), 1e5);
  const xy = i => [b / 2 + (X[i] - (x0 + x1) / 2) * m, h / 2 + (Y[i] - (y0 + y1) / 2) * m];
  // Gleiche Lage: Nummern zusammenfassen.
  const orte = [];
  punkte.forEach((p, i) => { const [x, y] = xy(i), da = orte.find(o => Math.hypot(o.x - x, o.y - y) < 16); if (da && !p.start) { da.nr.push(p.i + 1); } else orte.push({ x, y, nr: [p.start ? "Start" : p.i + 1], name: p.start ? r.start.ort : ortsName(p.s) }); });
  const linie = (weg ? spur.map((_, i) => punkte.length + i) : punkte.map((_, i) => i)).map(i => xy(i).map(v => v.toFixed(1)).join(",")).join(" ");
  // Beschriftung dorthin, wo am wenigsten im Weg ist.
  const belegt = orte.map(o => [o.x - 15, o.y - 13, o.x + 15, o.y + 13]);
  const marken = orte.map(o => {
    const w = o.name.length * 8 + 6, r2 = o.nr[0] === "Start" ? 26 : 14 + (o.nr.length - 1) * 9;
    const plaetze = [[o.x + r2 + 5, o.y + 5, "start", [o.x + r2 + 4, o.y - 10, o.x + r2 + 4 + w, o.y + 10]], [o.x - r2 - 5, o.y + 5, "end", [o.x - r2 - 4 - w, o.y - 10, o.x - r2 - 4, o.y + 10]], [o.x, o.y - 20, "middle", [o.x - w / 2, o.y - 36, o.x + w / 2, o.y - 15]], [o.x, o.y + 32, "middle", [o.x - w / 2, o.y + 16, o.x + w / 2, o.y + 37]]];
    const stoert = k => belegt.reduce((n, q) => n + (k[0] < q[2] && k[2] > q[0] && k[1] < q[3] && k[3] > q[1] ? 1 : 0), 0) + (k[0] < 4 || k[2] > b - 4 || k[1] < 4 || k[3] > h - 4 ? 5 : 0);
    const best = plaetze.map(p => [stoert(p[3]), p]).sort((a, c) => a[0] - c[0])[0][1];
    belegt.push(best[3]);
    return `<rect x="${(o.x - r2).toFixed(1)}" y="${(o.y - 14).toFixed(1)}" width="${r2 * 2}" height="28" rx="14" fill="#b8400f"/><text x="${o.x.toFixed(1)}" y="${(o.y + 5).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">${o.nr.join("·")}</text><text x="${best[0].toFixed(1)}" y="${best[1].toFixed(1)}" text-anchor="${best[2]}" fill="#2b1826" font-size="15" font-weight="600" stroke="#f3e7ed" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${esc(o.name)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}" style="display:block;background:#f3e7ed;border-radius:6px" font-family="Figtree, sans-serif" role="img" aria-label="Lageskizze der Route"><polyline points="${linie}" fill="none" stroke="#2b1826" stroke-width="2.5" ${weg ? "" : `stroke-dasharray="2 7"`} stroke-linecap="round"/>${marken.join("")}</svg>`;
}

/** Alle Seiten des Hefts als HTML. */
function heftSeiten(r) {
  const seiten = [], inhalt = [];
  const dazu = (html, titel, text) => { seiten.push(html); if (titel) inhalt.push({ nr: seiten.length, titel, text }); };
  const titelfoto = r.titelfoto || (r.stationen.find(s => s.foto) || {}).foto || null, motiv = motivVon(r);
  const teaser = r.stationen.filter((s, i, l) => ortVon(s.ortId) && l.findIndex(x => x.ortId === s.ortId) === i && !ortVon(s.ortId).tor).slice(0, 3);

  dazu(fotoFlaeche(titelfoto, motiv, { stil: "inset:0", innen: `<div class="schleier"></div>`, quelle: "" }) + `<div class="b-titel"><div class="marke">FernSeiten</div><div style="display:flex;justify-content:space-between;font-weight:600;font-size:17px;margin-top:8px"><span>${heftName(r) ? "Die Ausgabe für " + esc(heftName(r)) : ""}</span><span>${r.hatDatum ? monat(abfahrt(r)) : besteZeit(r) || r.wunschmonat ? offenerTermin(r, true) : ""}</span></div><div style="flex:1"></div><h1 style="font-size:${reiseTitel(r).length > 26 ? 58 : reiseTitel(r).length > 13 ? 76 : 104}px">${esc(reiseTitel(r))}</h1><p style="font:400 25px/1.3 var(--serif);margin-top:12px">${dauerText(r)}${r.stationen.length ? `, ${mehr(r.stationen.length, "Station", "Stationen")}` : ""}</p>${teaser.length ? `<div class="b-teaser">${teaser.map(s => `<div><b>${esc(ortsName(s))}</b>${esc(ortVon(s.ortId).text)}</div>`).join("")}</div>` : ""}</div>${quelleHeft(titelfoto)}`);
  const inhaltStelle = seiten.length;
  const mitStationen = r.heftStationen && r.stationen.length > 0, buchSeiten = heftTagebuchDa(r) ? heftTagebuch(r, !mitStationen) : [], zeilen = (mitStationen ? r.stationen.length + 1 : 0) + buchSeiten.filter(s => s[1]).length + (r.vorwort ? 1 : 0) + (heftWegeDa(r) ? 1 : 0) + (r.heftKosten && r.laender.length ? 1 : 0) + (r.heftBuero ? 1 : 0) + (r.heftVorher && r.laender.length ? 2 : 0);
  const jeSeite = 13, inhaltSeiten = Math.max(1, Math.ceil(zeilen / jeSeite));
  for (let i = 0; i < inhaltSeiten; i++) seiten.push("");

  if (r.vorwort.trim()) dazu(fotoFlaeche(r.stationen.map(s => s.foto).find(f => f && f !== titelfoto) || titelfoto, motiv, { stil: "left:0;right:0;top:0;height:560px", quelle: quelleHeft(r.stationen.map(s => s.foto).find(f => f && f !== titelfoto) || titelfoto) }) + `<div style="padding:600px 58px 0"><h2>Bevor es losgeht</h2><div class="b-lead" style="font-size:23px;line-height:1.45;margin-top:18px">${absaetze(r.vorwort.slice(0, 900)).replace(/<p>/g, '<p style="margin-bottom:12px">')}</div></div>`, "Bevor es losgeht", "Ein paar Worte vorab");

  if (mitStationen) {
    const plan = karte(r), proSeite = plan ? 16 : 28;
    for (let von = 0; von < r.stationen.length; von += von === 0 ? proSeite : 32) {
      const teil = r.stationen.slice(von, von + (von === 0 ? proSeite : 32));
      dazu(`<div class="b-innen"><h2>${von ? "Die Route, weiter" : "Die Route"}</h2>${von ? "" : `<div class="b-zahlen"><div><b>${reisetage(r)}</b>Reisetage</div><div><b>${r.naechte}</b>Nächte vor Ort</div><div><b>${r.stationen.length}</b>${r.stationen.length === 1 ? "Station" : "Stationen"}</div></div>${plan}${plan ? `<p class="grau" style="font-size:13px;margin-top:7px">${strecke(r) ? `Hin ${zahl(strecke(r).hinKm)} km, ${etappenKm(r) ? `zwischen den Stationen ${zahl(etappenKm(r))} km, ` : ""}zurück ${zahl(strecke(r).rueckKm)} km. Streckendaten © OpenStreetMap-Mitwirkende.` : "Lageskizze nach Koordinaten, Verbindungen als gerade Linien."}</p>` : ""}`}<div class="b-orte">${teil.map((s, k) => `<div><b>${von + k + 1}</b><div><strong>${esc(ortText(s))}</strong><span>${tageText(r, von + k)}, ${naechteText(s.naechte)}</span></div></div>`).join("")}</div></div>`, von ? "" : "Die Route", "Alle Stationen auf einen Blick");
    }
  }

  if (heftWegeDa(r)) for (const s of heftWege(r)) dazu(...s);

  for (const s of buchSeiten) dazu(...s);

  if (mitStationen) r.stationen.forEach((s, i) => {
    const o = ortVon(s.ortId), lead = o ? o.text : "";
    let text = (s.heftText.trim() || standardText(r, i));
    if (s.tipps.length) text += "\n\n" + s.tipps.map(t => "Tipp: " + t).join("\n\n");
    if (s.notiz.trim() && !s.heftText.trim()) text += "\n\n" + s.notiz.trim();
    // Je länger der Artikel, desto flacher das Foto. Absätze kosten Platz, darum zählen sie mit.
    const umfang = text.length + (text.match(/\n{2,}/g) || []).length * 45 + lead.length;
    const hoehe = umfang > 1150 ? 300 : umfang > 720 ? 430 : 560;
    const [erstes, ...rest] = stuecke(text, [1700, 3300]);
    const fakten = `<div class="b-fakten"><div><span>Aufenthalt</span>${tageText(r, i)}</div><div><span>Unterkunft</span>${esc(s.unterkunft || "noch offen")}</div><div><span>${i === r.stationen.length - 1 ? "Zur Abreise" : "Weiter"}</span>${esc(etappenText(r, i))}</div></div>`;
    dazu(fotoFlaeche(s.foto, motivVon(r, s), { stil: `left:0;right:0;top:0;height:${hoehe}px`, quelle: quelleHeft(s.foto) }) + `<div class="b-text" style="margin-top:${hoehe}px"><p class="rot" style="font-weight:700">Station ${i + 1}</p><h2 style="font-size:${ortText(s).length > 24 ? 40 : 50}px">${esc(ortText(s))}</h2>${lead ? `<p class="b-lead">${esc(lead)}</p>` : ""}${spalten(erstes)}</div>${fakten}`, ortText(s), `${tageText(r, i)}, ${naechteText(s.naechte)}`);
    rest.forEach(t => dazu(`<div class="b-innen"><p class="rot" style="font-weight:700">Station ${i + 1}, Fortsetzung</p><h2 style="margin:4px 0 22px">${esc(ortText(s))}</h2>${spalten(t)}</div>`));
  });

  if (r.heftKosten && r.laender.length) {
    const k = kosten(r), max = Math.max(...k.werte.map(w => w.betrag), 1);
    dazu(`<div class="b-kopf"><h2>Was die Reise kostet</h2><div class="summe">${k.geschaetzt ? "ca. " : ""}${geld(k.gesamt, r.waehrung)}</div><p>${geld(Math.round(k.gesamt / personen(r)), r.waehrung)} pro Person.${k.geschaetzt ? ` Wahrscheinlich ${geld(k.unten, r.waehrung)} bis ${geld(k.oben, r.waehrung)}.` : ""}</p></div><div class="b-innen" style="padding-top:34px">${k.werte.filter(w => w.betrag).map(w => `<div class="b-balken"><div><span>${postenName(r, w.p)}</span><span>${w.geschaetzt ? "ca. " : ""}${geld(w.betrag, r.waehrung)}</span></div><div><i class="${w.geschaetzt ? "" : "echt"}" style="width:${(w.betrag / max * 100).toFixed(1)}%"></i></div></div>`).join("")}<p class="grau" style="font-size:13.5px;margin-top:22px">Orange sind echte Preise. Alles andere sind grobe Richtwerte und kann deutlich abweichen, vor allem in der Hochsaison.</p></div>`, "Was die Reise kostet", "Überschlag mit allen Posten");
  }

  if (r.heftVorher && r.laender.length) {
    const bekannt = r.laender.filter(c => LAND_IMPFUNGEN[c]), fremd = r.laender.filter(c => !LAND_IMPFUNGEN[c]);
    const fuss = `<div class="grau" style="position:absolute;left:58px;right:58px;bottom:62px;font-size:11.5px;line-height:1.45">Quellen: Reiseimpfempfehlungen von STIKO und DTG, Ländertabellen Stand ${IMPF_STAND}; Malaria-Gebiete: Auswärtiges Amt. Ersetzt keine Beratung in der Arztpraxis, aktuelle Ausbrüche sind nicht berücksichtigt.</div>`;
    const land = c => { const x = LAND_IMPFUNGEN[c], namen = t => kuerzel(t).map(k => IMPFUNGEN[k][0]).join(", "); return `<div class="b-impf"><h3>${esc(landName(c))}</h3><p><b>Für alle:</b> ${namen(x.alle) ? namen(x.alle) + " und " : ""}Standardimpfungen</p><p><b>Je nach Risiko:</b> ${namen(x.risiko)}</p>${kuerzel(x.risiko).includes("DE") ? "<p>Dengue: nur für Personen, die nachweislich schon einmal Dengue hatten.</p>" : ""}${(x.notiz || []).map(n => `<p>${esc(n)}</p>`).join("")}<p><b>Malaria:</b> ${x.malaria ? (MALARIA[c] ? esc(MALARIA[c]) : "Es gibt ein Risiko, Gebiete siehe Länderliste der DTG (dtg.org).") : "kein Risiko bekannt."}</p></div>`; };
    for (let v = 0; v < Math.max(bekannt.length, 1); v += 2) dazu(`<div class="b-innen"><h2>${v ? "Impfungen, weiter" : "Impfungen"}</h2>${v ? "" : `<p style="margin:12px 0 0">Früh beraten lassen, manche Impfungen brauchen mehrere Termine.</p>`}${bekannt.slice(v, v + 2).map(land).join("")}${v + 2 >= bekannt.length ? `<div class="b-impf"><h3>Standardimpfungen</h3>${standardImpfungen(r).map(t => `<p>${esc(t)}</p>`).join("")}${fremd.length ? `<p>Für ${fremd.map(c => esc(landName(c))).join(", ")} bitte in der Ländertabelle des Robert Koch-Instituts nachsehen.</p>` : ""}</div>` : ""}</div>${fuss}`, v ? "" : "Impfungen", "Empfehlungen von STIKO und DTG");
    // Packliste in zwei Spalten, bei vielen Einträgen auf mehrere Seiten.
    const zeilen = packliste(r).flatMap(g => [{ kopf: g.gruppe, h: 40 }, ...g.teile.map(t => ({ text: t.text, h: 9 + 19 * Math.ceil(t.text.length / 38) }))]);
    const spaltenListe = [[]]; let hoehe = 0;
    zeilen.forEach((z, i) => { const mit = z.kopf && zeilen[i + 1] ? z.h + zeilen[i + 1].h : z.h; if (hoehe + mit > 915) { spaltenListe.push([]); hoehe = 0; } spaltenListe[spaltenListe.length - 1].push(z); hoehe += z.h; });
    const sp = l => `<div>${(l || []).map(z => (z.kopf ? `<h3>${esc(z.kopf)}</h3>` : `<div class="b-pack"><i></i><span>${esc(z.text)}</span></div>`)).join("")}</div>`;
    for (let v = 0; v < spaltenListe.length; v += 2) dazu(`<div class="b-innen"><h2>${v ? "Packliste, weiter" : "Packliste"}</h2><div class="b-spalten" style="margin-top:8px">${sp(spaltenListe[v])}${sp(spaltenListe[v + 1])}</div></div>`, v ? "" : "Packliste", "Zum Abhaken vor der Abreise");
  }

  if (r.heftBuero) {
    const seite = fahrLaender(r).some(c => LINKSVERKEHR.has(c)) ? ", Linksverkehr" : "";
    const a = [
      ["Reisende", gruppenText(r)],
      ["Zeitraum", `${zeitraumText(r)}${r.hatDatum && r.flexTage ? `, ± ${mehr(r.flexTage, "Tag", "Tage")}` : ""}, ${naechteText(r.naechte)} vor Ort`],
      ["Reiseziel", r.laender.map(landName).join(", ") + (r.region ? `, ${r.region}` : "")],
      ["Anreise", anreiseText(r) + (anreiseWahl(r) ? `. Wunsch: ${anreiseWahl(r).titel}` : "")],
      ["Unterkunft", `${r.unterkuenfte.map(k => WAHL.unterkunft[k]).join(", ")}${r.unterkuenfte.length ? "; " : ""}${WAHL.standard[r.standard]}, Verpflegung: ${WAHL.verpflegung[r.verpflegung]}${r.maxProNacht ? `, höchstens ${geld(r.maxProNacht, r.waehrung)} pro Zimmer und Nacht` : ""}`],
      ["Vor Ort", `${WAHL.unterwegs[r.unterwegs]}${jemandFaehrt(r) ? `${r.automatik ? " mit Automatik" : ""}, höchstens ${r.maxFahrstunden} Std. am Tag${seite}` : ""}`],
      r.heftBudget && budgetGesamt(r) && ["Budget", `${geld(budgetGesamt(r), r.waehrung)} für alle, Anreise ${r.budgetMitFlug ? "enthalten" : "kommt extra"}`],
      r.regeln.length + r.eigeneRegeln.length && ["Reiseregeln", regelText(r).slice(0, 420)],
    ].filter(x => x && x[1]);
    const tabelle = (teil, von) => `<table><tr><th></th><th>Ort</th><th>Anreise</th><th>Nächte</th><th>Unterkunft</th><th>Weiter</th></tr>${teil.map((s, k) => `<tr><td>${von + k + 1}</td><td>${esc(ortText(s))}</td><td>${r.hatDatum ? datum(anreise(r, von + k)) : tageText(r, von + k).split(" bis")[0]}</td><td>${s.naechte}</td><td>${esc((s.unterkunft || "offen").slice(0, 46))}</td><td>${esc(etappenText(r, von + k).split(",")[0])}</td></tr>`).join("")}</table>`;
    const linien = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px;position:absolute;left:58px;right:58px;bottom:80px;font-size:13px" class="grau">${["Reisebüro", "Ansprechpartner", "Angebot bis"].map(t => `<div style="border-top:1px solid #2b1826;padding-top:5px">${t}</div>`).join("")}</div>`;
    const erste = r.stationen.slice(0, 11), mehrTeile = [];
    for (let v = 11; v < r.stationen.length; v += 20) mehrTeile.push([r.stationen.slice(v, v + 20), v]);
    dazu(`<div class="b-innen"><h2>Für das Reisebüro</h2><p style="margin:12px 0 20px">So soll die Reise aussehen. Bitte die Reihenfolge der Stationen beibehalten und Alternativen gesondert anbieten.</p>${a.map(([k, v]) => `<div class="b-angabe"><b>${k}</b><span>${esc(v)}</span></div>`).join("")}${erste.length ? tabelle(erste, 0) : ""}</div>${linien}`, "Für das Reisebüro", "Alles, was zum Buchen gebraucht wird");
    mehrTeile.forEach(([t, v]) => dazu(`<div class="b-innen"><h2>Weitere Stationen</h2>${tabelle(t, v)}</div>`));
  }

  // Rückseite mit allen Bildnachweisen, wie es die Lizenzen verlangen.
  const fotos = [titelfoto, ...r.stationen.map(s => s.foto)].filter((f, i, l) => f && !f.eigen && l.findIndex(x => x && x.url === f.url) === i);
  const letztes = [...r.stationen].reverse().map(s => s.foto).find(Boolean) || titelfoto;
  dazu(fotoFlaeche(letztes, motiv, { stil: "inset:0", innen: `<div style="position:absolute;inset:0;background:#2b1826c7"></div>` }) + `<div class="b-ende"><div style="font:400 72px/1 var(--serif);letter-spacing:-.01em">FernSeiten</div><p style="font:400 27px/1.3 var(--serif);margin-top:12px">${statusVon(r) === "gemacht" ? "Bis zur nächsten Reise" : "Gute Reise"}${heftName(r) ? ", " + esc(heftName(r)) : ""}!</p><div style="flex:1"></div>${fotos.length ? `<div style="font-size:${fotos.length > 14 ? 9.5 : 11.5}px;line-height:1.45"><b>Fotos über Wikimedia Commons, auf Seitenformat beschnitten:</b> ${fotos.map(f => `„${esc(f.titel.slice(0, 90))}“ von ${esc(f.urheber.slice(0, 70))}${f.lizenz ? ` (${esc(f.lizenz)}${f.lizenzUrl ? `, ${esc(f.lizenzUrl.replace(/^https?:\/\//, ""))}` : ""})` : ""}`).join("; ")}.</div>` : ""}<p style="font-size:12.5px;margin-top:14px">${mitStationen || r.heftKosten ? "Preise und Fahrzeiten sind Schätzungen, sofern nicht anders angegeben. " : ""}Stand: ${datum(heute(), true)}</p></div>`);

  for (let i = 0; i < inhaltSeiten; i++) {
    const teil = inhalt.slice(i * jeSeite, (i + 1) * jeSeite), eng = teil.length > 11;
    seiten[inhaltStelle + i] = fotoFlaeche(letztes, motiv, { stil: "left:0;top:0;bottom:0;width:242px", quelle: quelleHeft(letztes) }) + `<div class="b-rand"><h2 style="margin-bottom:24px">Inhalt</h2>${teil.map(z => `<div class="b-zeile" style="padding:${eng ? 9 : 15}px 0"><b>${z.nr}</b><div><strong>${esc(z.titel)}</strong><span>${esc(z.text)}</span></div></div>`).join("")}</div>`;
  }
  return seiten.map((s, i) => `<section class="blatt">${s}${i && i < seiten.length - 1 ? `<div class="fuss" ${i >= inhaltStelle && i < inhaltStelle + inhaltSeiten ? 'style="left:300px"' : ""}><span>FernSeiten</span><span>${i + 1}</span></div>` : ""}</section>`);
}

const skript = datei => new Promise((ok, nein) => { const s = document.createElement("script"); s.src = datei; s.onload = ok; s.onerror = () => nein(new Error("Ein Baustein für das PDF fehlt: " + datei)); document.head.append(s); });

/** Baut das PDF Seite für Seite. melden(fertig, alle) zeigt den Stand. */
async function pdfBauen(r, melden) {
  if (!window.html2canvas) await skript("html2canvas.js");
  if (!window.jspdf) await skript("jspdf.js");
  await document.fonts.ready;
  const seiten = heftSeiten(r), buehne = document.createElement("div");
  buehne.className = "sofort";
  buehne.style.cssText = "position:absolute;left:-10000px;top:0;width:794px";
  document.body.append(buehne);
  try {
    const pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", compress: true });
    pdf.setProperties({ title: reiseTitel(r), creator: "FernSeiten" });
    for (let i = 0; i < seiten.length; i++) {
      melden(i + 1, seiten.length);
      buehne.innerHTML = seiten[i];
      await Promise.all([...buehne.querySelectorAll("[data-foto]")].map(async el => {
        const foto = JSON.parse(el.dataset.foto);
        el.removeAttribute("data-foto");
        try {
          const u = await bildAdresse(foto), bild = new Image();
          bild.src = u; await bild.decode();
          el.style.backgroundImage = `url("${u}")`; el.classList.add("da");
        } catch { el.remove(); }
      }));
      const c = await window.html2canvas(buehne.firstElementChild, { scale: 2.4, backgroundColor: "#ffffff", logging: false, useCORS: true, width: 794, height: 1123, windowWidth: 1200 });
      if (i) pdf.addPage();
      pdf.addImage(c.toDataURL("image/jpeg", 0.88), "JPEG", 0, 0, 210, 297, undefined, "FAST");
      c.width = c.height = 0;
      await warte(0);
    }
    return pdf.output("blob");
  } finally { buehne.remove(); }
}

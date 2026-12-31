// Beste Reisezeit je Land, nach langjährigem Klima (Trockenzeit, Temperatur, Wirbelstürme). Richtwerte fürs ganze Land, Abweichungen stehen im Hinweis.
// Aufbau: Land = beste Monate | auch gut | Hinweis zu Regionen
"use strict";

const REISEZEIT = Object.fromEntries(`
AD=6-9|5,10|Ski fahren: Dezember bis März.
AL=5-6,9|4,7-8,10|Baden: Juni bis September.
AT=5-9|10,12-3|Ski fahren: Dezember bis März.
BA=5-9|4,10|
BE=5-9|4,10|
BG=5-6,9|4,7-8,10|Baden: Juni bis September.
BY=5-9||
CH=6-9|5,10,12-3|Ski fahren: Dezember bis März.
CY=4-6,9-10|3,7-8,11|Juli und August sind sehr heiß.
CZ=5-9|4,10|
DE=5-9|4,10|
DK=5-8|9|
EE=5-8|9|
ES=4-6,9-10|3,7-8,11|Kanaren: das ganze Jahr. Andalusien ist im Juli und August sehr heiß.
FI=6-8|9,12-3|Schnee und Nordlichter in Lappland: Dezember bis März.
FO=6-8|5,9|
FR=5-6,9|4,7-8,10|Baden: Juni bis September. Ski fahren: Dezember bis März.
GB=5-9|4,10|
GG=5-9|4,10|
GI=4-6,9-10|3,7-8,11|
GR=5-6,9-10|4,7-8|Baden: Juni bis Oktober.
HR=5-6,9|4,7-8,10|Baden: Juni bis September.
HU=5-6,9|4,7-8,10|
IE=5-9|4,10|
IM=5-9|4|
IS=6-8|5,9|Nordlichter: September bis März.
IT=4-6,9-10|3,7-8,11|Baden: Juni bis September. Wandern in den Alpen: Juni bis September.
JE=5-9|4,10|
LI=6-9|5,10,12-3|
LT=5-8|9|
LU=5-9|4,10|
LV=5-8|9|
MC=5-6,9|4,7-8,10|
MD=5-6,9|4,7-8,10|
ME=5-6,9|7-8,10|Baden: Juni bis September.
MK=5-6,9|4,7-8,10|
MT=4-6,9-10|3,7-8,11|
NL=4-9|10|Tulpenblüte: April bis Anfang Mai.
NO=6-8|5,9|Nordlichter im Norden: Oktober bis März.
PL=5-9|4,10|
PT=4-6,9-10|3,7-8,11|Madeira: das ganze Jahr. Azoren: Juni bis September.
RO=5-6,9|7-8,10|
RS=5-6,9|4,7-8,10|
RU=5-9||
SE=6-8|5,9|Schnee und Nordlichter in Lappland: Dezember bis März.
SI=5-9|4,10|Wandern in den Julischen Alpen: Juni bis September.
SK=5-9|10,12-3|
SM=4-6,9-10|3,7-8,11|
TR=4-6,9-10|3,7-8,11|Baden: Juni bis Oktober. Kappadokien: April bis Juni, September und Oktober.
UA=5-9||
VA=4-6,9-10|3,7-8,11|
XK=5-9|4,10|
AO=6-9|5,10|
BF=11-2|3|
BI=6-9|1-2,5|
BJ=11-2|3|
BW=5-10|4|Tierbeobachtung am besten im September und Oktober, dann ist es sehr heiß.
CD=6-9|1-2,5|Am Äquator regnet es das ganze Jahr.
CF=12-2|3,11|
CG=6-9|1-2,5|
CI=12-3|11|
CM=11-2|3|
CV=11-6|7,10|
DJ=11-2|3,10|
DZ=3-5,10-11|2,12|Sahara: November bis Februar.
EG=10-4|5,9|Rotes Meer: das ganze Jahr, im Sommer sehr heiß.
ER=10-3|4|
ET=10-3|9|
GA=6-9|1-2,5|
GH=11-3|4,8|
GM=11-4|5|
GN=12-3|4,11|
GQ=12-2|3,6-8|
GW=12-4|11|
KE=1-2,6-10|3,12|Große Tierwanderung in der Masai Mara: Juli bis Oktober. Küste: Dezember bis März.
KM=5-10|4,11|
LR=12-3|11|
LS=3-5,9-11|2,12|
LY=10-4||
MA=3-5,9-11|2,6,12|Wüste und Marrakesch: Oktober bis April. Atlantikküste: Mai bis Oktober.
MG=5-10|4,11|Januar bis März ist Zyklonzeit.
ML=11-2||
MR=11-3|10|
MU=5-6,9-12|4,7-8|Januar bis März ist Zyklonzeit.
MW=5-10|4|
MZ=5-10|4,11|
NA=5-10|4,11|Tierbeobachtung am besten von Juli bis Oktober.
NE=11-2||
NG=11-2|3|
RE=5-11|4,12|Januar bis März ist Zyklonzeit.
RW=6-9|1-2,12|
SC=4-10|3,11|Zum Schnorcheln am ruhigsten: April, Mai, Oktober und November. Von Juni bis September weht mehr Wind.
SD=11-2||
SH=12-4|5,11|
SL=12-3|4,11|
SN=11-5|6|
SO=12-2,6-8||
SS=12-2||
ST=6-9|1-2,5|
SZ=5-9|4,10|
TD=11-2|3|
TG=11-2|3|
TN=4-6,9-10|3,7-8,11|Sahara: Oktober bis April.
TZ=6-10|1-2,12|Große Regenzeit: März bis Mai. Sansibar: Juni bis Oktober, Dezember bis Februar.
UG=1-2,6-9|12|
YT=5-10|4,11|
ZA=3-5,9-11|2,12|Kapstadt: November bis März. Krüger-Nationalpark: Mai bis September.
ZM=6-10|5|
ZW=5-10|4|
AE=11-3|4,10|
AF=4-6,9-10||
AM=5-6,9-10|4,7-8|
AZ=4-6,9-10|7-8|
BD=11-2|3|
BH=11-3|4,10|
BN=2-4|5-8|
BT=3-5,10-11|9,12|
CN=4-5,9-10|3,6,11|Tibet: Mai bis Oktober. Hainan: November bis April.
GE=5-6,9-10|4,7-8|Wandern im Kaukasus: Juni bis September.
HK=10-12|1-4|
ID=5-10|4|Raja Ampat und Molukken: Oktober bis April.
IL=3-5,9-11|2,6|
IN=11-3|10|Ladakh und hoher Himalaja: Juni bis September.
IQ=3-4,10-11||
IR=4-5,9-10||
JO=3-5,9-11|2,6|
JP=3-5,10-11|9,12|Hokkaido: Juni bis September, Schnee von Dezember bis März.
KG=6-9|5,10|
KH=11-2|3|
KP=5-6,9-10|4|
KR=4-5,9-10|3,6,11|
KW=11-3|4,10|
KZ=5-6,9|4,7-8,10|
LA=11-2|3,10|
LB=4-6,9-10|3,7-8,11|
LK=12-3|4,7-8|Osten mit Trincomalee und Arugam Bay: Mai bis September.
MM=11-2||
MN=6-8|5,9|
MO=10-12|1-4|
MV=12-4|11|
MY=3-9|1-2,10,12|Westküste mit Langkawi: Dezember bis März. Ostküste mit Tioman: April bis September. Borneo: April bis September.
NP=3-4,10-11|2,5,12|
OM=10-3|4|Salalah ist von Juli bis September grün und kühl.
PH=12-4|5,11|
PK=4-5,9-10|3,6,11|Bergregionen im Norden: Mai bis September.
PS=3-5,9-11||
QA=11-3|4,10|
SA=11-3||
SG=2-4|5-9|
SY=4-5,9-10||
TH=11-3|4|Golfküste mit Koh Samui: Januar bis August, starker Regen von Oktober bis Dezember.
TJ=6-9|5,10|
TL=5-10|4,11|
TM=4-5,9-10|3,11|
TW=3-4,10-11|2,5,12|
UZ=4-5,9-10|3,6,11|
VN=2-4|1,11-12|Norden: Oktober bis April. Mitte mit Hoi An: Februar bis August. Süden und Phu Quoc: Dezember bis April.
YE=10-3||
BM=5-7|4,8-10|Hurrikanzeit: Juni bis November.
CA=6-9|5,10|Ski fahren: Dezember bis März. Herbstlaub im Osten: Ende September bis Mitte Oktober.
GL=6-8|3-4,9|
MX=11-4|5,10|Hurrikanzeit an den Küsten: Juni bis November.
PM=6-9|5,10|
US=4-6,9-10|3,7-8,11|Florida: November bis April. Hawaii: April, Mai, September und Oktober. Alaska: Juni bis August.
AG=12-4|5,11|*
AI=12-4|5,11|*
AW=2-9|1,10,12|Liegt meist außerhalb der Hurrikanzone.
BB=12-5|6,11|*
BL=12-4|5,11|*
BQ=2-9|1,10,12|Gilt für Bonaire. Saba und St. Eustatius: Dezember bis April.
BS=12-4|5,11|*
BZ=12-4|5|*
CR=12-4|7-8,11|Karibikseite mit Puerto Viejo und Manzanillo: Februar, März, September und Oktober.
CU=12-4||*
CW=2-9|1,10,12|Liegt meist außerhalb der Hurrikanzone.
DM=12-4|5|*
DO=12-4|5,11|*
GD=12-5|6,11|*
GP=12-4|5,11|*
GT=11-4|10|
HN=12-4|5-8|Karibikinseln mit Roatán: März bis August.
HT=12-3||*
JM=12-4|5,11|*
KN=12-4|5,11|*
KY=12-4|5,11|*
LC=12-4|5,11|*
MF=12-4|5,11|*
MQ=12-4|5,11|*
MS=12-4|5,11|*
NI=12-4|11|
PA=12-4||Karibikseite mit Bocas del Toro: Februar, März, September und Oktober.
PR=12-4|5,11|*
SV=11-4|10|
SX=12-4|5,11|*
TC=12-4|5,11|*
TT=1-5|6,12|
VC=12-5|6,11|*
VG=12-4|5,11|*
VI=12-4|5,11|*
AR=3-4,10-11|1-2,5,9,12|Patagonien: November bis März. Iguazú und Nordwesten: April bis Oktober.
BO=5-10|4,11|Salar de Uyuni als Spiegel: Januar bis März.
BR=5-6,8-10|4,7,11|Amazonas und Pantanal: Juli bis Oktober. Nordosten: September bis Februar.
CL=11-3|4,10|Atacama: das ganze Jahr.
CO=12-3|6-8|
EC=6-9|5,10-12|Galápagos: das ganze Jahr, wärmstes Wasser von Januar bis Mai.
FK=11-2|3,10|
GF=8-11|2-3,7|
GY=8-11|2-3|
PE=5-9|4,10|Küste mit Lima: Dezember bis April.
PY=5-9|4,10|
SR=8-11|2-3|
UY=11-3|4,10|
VE=12-4|11|
AU=4-5,9-10|3,11|Norden mit Darwin und Cairns: Mai bis Oktober. Süden, Melbourne und Tasmanien: November bis März.
CC=9-12|1,8|
CK=5-10|4,11|
CX=7-10|6,11|
FJ=5-10|4,11|
FM=1-4|5,12|
GU=1-4|5,12|
KI=5-10|4,11|
MH=1-4|5,12|
MP=1-4|5,12|
NC=9-11|5-8,12|
NF=11-4|5,10|
NR=3-10|11|
NU=5-10|4,11|
NZ=12-3|4,10-11|Ski fahren: Juli bis September.
PF=5-10|4,11|
PG=5-10|4,11|
PW=1-4|5,12|
SB=5-10|4,11|
TK=5-10|4,11|
TO=5-10|4,11|
TV=5-10|4,11|
VU=5-10|4,11|
WF=5-10|4,11|
WS=5-10|4,11|
`.trim().split("\n").map(z => {
  const [, code, best, gut, notiz] = /^(..)=([^|]*)\|([^|]*)\|(.*)$/.exec(z), stufen = Array(12).fill(0);
  const setzen = (text, wert) => { for (const t of text.split(",").filter(Boolean)) { const [von, bis = von] = t.split("-").map(Number); for (let m = von; ; m = m % 12 + 1) { stufen[m - 1] = wert; if (m === bis) break; } } };
  setzen(gut, 1); setzen(best, 2);
  return [code, { stufen, notiz: notiz === "*" ? "Hurrikanzeit: Juni bis November, am stärksten von August bis Oktober." : notiz }];
}));

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONATE_KURZ = ["Jan.", "Feb.", "März", "April", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];

/** Monatsnummern 0 bis 11 als Text, auch über den Jahreswechsel: "Dezember bis April" oder "März und April, Oktober und November". */
function monateText(liste, namen = MONATE) {
  if (liste.length === 12) return "das ganze Jahr";
  const da = new Set(liste), teile = [];
  for (const m of liste) {
    if (da.has((m + 11) % 12)) continue;
    let ende = m, n = 1;
    while (da.has((ende + 1) % 12)) { ende = (ende + 1) % 12; n++; }
    teile.push(n === 1 ? namen[m] : `${namen[m]} ${n === 2 ? "und" : "bis"} ${namen[ende]}`);
  }
  return teile.length === 2 && !teile.some(t => t.includes(" und ")) ? teile.join(" und ") : teile.join(", ");
}

/** Beste Reisezeit für alle gewählten Länder zusammen. Es zählt je Monat das Land, in dem es am schlechtesten passt. */
function besteZeit(r) {
  const l = r.laender.filter(c => c in REISEZEIT);
  if (!l.length) return null;
  const stufen = MONATE.map((_, m) => Math.min(...l.map(c => REISEZEIT[c].stufen[m]))), hoch = Math.max(...stufen);
  return { stufen, monate: hoch ? stufen.flatMap((s, m) => (s === hoch ? [m] : [])) : [], kompromiss: hoch === 1, laender: l };
}
/** Der Monat, mit dem die App rechnet: der gewählte oder der erste der besten Zeit, der noch genug Vorlauf hat. */
function planMonat(r) {
  if (r.wunschmonat) return r.wunschmonat - 1;
  const b = besteZeit(r);
  if (!b || !b.monate.length) return null;
  const start = +tagPlus(heute(), 60).slice(5, 7) - 1;
  for (let i = 0; i < 12; i++) if (b.monate.includes((start + i) % 12)) return (start + i) % 12;
}
/** Vorschlag für den ersten Tag, wenn der Termin noch offen ist. */
function terminVorschlag(r) {
  const m = planMonat(r), frueh = tagPlus(heute(), 60);
  if (m === null) return tagPlus(heute(), 90);
  if (+frueh.slice(5, 7) - 1 === m) return frueh;
  const jahr = +frueh.slice(0, 4) + (m < +frueh.slice(5, 7) - 1 ? 1 : 0);
  return `${jahr}-${String(m + 1).padStart(2, "0")}-01`;
}
function offenerTermin(r, kurz) {
  const namen = kurz ? MONATE_KURZ : MONATE;
  if (r.wunschmonat) return `Geplant im ${MONATE[r.wunschmonat - 1]}`;
  const b = besteZeit(r);
  return b && b.monate.length ? `Beste Reisezeit: ${monateText(b.monate, namen)}` : "Termin offen";
}
/** Monate vor Ort, in denen mindestens ein Land außerhalb seiner guten Zeit liegt. */
function schwacheZeit(r) {
  const b = besteZeit(r);
  if (!b || !b.monate.length) return null;
  const m = r.hatDatum ? [...new Set([r.ankunft, tagPlus(r.ankunft, Math.floor(r.naechte / 2)), abreiseVorOrt(r)].map(t => +t.slice(5, 7) - 1))] : r.wunschmonat ? [r.wunschmonat - 1] : [];
  const schwach = m.filter(x => !b.stufen[x]);
  return schwach.length ? { monate: schwach, laender: b.laender.filter(c => schwach.some(x => !REISEZEIT[c].stufen[x])), besser: b.monate } : null;
}

// Reiseorte: Kürzel, Land, Gebiet, Breite, Länge, Interessen, empfohlene Nächte, Flughafen, Name, Kurztext, englischer Name für die Fotosuche
const ORTE = [
  ["na.windhoek", "NA", "haupt", -22.56, 17.08, "staedte kultur kulinarik", 1, 1, "Windhoek", "Ruhiger Startpunkt mit Restaurants und Geschäften.", "Windhoek"],
  ["na.sesriem", "NA", "haupt", -24.49, 15.8, "natur fotografie wandern", 2, 0, "Sesriem, Sossusvlei", "Rote Dünen und das Deadvlei im ersten Morgenlicht.", "Sesriem, Sossusvlei"],
  ["na.swakopmund", "NA", "haupt", -22.68, 14.53, "staedte kultur tiere kulinarik", 3, 0, "Swakopmund", "Küstenstadt, von der Umgebung starten Bootstouren zu Robben und Delfinen.", "Swakopmund"],
  ["na.twyfelfontein", "NA", "haupt", -20.59, 14.37, "natur kultur fotografie tiere", 2, 0, "Twyfelfontein, Damaraland", "Uralte Felsgravuren und die Chance auf Wüstenelefanten.", "Twyfelfontein, Damaraland"],
  ["na.okaukuejo", "NA", "haupt", -19.18, 15.92, "tiere natur fotografie", 3, 0, "Okaukuejo, Etosha", "Safari im eigenen Auto und ein nachts beleuchtetes Wasserloch.", "Okaukuejo, Etosha"],
  ["na.waterberg", "NA", "haupt", -20.51, 17.24, "wandern natur tiere", 2, 0, "Waterberg", "Tafelberg mit Wanderwegen und weitem Blick.", "Waterberg"],
  ["na.luederitz", "NA", "haupt", -26.65, 15.16, "kultur fotografie", 2, 0, "Lüderitz", "Hafenstadt neben der Geisterstadt Kolmannskuppe.", "Lüderitz"],
  ["na.fishriver", "NA", "haupt", -27.62, 17.71, "natur wandern fotografie", 2, 0, "Hobas, Fish River Canyon", "Blick in einen der größten Canyons der Welt.", "Hobas, Fish River Canyon"],
  ["na.mariental", "NA", "haupt", -24.62, 17.96, "natur tiere fotografie", 1, 0, "Mariental, Kalahari", "Rote Kalahari-Dünen als Zwischenstopp Richtung Süden.", "Mariental, Kalahari"],
  ["na.divundu", "NA", "haupt", -18.1, 21.55, "tiere natur", 3, 0, "Divundu, Kavango", "Grüne Flusslandschaft nahe den Popa-Fällen.", "Divundu, Kavango"],
  ["za.kapstadt", "ZA", "haupt", -33.92, 18.42, "staedte kultur kulinarik strand wandern", 4, 1, "Kapstadt", "Tafelberg, Strände und Restaurants in einer Stadt.", "Cape Town"],
  ["za.stellenbosch", "ZA", "haupt", -33.93, 18.86, "kulinarik kultur wellness", 2, 0, "Stellenbosch", "Weingüter zwischen Bergen, dazu eine alte Innenstadt.", "Stellenbosch"],
  ["za.hermanus", "ZA", "haupt", -34.42, 19.24, "tiere wandern strand", 2, 0, "Hermanus", "Wale vom Ufer aus, meist zwischen Juli und November.", "Hermanus"],
  ["za.oudtshoorn", "ZA", "haupt", -33.59, 22.2, "natur kultur", 1, 0, "Oudtshoorn", "Ausgangspunkt für die Tropfsteinhöhlen Cango Caves.", "Oudtshoorn"],
  ["za.knysna", "ZA", "haupt", -34.04, 23.05, "natur wandern strand", 2, 0, "Knysna", "Lagune und Wälder an der Garden Route.", "Knysna"],
  ["za.plettenberg", "ZA", "haupt", -34.05, 23.37, "strand natur tiere", 2, 0, "Plettenberg Bay", "Lange Strände, dazu die Halbinsel Robberg mit Robben.", "Plettenberg Bay"],
  ["za.addo", "ZA", "haupt", -33.54, 25.69, "tiere natur fotografie", 2, 0, "Addo", "Nationalpark mit großen Elefantenherden.", "Addo"],
  ["za.drakensberge", "ZA", "haupt", -28.69, 28.94, "wandern natur fotografie", 2, 0, "Royal Natal, Drakensberge", "Wandern vor der Felswand des Amphitheatre.", "Royal Natal, Drakensberg"],
  ["za.stlucia", "ZA", "haupt", -28.38, 32.41, "tiere natur strand", 2, 0, "St. Lucia", "Bootstouren zu Flusspferden und Krokodilen.", "St Lucia"],
  ["za.hazyview", "ZA", "haupt", -25.04, 31.13, "tiere natur fotografie", 3, 0, "Hazyview, Krüger-Park", "Basis für Safaris im Krüger-Nationalpark.", "Hazyview, Kruger"],
  ["za.johannesburg", "ZA", "haupt", -26.2, 28.05, "staedte kultur", 1, 1, "Johannesburg", "Internationales Drehkreuz und Start Richtung Krüger-Park.", "Johannesburg"],
  ["cr.alajuela", "CR", "haupt", 10.02, -84.21, "staedte kultur", 1, 1, "Alajuela", "Praktisch für die erste oder letzte Nacht, nah am Flughafen.", "Alajuela"],
  ["cr.fortuna", "CR", "haupt", 10.47, -84.64, "natur wandern wellness", 3, 0, "La Fortuna, Arenal", "Vulkanblick, Wanderwege und heiße Quellen.", "La Fortuna, Arenal"],
  ["cr.monteverde", "CR", "haupt", 10.31, -84.82, "natur wandern tiere", 2, 0, "Monteverde", "Nebelwald mit Hängebrücken und vielen Vögeln.", "Monteverde"],
  ["cr.bocatapada", "CR", "haupt", 10.68, -84.23, "tiere natur fotografie", 3, 0, "Boca Tapada", "Abgelegener Regenwald, stark für Vogelfotografie.", "Boca Tapada"],
  ["cr.sarapiqui", "CR", "haupt", 10.46, -84.01, "tiere natur fotografie", 2, 0, "Puerto Viejo de Sarapiquí", "Tieflandregenwald mit Faultieren und Pfeilgiftfröschen.", "Puerto Viejo de Sarapiquí"],
  ["cr.tortuguero", "CR", "tortuguero", 10.54, -83.5, "tiere natur", 2, 0, "Tortuguero", "Kanäle und Schildkrötenstrand, nur per Boot oder Flugzeug erreichbar.", "Tortuguero"],
  ["cr.puertoviejo", "CR", "haupt", 9.65, -82.75, "strand schnorcheln natur kulinarik", 4, 0, "Puerto Viejo, Manzanillo", "Karibikstrände, Dschungel bis ans Wasser, kreolische Küche.", "Puerto Viejo, Manzanillo"],
  ["cr.sangerardo", "CR", "haupt", 9.55, -83.8, "wandern tiere natur fotografie", 2, 0, "San Gerardo de Dota", "Kühles Bergtal, bekannt für den Quetzal.", "San Gerardo de Dota"],
  ["cr.uvita", "CR", "haupt", 9.16, -83.74, "strand tiere natur", 3, 0, "Uvita", "Strände an einem Meeresnationalpark mit Walsaison.", "Uvita"],
  ["cr.samara", "CR", "haupt", 9.88, -85.53, "strand wellness", 4, 0, "Sámara", "Ruhige Badebucht auf der Halbinsel Nicoya.", "Sámara"],
  ["cr.drake", "CR", "haupt", 8.69, -83.67, "tiere natur wandern schnorcheln", 3, 0, "Drake Bay, Corcovado", "Ausgangspunkt für geführte Touren im Corcovado-Park.", "Drake Bay, Corcovado"],
  ["th.bangkok", "TH", "festland", 13.75, 100.5, "staedte kultur kulinarik", 3, 1, "Bangkok", "Tempel, Märkte und Garküchen am Chao Phraya.", "Bangkok"],
  ["th.ayutthaya", "TH", "festland", 14.35, 100.57, "kultur fotografie", 1, 0, "Ayutthaya", "Ruinen der alten Königsstadt.", "Ayutthaya"],
  ["th.kanchanaburi", "TH", "festland", 14.02, 99.53, "natur kultur", 2, 0, "Kanchanaburi", "Brücke am Kwai und Wasserfälle im Umland.", "Kanchanaburi"],
  ["th.chiangmai", "TH", "festland", 18.79, 98.98, "kultur kulinarik natur wellness", 4, 0, "Chiang Mai", "Altstadt mit Tempeln, Kochkurse und Berge vor der Tür.", "Chiang Mai"],
  ["th.chiangrai", "TH", "festland", 19.91, 99.83, "kultur fotografie", 2, 0, "Chiang Rai", "Bekannt für den Weißen Tempel.", "Chiang Rai"],
  ["th.khaosok", "TH", "festland", 8.91, 98.53, "natur wandern tiere", 3, 0, "Khao Sok", "Regenwald, Karstfelsen und ein großer Stausee.", "Khao Sok"],
  ["th.aonang", "TH", "festland", 8.03, 98.82, "strand schnorcheln natur", 3, 0, "Ao Nang, Krabi", "Kalkfelsen am Meer und Bootstouren zu den Inseln.", "Ao Nang, Krabi"],
  ["th.phuket", "TH", "festland", 7.88, 98.39, "strand kulinarik schnorcheln", 3, 1, "Phuket", "Viele Strände und eine schöne Altstadt.", "Phuket"],
  ["th.kohlanta", "TH", "lanta", 7.62, 99.04, "strand natur", 4, 0, "Koh Lanta", "Lange, ruhige Strände.", "Ko Lanta"],
  ["th.kohsamui", "TH", "samui", 9.51, 100.01, "strand wellness kulinarik", 4, 0, "Koh Samui", "Palmenstrände und große Auswahl an Unterkünften.", "Ko Samui"],
  ["th.kohtao", "TH", "tao", 10.1, 99.84, "schnorcheln strand", 3, 0, "Koh Tao", "Kleine Insel mit vielen Schnorchelbuchten.", "Ko Tao"],
  ["my.kualalumpur", "MY", "west", 3.14, 101.69, "staedte kulinarik kultur", 3, 1, "Kuala Lumpur", "Petronas-Türme, Garküchen und Tempel.", "Kuala Lumpur"],
  ["my.melaka", "MY", "west", 2.19, 102.25, "kultur kulinarik", 2, 0, "Melaka", "Alte Handelsstadt mit Nyonya-Küche.", "Melaka"],
  ["my.georgetown", "MY", "west", 5.41, 100.33, "kultur kulinarik staedte", 3, 0, "George Town, Penang", "Welterbe-Altstadt und berühmtes Straßenessen.", "George Town, Penang"],
  ["my.cameron", "MY", "west", 4.47, 101.38, "wandern natur kulinarik", 2, 0, "Cameron Highlands", "Teeplantagen und kühle Bergluft.", "Cameron Highlands"],
  ["my.tamannegara", "MY", "west", 4.39, 102.4, "natur wandern tiere", 2, 0, "Kuala Tahan, Taman Negara", "Sehr alter Regenwald mit Flussfahrten.", "Kuala Tahan, Taman Negara"],
  ["my.langkawi", "MY", "langkawi", 6.35, 99.8, "strand natur wellness", 4, 0, "Langkawi", "Strände, Mangroven und eine Seilbahn mit Fernblick.", "Langkawi"],
  ["my.perhentian", "MY", "perhentian", 5.91, 102.73, "schnorcheln strand", 4, 0, "Perhentian-Inseln", "Klares Wasser zum Schnorcheln, Saison etwa März bis Oktober.", "Perhentian Islands"],
  ["my.kotakinabalu", "MY", "sabah", 5.98, 116.07, "staedte strand kulinarik", 2, 1, "Kota Kinabalu", "Tor nach Sabah mit Inseln vor der Küste.", "Kota Kinabalu"],
  ["my.sepilok", "MY", "sabah", 5.86, 117.95, "tiere natur", 1, 0, "Sepilok, Sandakan", "Auffangstation für Orang-Utans.", "Sepilok, Sandakan"],
  ["my.sukau", "MY", "sabah", 5.51, 118.28, "tiere fotografie natur", 3, 0, "Sukau, Kinabatangan", "Flusssafari mit Nasenaffen und Nashornvögeln.", "Sukau, Kinabatangan"],
  ["my.danum", "MY", "sabah", 4.96, 117.8, "tiere natur wandern", 3, 0, "Danum Valley", "Ursprünglicher Regenwald, nur mit fester Buchung.", "Danum Valley"],
  ["my.kuching", "MY", "sarawak", 1.56, 110.34, "staedte kultur natur kulinarik", 3, 0, "Kuching", "Entspannte Flussstadt mit Nationalparks in der Nähe.", "Kuching"],
  ["my.mulu", "MY", "mulu", 4.05, 114.81, "natur wandern", 3, 0, "Gunung Mulu", "Riesige Höhlen, Anreise üblicherweise per Flugzeug.", "Gunung Mulu"],
  ["vn.hanoi", "VN", "festland", 21.03, 105.85, "staedte kultur kulinarik", 3, 1, "Hanoi", "Altstadtgassen, Seen und Straßenküchen.", "Hanoi"],
  ["vn.catba", "VN", "festland", 20.73, 107.05, "natur fotografie", 2, 0, "Cat Ba, Ha-Long-Bucht", "Bootstouren zwischen Kalkfelsen.", "Cat Ba, Ha Long Bay"],
  ["vn.ninhbinh", "VN", "festland", 20.25, 105.97, "natur kultur fotografie", 2, 0, "Ninh Binh", "Ruderboote zwischen Karstbergen und Reisfeldern.", "Ninh Binh"],
  ["vn.sapa", "VN", "festland", 22.34, 103.84, "wandern kultur natur", 3, 0, "Sa Pa", "Wanderungen durch Reisterrassen.", "Sa Pa"],
  ["vn.phongnha", "VN", "festland", 17.61, 106.31, "natur wandern", 3, 0, "Phong Nha", "Nationalpark mit großen Höhlen.", "Phong Nha"],
  ["vn.hue", "VN", "festland", 16.46, 107.59, "kultur kulinarik", 2, 0, "Hue", "Kaiserstadt am Parfümfluss.", "Hue"],
  ["vn.hoian", "VN", "festland", 15.88, 108.33, "kultur kulinarik strand", 4, 0, "Hoi An", "Laternenaltstadt mit Strand in der Nähe.", "Hoi An"],
  ["vn.dalat", "VN", "festland", 11.94, 108.44, "natur wandern", 2, 0, "Da Lat", "Kühles Hochland mit Wasserfällen.", "Da Lat"],
  ["vn.saigon", "VN", "festland", 10.78, 106.7, "staedte kultur kulinarik", 2, 1, "Ho-Chi-Minh-Stadt", "Quirlige Metropole im Süden.", "Ho Chi Minh City"],
  ["vn.cantho", "VN", "festland", 10.03, 105.78, "kultur kulinarik", 2, 0, "Can Tho", "Schwimmende Märkte im Mekongdelta.", "Can Tho"],
  ["vn.phuquoc", "VN", "phuquoc", 10.22, 103.96, "strand schnorcheln wellness", 5, 0, "Phu Quoc", "Badeinsel für einen ruhigen Abschluss.", "Phu Quoc"],
  ["lk.negombo", "LK", "haupt", 7.21, 79.84, "strand kulinarik", 1, 1, "Negombo", "Fischerort nah am Flughafen, gut zum Ankommen.", "Negombo"],
  ["lk.sigiriya", "LK", "haupt", 7.96, 80.76, "kultur wandern fotografie", 3, 0, "Sigiriya", "Felsenfestung und Ruinenstädte in der Umgebung.", "Sigiriya"],
  ["lk.kandy", "LK", "haupt", 7.29, 80.64, "kultur staedte", 2, 0, "Kandy", "Zahntempel und See im Bergland.", "Kandy"],
  ["lk.nuwaraeliya", "LK", "haupt", 6.97, 80.77, "natur wandern", 2, 0, "Nuwara Eliya", "Teeplantagen und kühles Hochland.", "Nuwara Eliya"],
  ["lk.ella", "LK", "haupt", 6.87, 81.05, "wandern natur fotografie", 3, 0, "Ella", "Leichte Wanderungen und eine schöne Bahnstrecke.", "Ella"],
  ["lk.tissamaharama", "LK", "haupt", 6.28, 81.29, "tiere natur fotografie", 2, 0, "Tissamaharama, Yala", "Safaris im Yala-Nationalpark, bekannt für Leoparden.", "Tissamaharama, Yala"],
  ["lk.mirissa", "LK", "haupt", 5.95, 80.46, "strand tiere", 3, 0, "Mirissa", "Badebucht und Walbeobachtung, meist November bis April.", "Mirissa"],
  ["lk.galle", "LK", "haupt", 6.03, 80.22, "kultur kulinarik strand", 2, 0, "Galle", "Koloniale Festungsstadt am Meer.", "Galle"],
  ["lk.trincomalee", "LK", "haupt", 8.57, 81.23, "strand schnorcheln tiere", 4, 0, "Trincomalee", "Ostküste mit Strand und Schnorcheln vor Pigeon Island.", "Trincomalee"],
  ["sc.beauvallon", "SC", "mahe", -4.62, 55.43, "strand kulinarik wandern", 4, 1, "Beau Vallon, Mahé", "Langer Badestrand, Wanderwege und Restaurants in der Nähe.", "Beau Vallon, Mahé"],
  ["sc.takamaka", "SC", "mahe", -4.78, 55.51, "strand natur", 4, 0, "Anse Takamaka, Mahé", "Ruhiger Süden mit fast leeren Buchten.", "Anse Takamaka, Mahé"],
  ["sc.praslin", "SC", "praslin", -4.31, 55.75, "strand natur schnorcheln", 5, 0, "Anse Volbert, Praslin", "Flacher Badestrand und der Palmenwald Vallée de Mai.", "Anse Volbert, Praslin"],
  ["sc.ladigue", "SC", "ladigue", -4.36, 55.83, "strand fotografie schnorcheln", 4, 0, "La Digue", "Fahrradinsel mit Granitfelsen am Strand.", "La Digue"],
  ["sc.silhouette", "SC", "silhouette", -4.48, 55.25, "natur wandern schnorcheln", 2, 0, "Silhouette", "Bergige, kaum bebaute Insel.", "Silhouette"],
  ["mu.bluebay", "MU", "haupt", -20.44, 57.71, "schnorcheln strand", 3, 1, "Blue Bay, Mahébourg", "Meerespark zum Schnorcheln, nah am Flughafen.", "Blue Bay, Mahébourg"],
  ["mu.grandbaie", "MU", "haupt", -20.01, 57.58, "strand kulinarik schnorcheln", 4, 0, "Grand Baie", "Belebter Norden mit Stränden und Restaurants.", "Grand Baie"],
  ["mu.belmare", "MU", "haupt", -20.19, 57.77, "strand wellness", 4, 0, "Belle Mare", "Langer, heller Strand an der Ostküste.", "Belle Mare"],
  ["mu.lemorne", "MU", "haupt", -20.45, 57.32, "strand wandern schnorcheln", 4, 0, "Le Morne", "Strand unter dem Welterbe-Berg.", "Le Morne"],
  ["mu.tamarin", "MU", "haupt", -20.33, 57.37, "natur tiere wandern strand", 3, 0, "Tamarin, Black River", "Delfintouren und Wege im Nationalpark.", "Tamarin, Black River"],
  ["mu.chamarel", "MU", "haupt", -20.43, 57.39, "natur kulinarik", 1, 0, "Chamarel", "Farbige Erde, Wasserfall und Rum.", "Chamarel"],
  ["mu.portlouis", "MU", "haupt", -20.16, 57.5, "staedte kultur kulinarik", 1, 0, "Port Louis", "Hauptstadt mit Markthalle und Museen.", "Port Louis"],
  ["jp.tokio", "JP", "haupt", 35.68, 139.69, "staedte kulinarik kultur", 4, 1, "Tokio", "Riesige Stadt mit alten Vierteln und bestem Essen.", "Tokyo"],
  ["jp.nikko", "JP", "haupt", 36.75, 139.6, "kultur natur wandern", 2, 0, "Nikko", "Prächtige Schreine im Zedernwald.", "Nikko"],
  ["jp.hakone", "JP", "haupt", 35.23, 139.11, "wellness natur fotografie", 2, 0, "Hakone", "Heiße Quellen, bei klarer Sicht mit Fuji-Blick.", "Hakone"],
  ["jp.takayama", "JP", "haupt", 36.14, 137.25, "kultur kulinarik", 2, 0, "Takayama", "Alte Holzhäuser in den Bergen.", "Takayama"],
  ["jp.kanazawa", "JP", "haupt", 36.56, 136.66, "kultur kulinarik", 2, 0, "Kanazawa", "Berühmter Garten, Samurai-Viertel und Fischmarkt.", "Kanazawa"],
  ["jp.kyoto", "JP", "haupt", 35.01, 135.77, "kultur kulinarik fotografie", 4, 0, "Kyoto", "Tempel, Gärten und Teehäuser.", "Kyoto"],
  ["jp.nara", "JP", "haupt", 34.69, 135.8, "kultur tiere", 1, 0, "Nara", "Großer Buddha und zahme Hirsche im Park.", "Nara"],
  ["jp.osaka", "JP", "haupt", 34.69, 135.5, "kulinarik staedte", 2, 1, "Osaka", "Straßenessen und Nachtleben.", "Osaka"],
  ["jp.koyasan", "JP", "haupt", 34.21, 135.58, "kultur wellness", 1, 0, "Koyasan", "Übernachten im Tempel.", "Koyasan"],
  ["jp.hiroshima", "JP", "haupt", 34.39, 132.46, "kultur staedte", 2, 0, "Hiroshima", "Friedenspark und Ausflug nach Miyajima.", "Hiroshima"],
  ["jp.naha", "JP", "okinawa", 26.21, 127.68, "strand schnorcheln kulinarik", 4, 0, "Naha, Okinawa", "Subtropische Inseln mit Korallenriffen.", "Naha, Okinawa"],
  ["pt.lissabon", "PT", "haupt", 38.72, -9.14, "staedte kultur kulinarik", 3, 1, "Lissabon", "Hügel, Aussichtspunkte und Fado.", "Lisbon"],
  ["pt.sintra", "PT", "haupt", 38.8, -9.38, "kultur natur", 1, 0, "Sintra", "Paläste im grünen Bergland.", "Sintra"],
  ["pt.coimbra", "PT", "haupt", 40.21, -8.43, "kultur staedte", 1, 0, "Coimbra", "Alte Universitätsstadt.", "Coimbra"],
  ["pt.porto", "PT", "haupt", 41.15, -8.61, "staedte kulinarik kultur", 3, 1, "Porto", "Altstadt am Douro und Portweinkeller.", "Porto"],
  ["pt.pinhao", "PT", "haupt", 41.19, -7.55, "kulinarik natur fotografie", 2, 0, "Pinhão, Douro-Tal", "Weinterrassen am Fluss.", "Pinhão, Douro Valley"],
  ["pt.evora", "PT", "haupt", 38.57, -7.91, "kultur kulinarik", 2, 0, "Évora", "Römischer Tempel und Küche des Alentejo.", "Évora"],
  ["pt.milfontes", "PT", "haupt", 37.72, -8.78, "strand wandern", 2, 0, "Vila Nova de Milfontes", "Wilde Atlantikküste mit Fernwanderweg.", "Vila Nova de Milfontes"],
  ["pt.lagos", "PT", "haupt", 37.1, -8.67, "strand wandern fotografie", 4, 0, "Lagos, Algarve", "Felsbuchten und Klippenwege.", "Lagos, Algarve"],
  ["pt.tavira", "PT", "haupt", 37.13, -7.65, "strand kultur kulinarik", 3, 0, "Tavira, Algarve", "Ruhige Altstadt mit Inselstränden davor.", "Tavira, Algarve"],
  ["pt.funchal", "PT", "madeira", 32.65, -16.91, "wandern natur kulinarik", 5, 0, "Funchal, Madeira", "Levada-Wanderungen und mildes Klima.", "Funchal, Madeira"],
  ["pt.pontadelgada", "PT", "azoren", 37.74, -25.67, "natur wandern tiere wellness", 5, 0, "Ponta Delgada, Azoren", "Kraterseen, heiße Quellen und Waltouren.", "Ponta Delgada, Azores"],
  ["nz.auckland", "NZ", "nord", -36.85, 174.76, "staedte kulinarik", 2, 1, "Auckland", "Hafenstadt zum Ankommen.", "Auckland"],
  ["nz.paihia", "NZ", "nord", -35.28, 174.09, "strand kultur tiere", 3, 0, "Paihia, Bay of Islands", "Bootstouren zwischen Inseln und Maori-Geschichte.", "Paihia, Bay of Islands"],
  ["nz.hahei", "NZ", "nord", -36.84, 175.8, "strand wandern", 2, 0, "Hahei, Coromandel", "Küstenwege und der Hot Water Beach in der Nähe.", "Hahei, Coromandel"],
  ["nz.rotorua", "NZ", "nord", -38.14, 176.25, "natur wellness kultur", 2, 0, "Rotorua", "Geysire, Thermalbäder und Maori-Kultur.", "Rotorua"],
  ["nz.tongariro", "NZ", "nord", -39.2, 175.54, "wandern natur", 2, 0, "Whakapapa, Tongariro", "Vulkanlandschaft mit bekannter Tageswanderung.", "Whakapapa, Tongariro"],
  ["nz.wellington", "NZ", "nord", -41.29, 174.78, "staedte kultur kulinarik", 2, 0, "Wellington", "Hauptstadt mit Museum Te Papa und Fähre zur Südinsel.", "Wellington"],
  ["nz.marahau", "NZ", "sued", -41.0, 173.01, "wandern strand natur", 3, 0, "Marahau, Abel Tasman", "Küstenwanderung mit goldenen Buchten.", "Marahau, Abel Tasman"],
  ["nz.kaikoura", "NZ", "sued", -42.4, 173.68, "tiere natur", 2, 0, "Kaikoura", "Wale und Delfine vor der Küste.", "Kaikōura"],
  ["nz.christchurch", "NZ", "sued", -43.53, 172.64, "staedte kultur", 1, 1, "Christchurch", "Start oder Ende auf der Südinsel.", "Christchurch"],
  ["nz.franzjosef", "NZ", "sued", -43.39, 170.18, "natur wandern", 2, 0, "Franz Josef", "Gletschertal und Regenwald an der Westküste.", "Franz Josef"],
  ["nz.mountcook", "NZ", "sued", -43.74, 170.1, "wandern natur fotografie", 2, 0, "Aoraki, Mount Cook", "Wege vor dem höchsten Berg des Landes.", "Aoraki, Mount Cook"],
  ["nz.queenstown", "NZ", "sued", -45.03, 168.66, "natur wandern kulinarik", 3, 0, "Queenstown", "Seenlandschaft und viele Aktivitäten.", "Queenstown"],
  ["nz.teanau", "NZ", "sued", -45.41, 167.72, "natur wandern fotografie", 2, 0, "Te Anau, Fiordland", "Ausgangspunkt für den Milford Sound.", "Te Anau, Fiordland"],
].map(([id, land, gebiet, breite, laenge, interessen, naechte, tor, name, text, suche]) =>
  ({ id, land, gebiet, breite, laenge, interessen: interessen.split(" "), naechte, tor: !!tor, name, text, suche }));

// Strecken mit Bergen, Seen oder Pisten, in halben Stunden
const UMWEGE = {"cr.fortuna+cr.monteverde": 7, "cr.bocatapada+cr.fortuna": 5, "cr.bocatapada+cr.sarapiqui": 5, "my.cameron+my.tamannegara": 8, "my.kotakinabalu+my.sepilok": 12, "my.kotakinabalu+my.sukau": 14, "my.danum+my.kotakinabalu": 18, "my.danum+my.sukau": 8, "my.danum+my.sepilok": 10, "my.sepilok+my.sukau": 4, "lk.ella+lk.nuwaraeliya": 4, "nz.franzjosef+nz.mountcook": 11, "nz.franzjosef+nz.queenstown": 9, "nz.queenstown+nz.teanau": 5};
// Übliche Reisegeschwindigkeit in km/h
const TEMPO = {NA: 70, ZA: 80, CR: 40, TH: 70, MY: 70, VN: 50, LK: 40, SC: 30, MU: 40, JP: 80, PT: 100, NZ: 70};

// Richtwerte je Land: Essen, Übernachtung (EUR, Auslandspauschalen des BMF 2026), Luftlinie ab Frankfurt in km
const RICHTWERTE = Object.fromEntries(`
AD 45 135 1000; AE 81 169 4850; AF 63 139 5100; AG 66 203 7150; AI 52 99 7150; AL 33 116 1300; AM 29 107 3000; AO 40 220 6550
AR 42 119 11500; AT 50 117 600; AU 57 173 16450; AW 58 167 8150; AZ 44 88 3350; BA 32 109 1000; BB 54 206 7350; BD 46 189 7450
BE 59 141 300; BF 39 220 4300; BG 38 109 1400; BH 48 153 4450; BI 58 102 6300; BJ 40 168 4850; BL 53 105 7150; BM 52 99 6200
BN 45 110 10750; BO 46 108 10500; BQ 58 167 8050; BR 46 88 9150; BS 63 139 7600; BT 27 176 7100; BW 40 105 8500; BY 21 148 1350
BZ 63 139 9050; CA 54 214 6000; CC 57 173 10900; CD 65 220 6100; CF 53 210 5150; CG 53 215 6050; CH 70 195 350; CI 60 171 4950
CK 58 148 16650; CL 44 154 12100; CM 56 220 5150; CN 48 142 7800; CO 34 123 9100; CR 60 127 9350; CU 51 170 8100; CV 38 90 4850
CW 58 167 8100; CX 57 173 11400; CY 42 125 2600; CZ 32 77 400; DE 45 110 450; DJ 77 220 5300; DK 75 183 700; DM 66 203 7300
DO 50 167 7650; DZ 47 120 1550; EC 27 103 9800; EE 39 125 1450; EG 50 112 2900; ER 46 78 4750; ES 34 103 1450; ET 44 159 5350
FI 54 171 1550; FJ 32 183 16350; FK 52 99 12950; FM 41 140 13050; FO 75 183 1650; FR 53 105 450; GA 64 220 5500; GB 52 99 650
GD 66 203 7600; GE 45 87 2900; GF 53 105 7550; GG 52 99 800; GH 46 203 5000; GI 52 99 1900; GL 75 183 3800; GM 40 161 4650
GN 59 140 4950; GP 53 105 7250; GQ 42 166 5400; GR 36 150 1800; GT 46 124 9400; GU 59 182 11750; GW 32 113 4800; GY 66 203 7800
HK 83 209 9150; HN 57 198 9200; HR 46 191 700; HT 63 139 7800; HU 32 85 800; ID 45 179 11150; IE 64 164 1100; IL 59 220 3000
IM 52 99 1000; IN 22 80 6100; IQ 63 139 3450; IR 33 196 3750; IS 62 187 2400; IT 42 150 950; JE 52 99 750; JM 39 171 8150
JO 57 134 3000; JP 33 141 9350; KE 48 217 6300; KG 35 80 4950; KH 42 108 9450; KI 63 139 14100; KM 63 139 7650; KN 66 203 7200
KP 63 139 8350; KR 39 130 8550; KW 63 220 4000; KY 52 99 8350; KZ 33 108 5100; LA 35 71 8750; LB 69 146 2850; LC 66 203 7350
LI 57 220 350; LK 36 112 8100; LR 65 173 5200; LS 28 104 9000; LT 48 124 1250; LU 63 139 200; LV 46 119 1300; LY 63 139 1950
MA 41 87 2200; MC 52 187 700; MD 26 73 1550; ME 32 85 1200; MF 53 105 7200; MG 33 116 8550; MH 45 112 13450; MK 27 89 1350
ML 42 141 4450; MM 23 103 8150; MN 23 92 6600; MO 48 142 9150; MP 59 182 11650; MQ 53 105 7300; MR 35 86 4150; MS 52 99 7250
MT 59 191 1650; MU 44 172 9150; MV 70 200 7900; MW 41 109 7550; MX 40 220 9550; MY 36 86 9950; MZ 51 208 8800; NA 28 146 8100
NC 53 105 16400; NE 42 131 4100; NF 57 173 17100; NG 52 202 4550; NI 46 105 9300; NL 58 167 350; NO 75 139 1100; NP 33 125 6750
NR 63 139 14150; NU 58 148 16550; NZ 58 148 18550; OM 64 141 5200; PA 41 82 9100; PE 52 128 10700; PF 53 105 15900; PG 59 159 14100
PH 41 140 10300; PK 41 199 5450; PL 34 124 900; PM 53 105 4650; PR 59 182 7350; PS 63 139 3000; PT 32 111 1900; PW 51 193 11800
PY 39 124 10600; QA 81 128 4600; RE 53 105 9150; RO 38 103 1450; RS 27 97 1050; RU 28 133 2050; RW 44 117 6150; SA 56 181 4300
SB 63 139 14800; SC 63 139 7550; SD 63 139 4400; SE 66 140 1200; SG 71 220 10250; SH 52 99 7450; SI 38 126 600; SK 33 121 650
SL 57 145 5050; SM 34 79 750; SN 48 160 4600; SO 63 139 6350; SR 66 203 7650; SS 51 159 5450; ST 36 147 5550; SV 65 161 9400
SX 58 167 7200; SY 63 139 2900; SZ 63 139 8800; TC 52 99 7450; TD 42 155 4250; TG 36 144 4950; TH 36 114 9000; TJ 27 85 4800
TK 58 148 15450; TL 63 139 12650; TM 28 135 4100; TN 40 144 1450; TO 29 102 16800; TR 24 107 2200; TT 66 203 7700; TV 63 139 15300
TW 51 174 9400; TZ 44 97 6800; UA 33 180 1550; UG 45 207 6000; US 59 182 6550; UY 40 113 11400; UZ 32 133 4700; VA 48 150 950
VC 66 203 7450; VE 51 178 8100; VG 52 99 7250; VI 59 182 7300; VN 36 111 8750; VU 63 139 16000; WF 53 105 15900; WS 39 105 16000
XK 24 71 1250; YE 63 139 5000; YT 53 105 7850; ZA 29 109 8650; ZM 38 105 7550; ZW 63 198 7850
`.trim().split(/[;\n]/).map(z => { const [c, e, b, k] = z.trim().split(" "); return [c, { essen: +e, bett: +b, km: +k }]; }));
// Tagesmiete laut Preisvergleich, Dezember 2026
const MIETWAGEN = {NA: 61, ZA: 32, CR: 45, TH: 27, MY: 32, LK: 40, SC: 54, MU: 25, JP: 48, PT: 25, NZ: 40};

const LINKSVERKEHR = new Set("AG AI AU BB BD BM BN BS BT BW CC CK CX CY DM FJ FK GB GD GG GY HK ID IE IM IN JE JM JP KE KI KN KY LC LK LS MO MS MT MU MV MW MY MZ NA NF NP NR NU NZ PG PK SB SC SG SH SR SZ TC TH TK TL TO TT TV TZ UG VC VG VI WS ZA ZM ZW".split(" "));
// Reiseziele, die kein eigenes Land sind
const SUCHWOERTER = {"bali": "ID", "lombok": "ID", "sumatra": "ID", "java": "ID", "sulawesi": "ID", "borneo": "MY", "sabah": "MY", "sarawak": "MY", "langkawi": "MY", "hawaii": "US", "alaska": "US", "florida": "US", "england": "GB", "schottland": "GB", "scotland": "GB", "wales": "GB", "nordirland": "GB", "sansibar": "TZ", "zanzibar": "TZ", "tobago": "TT", "madeira": "PT", "azoren": "PT", "azores": "PT", "algarve": "PT", "kanaren": "ES", "canary": "ES", "mallorca": "ES", "teneriffa": "ES", "tenerife": "ES", "ibiza": "ES", "kreta": "GR", "crete": "GR", "rhodos": "GR", "rhodes": "GR", "korfu": "GR", "sizilien": "IT", "sicily": "IT", "sardinien": "IT", "sardinia": "IT", "korsika": "FR", "corsica": "FR", "dubai": "AE", "abu dhabi": "AE", "tasmanien": "AU", "tasmania": "AU", "galapagos": "EC", "phuket": "TH", "koh samui": "TH", "tahiti": "PF", "bora bora": "PF", "marie-galante": "GP", "les saintes": "GP"};

// Zeichnungen, solange kein Foto geladen ist
const ZEICHNUNG = {
  wueste: `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" viewBox="0 0 900 600" width="900" height="600" style="display:block"><defs><linearGradient id="gwueste" x2="0" y2="1"><stop stop-color="#f7b267"/><stop offset="1" stop-color="#fde2b0"/></linearGradient></defs><rect width="900" height="600" fill="url(#gwueste)"/><circle cx="630.0" cy="180.0" r="78.0" fill="#fff4d6"/><path transform="translate(0 0)" d="M0 600L0.0 288.0C90.0 288.0 90.0 240.0 180.0 240.0C270.0 240.0 270.0 270.0 360.0 270.0C450.0 270.0 450.0 204.0 540.0 204.0C630.0 204.0 630.0 252.0 720.0 252.0C810.0 252.0 810.0 228.0 900.0 228.0L900 600Z" fill="#e58a4e"/><path transform="translate(0 0)" d="M0 600L0.0 420.0C90.0 420.0 90.0 312.0 180.0 312.0C270.0 312.0 270.0 228.0 360.0 228.0C450.0 228.0 450.0 360.0 540.0 360.0C630.0 360.0 630.0 396.0 720.0 396.0C810.0 396.0 810.0 336.0 900.0 336.0L900 600Z" fill="#cf5f33"/><path transform="translate(0 0)" d="M0 600L0.0 360.0C90.0 360.0 90.0 444.0 180.0 444.0C270.0 444.0 270.0 480.0 360.0 480.0C450.0 480.0 450.0 384.0 540.0 384.0C630.0 384.0 630.0 324.0 720.0 324.0C810.0 324.0 810.0 420.0 900.0 420.0L900 600Z" fill="#a53f24"/><path transform="translate(0 0)" d="M0 600L0.0 540.0C90.0 540.0 90.0 504.0 180.0 504.0C270.0 504.0 270.0 444.0 360.0 444.0C450.0 444.0 450.0 516.0 540.0 516.0C630.0 516.0 630.0 552.0 720.0 552.0C810.0 552.0 810.0 528.0 900.0 528.0L900 600Z" fill="#6d2719"/><rect x="175.32" y="381.0" width="9.36" height="132.6" fill="#6d2719"/><ellipse cx="180.0" cy="373.2" rx="85.8" ry="21.8" fill="#6d2719"/><ellipse cx="201.84" cy="354.48" rx="53.0" ry="15.6" fill="#6d2719"/><rect x="302.94" y="433.5" width="6.1" height="86.7" fill="#6d2719"/><ellipse cx="306.0" cy="428.4" rx="56.1" ry="14.3" fill="#6d2719"/><ellipse cx="320.3" cy="416.2" rx="34.7" ry="10.2" fill="#6d2719"/></svg>`,
  meer: `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" viewBox="0 0 900 600" width="900" height="600" style="display:block"><defs><linearGradient id="gmeer" x2="0" y2="1"><stop stop-color="#2f9fae"/><stop offset="1" stop-color="#d9f0e4"/></linearGradient></defs><rect width="900" height="600" fill="url(#gmeer)"/><circle cx="252.0" cy="162.0" r="66.0" fill="#fff6d8"/><path transform="translate(0 0)" d="M0 600L0.0 336.0C90.0 336.0 90.0 288.0 180.0 288.0C270.0 288.0 270.0 318.0 360.0 318.0C450.0 318.0 450.0 348.0 540.0 348.0C630.0 348.0 630.0 360.0 720.0 360.0C810.0 360.0 810.0 360.0 900.0 360.0L900 600Z" fill="#5aa99f"/><path transform="translate(0 0)" d="M0 600L0.0 372.0C90.0 372.0 90.0 372.0 180.0 372.0C270.0 372.0 270.0 372.0 360.0 372.0C450.0 372.0 450.0 372.0 540.0 372.0C630.0 372.0 630.0 372.0 720.0 372.0C810.0 372.0 810.0 372.0 900.0 372.0L900 600Z" fill="#1f8c9a"/><path transform="translate(0 0)" d="M0 600L0.0 456.0C90.0 456.0 90.0 456.0 180.0 456.0C270.0 456.0 270.0 456.0 360.0 456.0C450.0 456.0 450.0 456.0 540.0 456.0C630.0 456.0 630.0 456.0 720.0 456.0C810.0 456.0 810.0 456.0 900.0 456.0L900 600Z" fill="#0f6b7c"/><path transform="translate(0 0)" d="M0 600L0.0 576.0C90.0 576.0 90.0 570.0 180.0 570.0C270.0 570.0 270.0 546.0 360.0 546.0C450.0 546.0 450.0 522.0 540.0 522.0C630.0 522.0 630.0 492.0 720.0 492.0C810.0 492.0 810.0 468.0 900.0 468.0L900 600Z" fill="#f1d49a"/><path d="M720.0 516.0Q725.52 350.4 670.32 240.0L684.12 240.0Q747.6 364.2 744.84 516.0Z" fill="#4b3a2a"/><path d="M677.22 240.0Q593.73 211.02 525.4 267.6Q593.73 244.1 677.22 240.0Z" fill="#14532f"/><path d="M677.22 240.0Q613.5 162.4 561.3 179.28Q613.5 195.6 677.22 240.0Z" fill="#14532f"/><path d="M677.22 240.0Q669.63 144.2 663.4 146.16Q669.63 177.3 677.22 240.0Z" fill="#14532f"/><path d="M677.22 240.0Q725.8 159.4 765.5 173.76Q725.8 192.5 677.22 240.0Z" fill="#14532f"/><path d="M677.22 240.0Q750.1 208.0 809.7 262.08Q750.1 241.1 677.22 240.0Z" fill="#14532f"/><path d="M677.22 240.0Q631.7 247.5 594.4 333.8Q631.7 280.6 677.22 240.0Z" fill="#14532f"/><path d="M677.22 240.0Q710.6 247.5 737.94 333.8Q710.6 280.6 677.22 240.0Z" fill="#14532f"/></svg>`,
  berge: `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" viewBox="0 0 900 600" width="900" height="600" style="display:block"><defs><linearGradient id="gberge" x2="0" y2="1"><stop stop-color="#7fb4c9"/><stop offset="1" stop-color="#f6dcc3"/></linearGradient></defs><rect width="900" height="600" fill="url(#gberge)"/><circle cx="216.0" cy="168.0" r="60.0" fill="#fff3dc"/><path transform="translate(0 0)" d="M0 600L0.0 300.0C90.0 300.0 90.0 168.0 180.0 168.0C270.0 168.0 270.0 270.0 360.0 270.0C450.0 270.0 450.0 120.0 540.0 120.0C630.0 120.0 630.0 240.0 720.0 240.0C810.0 240.0 810.0 192.0 900.0 192.0L900 600Z" fill="#8aa8b5"/><path transform="translate(0 0)" d="M0 600L0.0 348.0C90.0 348.0 90.0 300.0 180.0 300.0C270.0 300.0 270.0 204.0 360.0 204.0C450.0 204.0 450.0 324.0 540.0 324.0C630.0 324.0 630.0 252.0 720.0 252.0C810.0 252.0 810.0 312.0 900.0 312.0L900 600Z" fill="#4f7f8c"/><path transform="translate(0 0)" d="M0 600L0.0 420.0C90.0 420.0 90.0 360.0 180.0 360.0C270.0 360.0 270.0 408.0 360.0 408.0C450.0 408.0 450.0 336.0 540.0 336.0C630.0 336.0 630.0 420.0 720.0 420.0C810.0 420.0 810.0 384.0 900.0 384.0L900 600Z" fill="#235a62"/><path transform="translate(0 0)" d="M0 600L0.0 504.0C90.0 504.0 90.0 528.0 180.0 528.0C270.0 528.0 270.0 480.0 360.0 480.0C450.0 480.0 450.0 516.0 540.0 516.0C630.0 516.0 630.0 468.0 720.0 468.0C810.0 468.0 810.0 528.0 900.0 528.0L900 600Z" fill="#0d3a40"/><path d="M25.04 552.0L50.0 456.0L75.0 552.0Z" fill="#0d3a40"/><path d="M121.4 552.0L150.0 442.0L178.6 552.0Z" fill="#0d3a40"/><path d="M217.76 552.0L250.0 428.0L282.24 552.0Z" fill="#0d3a40"/><path d="M314.12 552.0L350.0 414.0L385.88 552.0Z" fill="#0d3a40"/><path d="M425.04 552.0L450.0 456.0L474.96 552.0Z" fill="#0d3a40"/><path d="M521.4 552.0L550.0 442.0L578.6 552.0Z" fill="#0d3a40"/><path d="M617.76 552.0L650.0 428.0L682.24 552.0Z" fill="#0d3a40"/><path d="M714.12 552.0L750.0 414.0L785.88 552.0Z" fill="#0d3a40"/><path d="M825.04 552.0L850.0 456.0L874.96 552.0Z" fill="#0d3a40"/></svg>`,
  wald: `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" viewBox="0 0 900 600" width="900" height="600" style="display:block"><defs><linearGradient id="gwald" x2="0" y2="1"><stop stop-color="#a9cfb0"/><stop offset="1" stop-color="#f3ecc8"/></linearGradient></defs><rect width="900" height="600" fill="url(#gwald)"/><circle cx="666.0" cy="156.0" r="66.0" fill="#fffbe6"/><path transform="translate(0 0)" d="M0 600L0.0 240.0C90.0 240.0 90.0 192.0 180.0 192.0C270.0 192.0 270.0 228.0 360.0 228.0C450.0 228.0 450.0 156.0 540.0 156.0C630.0 156.0 630.0 204.0 720.0 204.0C810.0 204.0 810.0 240.0 900.0 240.0L900 600Z" fill="#7fae8b"/><path transform="translate(0 0)" d="M0 600L0.0 312.0C90.0 312.0 90.0 348.0 180.0 348.0C270.0 348.0 270.0 264.0 360.0 264.0C450.0 264.0 450.0 324.0 540.0 324.0C630.0 324.0 630.0 288.0 720.0 288.0C810.0 288.0 810.0 252.0 900.0 252.0L900 600Z" fill="#3f7f5f"/><path transform="translate(0 0)" d="M0 600L0.0 408.0C90.0 408.0 90.0 360.0 180.0 360.0C270.0 360.0 270.0 420.0 360.0 420.0C450.0 420.0 450.0 372.0 540.0 372.0C630.0 372.0 630.0 432.0 720.0 432.0C810.0 432.0 810.0 384.0 900.0 384.0L900 600Z" fill="#1f5a45"/><path transform="translate(0 0)" d="M0 600L0.0 516.0C90.0 516.0 90.0 540.0 180.0 540.0C270.0 540.0 270.0 492.0 360.0 492.0C450.0 492.0 450.0 528.0 540.0 528.0C630.0 528.0 630.0 480.0 720.0 480.0C810.0 480.0 810.0 504.0 900.0 504.0L900 600Z" fill="#0c3529"/><path d="M25.04 552.0L50.0 456.0L75.0 552.0Z" fill="#0c3529"/><path d="M121.4 552.0L150.0 442.0L178.6 552.0Z" fill="#0c3529"/><path d="M217.76 552.0L250.0 428.0L282.24 552.0Z" fill="#0c3529"/><path d="M314.12 552.0L350.0 414.0L385.88 552.0Z" fill="#0c3529"/><path d="M425.04 552.0L450.0 456.0L474.96 552.0Z" fill="#0c3529"/><path d="M521.4 552.0L550.0 442.0L578.6 552.0Z" fill="#0c3529"/><path d="M617.76 552.0L650.0 428.0L682.24 552.0Z" fill="#0c3529"/><path d="M714.12 552.0L750.0 414.0L785.88 552.0Z" fill="#0c3529"/><path d="M825.04 552.0L850.0 456.0L874.96 552.0Z" fill="#0c3529"/></svg>`,
  stadt: `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" viewBox="0 0 900 600" width="900" height="600" style="display:block"><defs><linearGradient id="gstadt" x2="0" y2="1"><stop stop-color="#274b6d"/><stop offset="1" stop-color="#f2a07a"/></linearGradient></defs><rect width="900" height="600" fill="url(#gstadt)"/><circle cx="594.0" cy="252.0" r="84.0" fill="#ffd9a0"/><path transform="translate(0 0)" d="M0 600L0.0 396.0C90.0 396.0 90.0 384.0 180.0 384.0C270.0 384.0 270.0 402.0 360.0 402.0C450.0 402.0 450.0 390.0 540.0 390.0C630.0 390.0 630.0 396.0 720.0 396.0C810.0 396.0 810.0 384.0 900.0 384.0L900 600Z" fill="#7a5468"/><rect x="0.0" y="420.0" width="75.5" height="180.0" fill="#1f3a55"/><rect x="75.0" y="336.0" width="75.5" height="264.0" fill="#152a40"/><rect x="150.0" y="384.0" width="75.5" height="216.0" fill="#1f3a55"/><rect x="225.0" y="252.0" width="75.5" height="348.0" fill="#152a40"/><rect x="300.0" y="360.0" width="75.5" height="240.0" fill="#1f3a55"/><rect x="375.0" y="300.0" width="75.5" height="300.0" fill="#152a40"/><rect x="450.0" y="396.0" width="75.5" height="204.0" fill="#1f3a55"/><rect x="525.0" y="228.0" width="75.5" height="372.0" fill="#152a40"/><rect x="600.0" y="348.0" width="75.5" height="252.0" fill="#1f3a55"/><rect x="675.0" y="420.0" width="75.5" height="180.0" fill="#152a40"/><rect x="750.0" y="312.0" width="75.5" height="288.0" fill="#1f3a55"/><rect x="825.0" y="372.0" width="75.5" height="228.0" fill="#152a40"/><path transform="translate(0 0)" d="M0 600L0.0 528.0C90.0 528.0 90.0 528.0 180.0 528.0C270.0 528.0 270.0 528.0 360.0 528.0C450.0 528.0 450.0 528.0 540.0 528.0C630.0 528.0 630.0 528.0 720.0 528.0C810.0 528.0 810.0 528.0 900.0 528.0L900 600Z" fill="#152a40"/></svg>`,
};

// Reisegebiete für die Zielauswahl, in dieser Reihenfolge. Jedes Land steht genau einmal, auch wenn es wie die Türkei auf zwei Kontinenten liegt.
const KONTINENTE = Object.entries({
  europa: ["Europa", "Portugal, Island, Türkei", "AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM TR UA VA XK"],
  afrika: ["Afrika", "Namibia, Marokko, Seychellen", "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW"],
  asien: ["Asien", "Thailand, Japan, Malediven", "AE AF AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TW UZ VN YE"],
  nordamerika: ["Nordamerika", "USA, Kanada, Mexiko", "BM CA GL MX PM US"],
  mittelamerika: ["Mittelamerika und Karibik", "Costa Rica, Martinique, Barbados", "AG AI AW BB BL BQ BS BZ CR CU CW DM DO GD GP GT HN HT JM KN KY LC MF MQ MS NI PA PR SV SX TC TT VC VG VI"],
  suedamerika: ["Südamerika", "Kolumbien, Peru, Chile", "AR BO BR CL CO EC FK GF GY PE PY SR UY VE"],
  ozeanien: ["Australien und Ozeanien", "Neuseeland, Fidschi, Samoa", "AU CC CK CX FJ FM GU KI MH MP NC NF NR NU NZ PF PG PW SB TK TO TV VU WF WS"],
}).map(([id, [name, beispiele, codes]]) => ({ id, name, beispiele, codes: new Set(codes.split(" ")) }));

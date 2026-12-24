// ─────────────────────────────────────────────────────────────────────────────
// gossipNames.js — GossipNamesDB: Czech declension table for every name that can appear
// as a gossip subject or as the abbot (used by GossipMill for {subject:case} / {abbot:case}).
// Cases: gen (koho/čeho), dat (komu), acc (koho/co), loc (o kom), ins (s kým).
// Nominative is the name itself. Masculine animate: acc = gen, except names in -a (Bonaventura → acc -u).
// Coverage is enforced by the standalone harness against the real name sources:
//   ConversiManager.KONVRS_NAMES, DormitoriumRosterDB, AbbotSystem (CURRENT + CANDIDATES).
// A template using a case slot is only offered for subjects that have an entry here;
// English texts never use case slots.
// ─────────────────────────────────────────────────────────────────────────────
const GossipNamesDB = (function () {
    // compact: name → [gen, dat, acc, loc, ins]
    const raw = {
        // lay brothers / famuli (ConversiManager.KONVRS_NAMES)
        'Jakub': ['Jakuba', 'Jakubovi', 'Jakuba', 'Jakubovi', 'Jakubem'],
        'Matěj': ['Matěje', 'Matějovi', 'Matěje', 'Matějovi', 'Matějem'],
        'Ondřej': ['Ondřeje', 'Ondřejovi', 'Ondřeje', 'Ondřejovi', 'Ondřejem'],
        'Šimon': ['Šimona', 'Šimonovi', 'Šimona', 'Šimonovi', 'Šimonem'],
        'Tomáš': ['Tomáše', 'Tomášovi', 'Tomáše', 'Tomášovi', 'Tomášem'],
        'Vojtěch': ['Vojtěcha', 'Vojtěchovi', 'Vojtěcha', 'Vojtěchovi', 'Vojtěchem'],
        'Blažej': ['Blažeje', 'Blažejovi', 'Blažeje', 'Blažejovi', 'Blažejem'],
        'Havel': ['Havla', 'Havlovi', 'Havla', 'Havlovi', 'Havlem'],
        'Prokop': ['Prokopa', 'Prokopovi', 'Prokopa', 'Prokopovi', 'Prokopem'],
        'Bartoloměj': ['Bartoloměje', 'Bartolomějovi', 'Bartoloměje', 'Bartolomějovi', 'Bartolomějem'],
        'Jiljí': ['Jiljího', 'Jiljímu', 'Jiljího', 'Jiljím', 'Jiljím'],
        'Řehoř': ['Řehoře', 'Řehořovi', 'Řehoře', 'Řehořovi', 'Řehořem'],
        'Vít': ['Víta', 'Vítovi', 'Víta', 'Vítovi', 'Vítem'],
        'Bonifác': ['Bonifáce', 'Bonifácovi', 'Bonifáce', 'Bonifácovi', 'Bonifácem'],
        'Kliment': ['Klimenta', 'Klimentovi', 'Klimenta', 'Klimentovi', 'Klimentem'],
        'Jan': ['Jana', 'Janovi', 'Jana', 'Janovi', 'Janem'],
        'Václav': ['Václava', 'Václavovi', 'Václava', 'Václavovi', 'Václavem'],
        'Petr': ['Petra', 'Petrovi', 'Petra', 'Petrovi', 'Petrem'],
        'Mikuláš': ['Mikuláše', 'Mikulášovi', 'Mikuláše', 'Mikulášovi', 'Mikulášem'],
        'David': ['Davida', 'Davidovi', 'Davida', 'Davidovi', 'Davidem'],
        'Jaromír': ['Jaromíra', 'Jaromírovi', 'Jaromíra', 'Jaromírovi', 'Jaromírem'],
        'Radovan': ['Radovana', 'Radovanovi', 'Radovana', 'Radovanovi', 'Radovanem'],
        'Martin': ['Martina', 'Martinovi', 'Martina', 'Martinovi', 'Martinem'],
        'Ivo': ['Iva', 'Ivovi', 'Iva', 'Ivovi', 'Ivem'],
        'Štěpán': ['Štěpána', 'Štěpánovi', 'Štěpána', 'Štěpánovi', 'Štěpánem'],
        'Jiří': ['Jiřího', 'Jiřímu', 'Jiřího', 'Jiřím', 'Jiřím'],
        'Jaroslav': ['Jaroslava', 'Jaroslavovi', 'Jaroslava', 'Jaroslavovi', 'Jaroslavem'],
        'Josef': ['Josefa', 'Josefovi', 'Josefa', 'Josefovi', 'Josefem'],
        'Rudolf': ['Rudolfa', 'Rudolfovi', 'Rudolfa', 'Rudolfovi', 'Rudolfem'],
        'Oldřich': ['Oldřicha', 'Oldřichovi', 'Oldřicha', 'Oldřichovi', 'Oldřichem'],
        'Aleš': ['Aleše', 'Alešovi', 'Aleše', 'Alešovi', 'Alešem'],
        'Filip': ['Filipa', 'Filipovi', 'Filipa', 'Filipovi', 'Filipem'],
        'Robert': ['Roberta', 'Robertovi', 'Roberta', 'Robertovi', 'Robertem'],
        // brothers (DormitoriumRosterDB; Jaroslav is above)
        'Bonaventura': ['Bonaventury', 'Bonaventurovi', 'Bonaventuru', 'Bonaventurovi', 'Bonaventurou'],
        'Kolumbán': ['Kolumbána', 'Kolumbánovi', 'Kolumbána', 'Kolumbánovi', 'Kolumbánem'],
        'Prokulus': ['Prokula', 'Prokulovi', 'Prokula', 'Prokulovi', 'Prokulem'],
        'Teofil': ['Teofila', 'Teofilovi', 'Teofila', 'Teofilovi', 'Teofilem'],
        'Radim': ['Radima', 'Radimovi', 'Radima', 'Radimovi', 'Radimem'],
        'Bořek': ['Bořka', 'Bořkovi', 'Bořka', 'Bořkovi', 'Bořkem'],
        'Vratislav': ['Vratislava', 'Vratislavovi', 'Vratislava', 'Vratislavovi', 'Vratislavem'],
        'Nezamysl': ['Nezamysla', 'Nezamyslovi', 'Nezamysla', 'Nezamyslovi', 'Nezamyslem'],
        'Ctirad': ['Ctirada', 'Ctiradovi', 'Ctirada', 'Ctiradovi', 'Ctiradem'],
        // abbots (AbbotSystem CURRENT + CANDIDATES)
        'Bernard': ['Bernarda', 'Bernardovi', 'Bernarda', 'Bernardovi', 'Bernardem'],
        'Metoděj': ['Metoděje', 'Metodějovi', 'Metoděje', 'Metodějovi', 'Metodějem'],
        'Přibík': ['Přibíka', 'Přibíkovi', 'Přibíka', 'Přibíkovi', 'Přibíkem'],
        'Zachariáš': ['Zachariáše', 'Zachariášovi', 'Zachariáše', 'Zachariášovi', 'Zachariášem'],
        'Bohuslav': ['Bohuslava', 'Bohuslavovi', 'Bohuslava', 'Bohuslavovi', 'Bohuslavem'],
    };
    const out = {};
    Object.keys(raw).forEach(n => { const a = raw[n]; out[n] = { gen: a[0], dat: a[1], acc: a[2], loc: a[3], ins: a[4] }; });
    return out;
})();

if (typeof module !== 'undefined' && module.exports) module.exports = { GossipNamesDB };

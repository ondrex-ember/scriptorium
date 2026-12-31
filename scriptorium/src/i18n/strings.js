// Scriptorium i18n — STRINGS assembler + t() helper
// Přidání jazyka: 1) xx.js, 2) přidat do STRINGS, 3) přidat do build.js

const STRINGS = {
    cs: STRINGS_cs,
    en: STRINGS_en,
};

function t(path) {
    const lang = (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
    const obj = STRINGS[lang] || STRINGS.cs;
    const val = path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : null), obj);
    if (val !== null) return val;
    return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : null), STRINGS.cs) || path;
}


// Translate a STRINGS path into an explicit language (falls back to CS, then to the path itself).
// Unlike t(), it ignores the current game language — used for text persisted into both language slots.
function tIn(path, lang) {
    const obj = STRINGS[lang] || STRINGS.cs;
    const val = path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : null), obj);
    if (val !== null) return val;
    return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : null), STRINGS.cs) || path;
}

// Item name helper — přeložený název dle jazyka
function iName(id) {
    const item = ItemsDB[id];
    if (!item) return id;
    const lang = (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
    return (lang !== 'cs' && item.name_en) ? item.name_en : item.name;
}

// Item description helper
function iDesc(id) {
    const item = ItemsDB[id];
    if (!item) return '';
    const lang = (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
    return (lang !== 'cs' && item.desc_en) ? item.desc_en : item.desc;
}

// A tech whose mechanic does not exist yet (`unfinished`) is not offered; whoever already owns it keeps it.
// A `veiled` tech appears once everything it requires is known.
function techOffered(tech) {
    const known = GameState.researchedTechs || [];
    if (known.includes(tech.id)) return true;
    return !tech.unfinished && (!tech.veiled || (tech.requires || []).every(id => known.includes(id)));
}
function offeredTechCount() {
    return TechTree.filter(techOffered).length;
}

// Tech name helper
function tName(id) {
    const tech = TechTree.find(x => x.id === id);
    if (!tech) return id;
    const lang = (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
    return (lang !== 'cs' && tech.name_en) ? tech.name_en : tech.name;
}
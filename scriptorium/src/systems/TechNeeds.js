// ═══════════════════════════════════════════════════════════════════════════
// TECH NEEDS — research that asks for goods and deeds, not only for notes.
// tech.needs in data/tech.js: { item, qty } is used up by the study,
// { clues }, { copies } and { vintage } are only checked.
// First user: the road to the press (letterpress-road-skills-endgame-2026-12-31.md).
// Also puts Printing Basics to sleep in saves that studied it before the road
// existed; it wakes by itself, for free, once the road is walked.
// ═══════════════════════════════════════════════════════════════════════════

const TechNeeds = {
    SLEEPER: 'tech_printing_basics',

    // [{ ok, html, text }] — one line for each need of the tech
    list: function (tech) {
        const say = (key, have, need) => ({ ok: have >= need, text: t('techNeeds.' + key).replace('{have}', Math.min(have, need)).replace('{need}', need) });
        return (tech.needs || []).map(n => {
            if (n.item) {
                const have = Math.floor(GameState.inventory[n.item] || 0);
                return { ok: have >= n.qty, text: `${iName(n.item)} ${have}/${n.qty}`, html: RecipeView.chip(n.item, n.qty, have) };
            }
            const r = n.clues ? say('clues', (GameState.haulage || {}).clues || 0, n.clues)
                : n.copies ? say('copies', this.copies(), n.copies)
                : say('vintage', GameState.vintages || 0, n.vintage);
            r.html = RecipeView.note(r.text, r.ok);
            return r;
        });
    },

    missing: function (tech) { return this.list(tech).filter(n => !n.ok).map(n => n.text); },

    use: function (tech) { (tech.needs || []).filter(n => n.item).forEach(n => Game.removeItem(n.item, n.qty)); },

    copies: function () {
        return Object.values((GameState.manuscriptsState || {}).copies || {}).reduce((a, b) => a + (b || 0), 0);
    },

    // The steps of the road the sleeping tech still waits for
    _left: function () {
        const have = GameState.researchedTechs || [], left = new Set();
        const walk = id => {
            const tech = TechTree.find(x => x.id === id);
            if (!tech) return;
            if (id !== this.SLEEPER && !have.includes(id)) left.add(id);
            (tech.requires || []).forEach(walk);
        };
        walk(this.SLEEPER);
        return [...left];
    },

    // On load
    settle: function () {
        if (GameState.vintages === undefined && JSON.stringify(GameState.kronika || []).includes('Prelum: nalisov')) GameState.vintages = 1;
        const techs = GameState.researchedTechs || [];
        if (!techs.includes(this.SLEEPER) || !this._left().length) return;
        GameState.researchedTechs = techs.filter(id => id !== this.SLEEPER);
        GameState.sleepingTech = this.SLEEPER;
        // One tech fewer on purpose: the guard in SaveManager.save() must not take it for lost progress.
        if (SaveManager._loadedProgressBaseline !== undefined) {
            SaveManager._loadedProgressBaseline = Math.min(SaveManager._loadedProgressBaseline, GameState.researchedTechs.length);
        }
        setTimeout(() => {
            UI.notifyPanel('🌙 ' + t('techNeeds.asleep').replace('{tech}', tName(this.SLEEPER)), 'system');
            Game.save();
        }, 1500);
    },

    // After each study
    wake: function () {
        if (!GameState.sleepingTech || this._left().length) return;
        GameState.researchedTechs.push(GameState.sleepingTech);
        const tech = TechTree.find(x => x.id === this.SLEEPER);
        const text = lang => '☀️ ' + tIn('techNeeds.awake', lang).replace('{tech}', lang === 'en' ? tech.name_en : tech.name);
        delete GameState.sleepingTech;
        Game.syncTechUnlocks();
        Game.addKronikaEntry('important', text('cs'), text('en'), '☀️ Quod dormiebat, evigilavit.');
        UI.notifyPanel(text(UI.lang()), 'system');
    },

    // The card above the list of research while it sleeps
    sleepingCard: function () {
        if (!GameState.sleepingTech) return '';
        const n = this._left().length;
        return `<div style="grid-column:1/-1;margin-bottom:12px;padding:10px 12px;border-left:3px solid var(--accent-gold);background:rgba(197,160,89,0.1);font-size:0.85rem;">🌙 ${t('techNeeds.asleep').replace('{tech}', tName(this.SLEEPER))} ${t('techNeeds.left').replace('{n}', n)}</div>`;
    },
};

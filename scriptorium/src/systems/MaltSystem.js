// ═══════════════════════════════════════════════════════════════════════════
// MaltSystem — barley→malt, uvnitř Pivovar tabu. Mirror LimeSystem.js, ale
// JEDNOSTUPŇOVÝ (ne pec+jáma) — sladování je historicky jeden souvislý
// proces (namočení→klíčení→sušení), ne dvě oddělené akce jako pálení/
// hašení vápna. sladovna-mrd.md v0.2 (7.9.2026), schváleno Bouvard.
//
// Gate: isActive() na tech_maltatio. Render se volá z
// CellariumSystem.renderPivovarTab(), NE jako vlastní tab/sub-tab.
// ═══════════════════════════════════════════════════════════════════════════

const MaltSystem = {
    DAY_MS: 24 * 60 * 60 * 1000,
    MATURE_DAYS: 2, // mirror vapno_paleny kompresní precedent (16.8.2026)

    isActive: function () {
        return !!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_maltatio'));
    },

    _ensureState: function () {
        if (!GameState.maltInstances) GameState.maltInstances = [];
        return GameState.maltInstances;
    },

    registerInstance: function () {
        this._ensureState().push({ createdAt: Date.now(), phase: 'fresh' });
    },

    // Denní tick (self-guarded, volaný z game.js tick batch, mirror LimeSystem/
    // CheeseSystem — lastTick guard doplněn, chyběl v původní verzi).
    dailyTick: function () {
        if (!this.isActive()) return;
        if (!GameState.maltTick) GameState.maltTick = { lastTick: 0 };
        const now = Date.now();
        if (now - (GameState.maltTick.lastTick || 0) < this.DAY_MS) return;
        GameState.maltTick.lastTick = now;

        const list = this._ensureState();
        let advanced = 0;
        list.forEach(inst => {
            if (inst.phase !== 'fresh') return;
            const ageDays = (now - inst.createdAt) / this.DAY_MS;
            if (ageDays < this.MATURE_DAYS) return;
            if ((GameState.inventory['malt_fresh'] || 0) > 0) {
                GameState.inventory['malt_fresh'] -= 1;
                GameState.inventory['malt'] = (GameState.inventory['malt'] || 0) + 1;
            }
            inst.phase = 'mature';
            advanced++;
        });
        // Hotová instance už nic nedělá (slad je v inventáři jako 'malt') — zahodit,
        // ať sav i tenhle cyklus nerostou donekonečna. Render čte jen fáze 'fresh'.
        const before = list.length;
        GameState.maltInstances = list.filter(inst => inst.phase === 'fresh');
        const pruned = before - GameState.maltInstances.length;
        if ((advanced > 0 || pruned > 0) && typeof Game !== 'undefined' && Game.save) Game.save();
    },

    // ── UI — sub-sekce uvnitř Pivovar tabu. Mirror LimeSystem._renderStage
    // (craft tlačítko + progress bary pro fresh vsádky + souhrn z inventáře,
    // ne ze stale instance pole). Instance (1 kus = 1 záznam) se pro zobrazení
    // seskupují do várek přes BatchGroup — jeden řádek na várku, ne na kus.
    // Texty v i18n (brewery.*). ───────────────────────────────────────────────
    render: function () {
        if (!this.isActive()) return '';
        const list = this._ensureState().filter(inst => inst.phase === 'fresh');
        const r = (typeof RecipesDB !== 'undefined') ? RecipesDB.find(x => x.id === 'malt_barley') : null;
        const haveMalt = GameState.inventory['malt'] || 0;

        let h = `<div style="background:rgba(0,0,0,0.05); padding:14px; border-radius:10px; border-left:3px solid var(--accent-gold);">`;
        h += `<h4 style="margin:0 0 10px 0; color:var(--ink-primary);">🌱 ${t('brewery.maltHouse')}</h4>`;

        if (r) {
            let can = true; let reqStr = '';
            Object.entries(r.req).forEach(([id, amt]) => {
                const has = InventoryManager.reqHave(id);
                const missing = (amt > 0 && has < amt) || (amt === 0 && !has);
                if (missing) can = false;
                const nm = (typeof iName === 'function') ? iName(id) : id;
                reqStr += `${amt === 0 ? t('brewery.reqLabel') : amt + 'x'} ${nm}, `;
            });
            reqStr = reqStr.slice(0, -2);
            h += `<div style="font-size:0.78rem; opacity:0.65; margin-bottom:8px;">${reqStr}</div>`;
            h += `<button class="craft-btn" onclick="Game.craft('${r.id}')" ${can ? '' : 'disabled'} style="width:100%; font-size:0.82rem; margin-bottom:10px;">🌱 ${t('brewery.steepAndMalt')}</button>`;
        }

        const now = Date.now();
        const batches = BatchGroup.cluster(list, () => 'fresh');
        if (batches.length === 0) {
            h += `<div style="font-size:0.78rem; opacity:0.5; font-style:italic; margin-bottom:6px;">${t('brewery.nothingMalting')}</div>`;
        } else {
            batches.forEach(b => {
                const ageDays = (now - b.createdAt) / this.DAY_MS;
                h += BatchGroup.row({
                    count: b.count,
                    label: t('brewery.batch'),
                    pct: Math.min(100, Math.round(ageDays / this.MATURE_DAYS * 100)),
                    remainDays: Math.max(0, Math.ceil(this.MATURE_DAYS - ageDays)),
                });
            });
        }

        h += `<div style="font-size:0.72rem; opacity:0.6; margin-top:4px;">${t('brewery.maltInStock')}: ${haveMalt}× 🌾</div>`;
        h += `</div>`;
        return h;
    },
};

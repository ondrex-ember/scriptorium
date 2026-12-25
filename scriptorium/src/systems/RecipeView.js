// ═══════════════════════════════════════════════════════════════════════════
// RECIPE VIEW — how a recipe is shown: "have/need" chips, whether it can be made
// now, search and the "only what I can make" switch of the Craft screen.
// readable-recipes-mrd-2026-12-25.md. Read-only: the conditions mirror
// InventoryManager.craft and CookingSystem.startCooking, nothing is changed here.
// ═══════════════════════════════════════════════════════════════════════════

const RecipeView = {

    // Not saved: a forgotten search must not hide recipes after the next start.
    query: '',
    onlyCan: false,

    // ── Chips ───────────────────────────────────────────────────────────────
    // need 0 = a tool that only has to be at hand
    chip: function (id, need, have, label) {
        const ok = need > 0 ? have >= need : have > 0;
        const text = need > 0 ? `${label || iName(id)} ${have}/${need}` : `🔧 ${label || iName(id)}`;
        return `<button type="button" class="req-chip${ok ? '' : ' missing'}" onclick="UI.showItemModal('${id}', ${need})">${text}</button>`;
    },

    // A building, a burning furnace and the like
    note: function (text, ok) {
        return `<span class="req-chip${ok ? '' : ' missing'}">${text}</span>`;
    },

    wrap: function (html) { return `<div class="req-chips">${html}</div>`; },

    // Collects chips and the verdict.
    _sheet: function () {
        const sheet = { can: true, html: '' };
        sheet.item = (id, need, have, label) => {
            if (need > 0 ? have < need : !have) sheet.can = false;
            sheet.html += this.chip(id, need, have, label);
        };
        // shown only while it is not met, unless always = true
        sheet.gate = (ok, text, always) => {
            if (!ok) sheet.can = false;
            if (!ok || always) sheet.html += this.note(text, ok);
        };
        return sheet;
    },

    _built: function (id) { return !!(GameState.storage && GameState.storage[id] && GameState.storage[id].built); },

    // { can, html } of a recipe on the Craft screen
    state: function (r) {
        if (r.cat === 'food' && CookingSystem.COOK_TYPES[r.id]) return this.cooking(r.id);
        const s = this._sheet(), inv = GameState.inventory;
        if (r.cat === 'mat' && DryingSystem.DRY_TYPES[r.id]) {
            const def = DryingSystem.DRY_TYPES[r.id];
            s.item(def.input, def.inputQty, inv[def.input] || 0);
            s.gate(DryingSystem.isActive(), t('recipeView.research'));
            return s;
        }
        Object.entries(r.req).forEach(([id, need]) => s.item(id, need, need > 0 ? InventoryManager.reqHave(id) : inv[id] || 0));
        if (r.toolReq) {
            const own = id => (inv[id] || 0) + (inv['worn_' + id] || 0);
            const found = r.toolReq.find(tr => own(tr.item) > 0);
            s.item((found || r.toolReq[0]).item, 0, found ? 1 : 0, found ? iName(found.item) : r.toolReq.map(tr => iName(tr.item)).join(' / '));
        }
        if (r.id === 'whetstone' && inv.whetstone_rock > 0 && InventoryManager.whetstonesLeft() < r.qty) {
            s.html += this.note(t('recipeView.startedRock').replace('{n}', InventoryManager.whetstonesLeft()), true);
        }
        if (r.needsBuild) s.gate(this._built(r.needsBuild), '🏛️ ' + this.buildName(r.needsBuild), true);
        this._workshopGates(r, s);
        const out = ItemsDB[r.output];
        if (out && out.maxStack && !r.id.startsWith('repair_')) {
            s.gate((inv[r.output] || 0) + (inv['worn_' + r.output] || 0) < out.maxStack, '✓ ' + t('recipeView.owned'));
        }
        return s;
    },

    buildName: function (id) {
        const lang = (GameState.settings && GameState.settings.language) === 'en' ? 'en' : 'cs';
        return (UI._benchBuildNames[id] && UI._benchBuildNames[id][lang]) || id;
    },

    _workshopGates: function (r, s) {
        const st = GameState.storage || {}, tier = (st.kovarna && st.kovarna.tier) || 0;
        const need = r.kovarnaTier || { sada_podkov: 2, sada_podkov_premium: 3 }[r.id] || 0;
        if (r.id === 'iron_ingot') s.gate(this._built('fornax_ferraria'), '🏛️ Fornax Ferraria');
        if (r.id === 'repair_sada_podkov') s.gate(this._built('kovarna'), '🏛️ ' + t('recipeView.smithy'));
        if (need) s.gate(tier >= need, '🏛️ ' + t('recipeView.smithyTier').replace('{n}', need));
        if (r.cat === 'iron' && !r.noFire && this._built('kovarna')) {
            const f = st.kovarna.furnace;
            s.gate(f && f.fuelMs > 0, '🔥 ' + t('recipeView.smithyFire'));
            if (r.id === 'sada_podkov_premium') s.gate(f && f.lastFuelType === 'charcoal', '🔥 ' + t('recipeView.charcoalFire'));
        }
        if (r.id === 'hostia' && this._built('furnus')) s.gate(st.furnus.furnace && st.furnus.furnace.fuelMs > 0, '🔥 ' + t('recipeView.ovenFire'));
    },

    // { can, html } of a cooking process (Craft screen and the kitchen)
    cooking: function (key) {
        const def = CookingSystem.COOK_TYPES[key], s = this._sheet(), inv = GameState.inventory;
        const lang = (GameState.settings && GameState.settings.language) === 'en' ? 'en' : 'cs';
        s.item(def.input, def.inputQty, InventoryManager.reqHave(def.input));
        if (def.saltQty) s.item('salt', def.saltQty, inv.salt || 0);
        if (def.needsItem === 'log') s.item('log', def.needsItemQty || 1, inv.log || 0);
        Object.entries(def.extraInputs || {}).forEach(([id, need]) =>
            s.item(id, need, CookingSystem._reqHaveFor(def, id), def.extraLabels && def.extraLabels[id] && def.extraLabels[id][lang]));
        (def.needsTool || []).forEach(id => s.item(id, 0, inv[id] || 0));
        if (def.needsBuild) s.gate(this._built(def.needsBuild), '🏛️ ' + CookingSystem._buildName(def.needsBuild, lang), true);
        const known = CookingSystem.isActive() && (!def.needsTech || (GameState.researchedTechs || []).includes(def.needsTech));
        s.gate(known, t('recipeView.research'));
        if ((CookingSystem.FURNUS_RECIPE_IDS || []).includes(key) && this._built('furnus')) {
            const f = GameState.storage.furnus.furnace;
            s.gate(f && f.fuelMs > 0, '🔥 ' + t('recipeView.ovenFire'));
        }
        return s;
    },

    // ── Search and the switch ───────────────────────────────────────────────
    norm: function (text) {
        return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    },

    // By the product or anything the recipe needs
    matches: function (r, q) {
        return [r.output].concat(Object.keys(r.req), (r.toolReq || []).map(tr => tr.item)).some(id => this.norm(iName(id)).includes(q));
    },

    search: function (text) {
        this.query = text;
        UI.renderCrafting();
    },

    toggleOnlyCan: function () {
        this.onlyCan = !this.onlyCan;
        UI.renderCrafting();
    },

    clear: function () {
        this.query = '';
        const input = document.getElementById('craft-search');
        if (input) input.value = '';
    },

    // count = how many can be made now in what is shown; null = no recipes here (Buildings)
    syncBar: function (count) {
        const input = document.getElementById('craft-search'), btn = document.getElementById('craft-only-can');
        if (!input || !btn) return;
        input.placeholder = '🔎 ' + t('recipeView.search');
        input.title = t('recipeView.searchHint');
        btn.hidden = count === null;
        btn.setAttribute('aria-pressed', this.onlyCan);
        btn.innerHTML = `${this.onlyCan ? '☑' : '☐'} ${t('recipeView.onlyCan')} <small>(${count})</small>`;
    },

    emptyText: function (q) {
        if (q && RecipesDB.some(r => r.locked && !GameState.unlockedRecipes.includes(r.id) && this.matches(r, q))) return t('recipeView.unknown');
        return t(q && !this.onlyCan ? 'recipeView.none' : 'recipeView.noneCan');
    },
};

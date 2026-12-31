// ═══════════════════════════════════════════════════════════════════════════
// ITEM GUIDE — "Where to get it" in the item window: every way the player already
// knows, what it takes, and a button that opens the right tab and shows the card.
// What the player does not know yet gets only a general hint, never a tech name.
// Read-only; the table is data/itemSources.js. readable-recipes-mrd-2026-12-25.md
// ═══════════════════════════════════════════════════════════════════════════

const ItemGuide = {

    _tech: function (id) { return !id || (GameState.researchedTechs || []).includes(id); },
    _tabShown: function (id) { const btn = document.getElementById(id); return !!btn && btn.style.display !== 'none'; },
    _l: function (o) { return UI.lang() === 'en' ? (o.name_en || o.label_en || o.name) : (o.name || o.label); },

    // All sources of an item: { known, icon, name, chips, note, go, find }
    // go = [method, args…] of the jump below, find = a piece of the onclick on the card to show
    sources: function (id) {
        const out = [];
        const add = (known, icon, name, more) => out.push(Object.assign({ known: !!known, icon, name }, more));
        const S = ItemSources, tab = n => t('itemGuide.' + n);
        const own = need => RecipeView.chip(need, 1, GameState.inventory[need] || 0);

        // ── made by the player ──
        const from = S.ripensFrom(id);
        if (from) {
            const made = this.sources(from).filter(s => s.known);
            add(made.length, '⏳', tab('ripens'), { chips: RecipeView.chip(from, 1, GameState.inventory[from] || 0) });
        }
        const made = RecipesDB.filter(r => (r.output === id && !r.id.startsWith('repair_')) || (r.byproduct && r.byproduct.id === id));
        const cooked = new Set();
        const byProduct = new Map();   // one row for all ways to the same product, as on the Craft screen
        made.forEach(r => {
            if (r.cat === 'food') cooked.add(r.id);
            const key = r.output + '|' + r.cat;
            byProduct.set(key, (byProduct.get(key) || []).concat(r));
        });
        byProduct.forEach(ways => {
            const open = ways.filter(r => !r.locked || GameState.unlockedRecipes.includes(r.id)), out0 = ways[0].output;
            const chips = open.map(r => RecipeView.state(r).html).join(`<span class="req-or">${t('recipeView.or')}</span>`);
            if (ways[0].cat === 'kolarna') add(open.length, '🐎', tab('wheelwright'), { chips, go: ['workshop', 'kolarna'], find: `Game.craft('${ways[0].id}')` });
            else add(open.length, '⚒️', tab('craft') + (out0 === id ? '' : ': ' + iName(out0)), { chips, go: ['craft', out0], find: 'product:' + out0 });
        });
        Object.entries(CookingSystem.COOK_TYPES).forEach(([key, d]) => {
            if (d.output !== id || cooked.has(key)) return;
            add(CookingSystem.isActive() && this._tech(d.needsTech), '🍲', tab('cooking'),
                { chips: RecipeView.cooking(key).html, go: ['workshop', 'cooking'], find: `startCooking('${key}')` });
        });
        Object.entries(DryingSystem.DRY_TYPES).forEach(([key, d]) => {
            if (d.output !== id || made.some(r => r.id === key)) return;
            const shed = this._tabShown('home-sub-drying');
            add(DryingSystem.isActive(), '🌬️', tab('drying'),
                { chips: RecipeView.chip(d.input, d.inputQty, GameState.inventory[d.input] || 0), go: shed ? ['workshop', 'drying'] : ['home', 'foculus'], find: `startDrying('${key}')` });
        });
        Object.entries(AthanorDB.combinations).forEach(([key, c]) => {
            if (!c.result || c.result.id !== id) return;
            const found = ((GameState.athanor || {}).discovered || []).includes(key);
            const parts = key.split(':')[0].split('+');
            add(found, '⚗️', tab('athanor'), { chips: parts.map(own).join(''), go: ['home', 'athanor'] });
        });

        // ── outdoors ──
        const trip = (table, sub) => Object.keys(table).forEach(actId => {
            if (!table[actId].includes(id)) return;
            const act = ActionsDB.find(a => a.id === actId);
            if (!act) return;
            const known = this._tech(act.requiresTech) && (actId !== 'well_water' || (GameState.well && GameState.well.built));
            // Without the tool (and the ice trips without ice) the action has no card to show.
            const tool = this._toolChip(act), note = this._season(actId, id);
            add(known, act.icon, this._l(act), { chips: tool, note, go: tool || (note && actId.startsWith('ice_')) ? null : ['workshop', sub], find: `Game.scavenge('${actId}')` });
        });
        trip(S.actions, 'scavenge');
        trip(S.mines, 'mine');
        if (S.smallGame.includes(id) && (GameState.inventory.caught_small_game || 0) > 0) {
            add(true, '🐿️', iName('caught_small_game'), { go: ['workshop', 'scavenge'], find: 'processCaughtGame' });
        }
        if (S.hearth.includes(id)) add(true, '🔥', tab('hearth'), { go: ['home', 'foculus'], find: 'sweep' });

        if (S.layBrothersMine.includes(id)) add((GameState.conversi || []).length > 0, '✝️', tab('layBrothers'), { go: ['town', 'conversi'] });

        // ── garden and farmyard ──
        Object.values(GardenSystem.GARDEN_PLANTS_DB).forEach(p => {
            if (p.item === id) add(true, '', t('garden.tabZahony'), { chips: own(p.seed), go: ['garden', 'zahony'] });
            else if (p.seed === id) add(true, '', t('garden.tabZahony'), { note: tab('fromBed').replace('{plant}', iName(p.item)), go: ['garden', 'zahony'] });
        });
        Object.values(GardenSystem.CROPS_DB).forEach(c => {
            if (id === c.id || id === c.id + '_1' || id === c.id + '_2' || (id === 'straw' && c.strawYield > 0 && c.id === 'rye_grain')) {
                add(true, '', t('garden.tabPole'), { chips: own(c.seeds), go: ['garden', 'pole'] });
            }
        });
        if (S.orchard[id]) add(this._tech('tech_tractatus_arboribus'), '', t('garden.tabSad'), { chips: own(S.orchard[id]), go: ['garden', 'sad'] });
        S.gardenTabs.forEach(g => {
            if (g.items.includes(id)) add(this._tech(g.tech), '', t(g.label), { go: ['garden', g.tab] });
        });
        S.farmyard.forEach(f => {
            if (!f.items.includes(id)) return;
            add(this._tech(f.tech) && (!f.flag || (GameState.flags || {})[f.flag]), '', t('garden.tabDvur') + ' — ' + t('dvur.tab_' + f.tab), { go: ['farmyard', f.tab] });
        });

        // ── bought or ground ──
        SaeculumSystem.MOLA_INPUTS.forEach(m => {
            if (m.outputId !== id) return;
            const mill = !m.mult && this._tabShown('home-sub-mill');
            const guest = !m.minRelation || ((GameState.contactRelation || {}).mlynar || 0) >= m.minRelation;
            add(this._tech(m.unlockTech) && (mill || guest), '⚙️', tab('mill'),
                { chips: own(m.id), go: mill ? ['workshop', 'mill'] : (this._hasClientela() ? ['trader', 'mlynar'] : ['town', 'mola']) });
        });
        ['tavern', 'shop', 'market'].forEach(place => {
            const o = CellariumSystem.ENTITY_SHOP[place].find(x => x.itemId === id);
            if (o) add(this._tech(o.req_tech), { tavern: '🍺', shop: '🏪', market: '⛺' }[place], tab(place),
                { note: UI.lang() === 'en' ? CellariumSystem.entityHoursLabel_en(place) : CellariumSystem.entityHoursLabel(place), go: ['town', place], find: `buyItem('${place}','${id}')` });
        });
        Object.keys(ContactsDB).forEach(cid => {
            const c = ContactsDB[cid], o = c.buyOffer && c.buyOffer.items && c.buyOffer.items[id];
            if (!o) return;
            const rep = o.minReputation, repHave = rep && (((GameState.persona || {}).reputation || {})[rep.axis] || 0);
            const known = this._hasClientela() && SaeculumSystem._clientelaUnlocked(cid) && this._tech(o.requiresTech)
                && ((GameState.contactRelation || {})[cid] || 0) >= (o.minRelation || 0) && (!rep || repHave >= rep.value);
            const away = cid === 'giacomo' && !CellariumSystem.isGiacomoPresent();
            add(known, c.icon, this._l(c), { note: away ? tab('atSea') : '', go: ['trader', cid], find: `buyFromContact('${cid}','${id}'` });
        });
        Object.keys(ContactsDB).forEach(cid => {
            const c = ContactsDB[cid], o = Object.values(c.glassOrders || {}).find(x => x.itemId === id);
            if (!o) return;
            const known = this._hasClientela() && SaeculumSystem._clientelaUnlocked(cid) && this._tech(o.requiresTech);
            const rel = (GameState.contactRelation || {})[cid] || 0, low = rel < (o.minRelation || 0);
            add(known, c.icon, this._l(c), { note: tab(low ? 'orderRelation' : 'order').replace('{n}', o.minRelation).replace('{have}', Math.floor(rel)), go: ['trader', cid] });
        });
        Object.values(ChroniconSystem.QUEST_TYPES).forEach(q => {
            if (q.giveItem === id) add(this._tabShown('lib-tab-kraj'), '🤝', tab('neighbours'), { go: ['library', 'kraj'] });
        });
        const alts = InventoryManager.REQ_ALTERNATIVES[id];
        if (alts) add(true, '↔️', tab('alsoServes'), { chips: alts.map(own).join('') });
        return out;
    },

    _hasClientela: function () { return RankSystem.getSecularRankTier() >= 3; },

    // The tool the action asks for, while the player has none of them
    _toolChip: function (act) {
        const tools = act.id === 'well_water' ? ['bucket', 'iron_bucket', 'cooking_pot'] : [].concat(act.req || []).map(r => r.item || r);
        if (!tools.length || tools.some(id => (GameState.inventory[id] || 0) > 0 || (GameState.inventory['worn_' + id] || 0) > 0)) return '';
        return RecipeView.chip(tools[0], 0, 0);
    },

    _season: function (actId, id) {
        const open = ScavengeManager._availability(actId);
        if (open < ScavengeManager.AVAILABILITY_CLOSED_BELOW) return t('itemGuide.closed');
        return open * ScavengeManager._seasonMult(id) < 0.35 ? t('itemGuide.scarce') : '';
    },

    // ── The part of the item window ─────────────────────────────────────────
    // asked = the window was opened from a recipe; then an item without a source gets an answer too
    html: function (id, asked) {
        const worn = id.startsWith('worn_') && ItemsDB[id.slice(5)];
        const closed = t('itemGuide.closed'), all = this.sources(id);
        const known = all.filter(s => s.known).sort((a, b) => (a.note === closed) - (b.note === closed));
        if (!all.length && !worn && !asked) return '';
        let rows = known.map(s => `<div class="src-row"><div class="src-text"><strong>${s.icon} ${s.name}</strong>${s.note ? ` <small>${s.note}</small>` : ''}${s.chips ? RecipeView.wrap(s.chips) : ''}</div>`
            + (s.go ? `<button type="button" class="craft-btn" onclick="ItemGuide.show(${JSON.stringify([s.go, s.find || '']).slice(1, -1).replace(/"/g, '&quot;')})">${t('itemGuide.show')}</button>` : '') + '</div>').join('');
        if (worn) rows += `<div class="src-row"><div class="src-text">${t('itemGuide.worn').replace('{tool}', iName(id.slice(5)))}</div></div>`;
        if (!rows) rows = `<div class="src-row"><div class="src-text"><em>${t(all.some(s => s.icon === '⚗️') ? 'itemGuide.athanorUnknown' : all.length ? 'recipeView.unknown' : 'itemGuide.nowhere')}</em></div></div>`;
        return `<div class="item-sources"><div class="src-title">${t('itemGuide.title')}</div>${rows}</div>`;
    },

    // ── The jump ────────────────────────────────────────────────────────────
    show: function (go, find) {
        NotificationSystem.closeModal();
        this._jump[go[0]](go[1]);
        if (find) setTimeout(() => this._flash(find), 60);
    },

    _jump: {
        workshop: sub => UI.goToWorkshop(sub),
        home: tab => {
            UI.switchScreen('home', document.getElementById('nav-home'));
            UI.switchHomeTab(tab, document.getElementById('home-tab-' + tab));
        },
        craft: id => {
            UI.switchScreen('craft', document.getElementById('nav-craft'));
            RecipeView.onlyCan = false;
            document.getElementById('craft-search').value = iName(id);
            RecipeView.search(iName(id));
        },
        garden: tab => {
            UI.switchScreen('garden', document.getElementById('nav-garden'));
            UI.switchGardenTab(tab, document.getElementById('garden-tab-btn-' + tab));
        },
        farmyard: tab => {
            ItemGuide._jump.garden('dvur');
            FarmyardSystem.switchDvurTab(tab);
        },
        library: tab => {
            UI.switchScreen('library', document.getElementById('nav-library'));
            UI.switchLibraryTab(tab, document.getElementById('lib-tab-' + tab));
        },
        town: place => UI.navigateToSaeculum(place),
        trader: id => {
            if (!GameState.ui) GameState.ui = {};
            GameState.ui.clientelaContact = id;
            UI.navigateToSaeculum('clientela');
        },
    },

    // Opens a folded section around the card, brings the card into view and lights it up for a moment.
    _flash: function (find) {
        const btn = find.startsWith('product:')
            ? document.querySelector(`#crafting-list .card[data-product="${find.slice(8)}"] .craft-btn`)
            : Array.from(document.querySelectorAll('.screen.active [onclick]')).find(b => b.getAttribute('onclick').includes(find));
        if (!btn) return;
        for (let d = btn.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
        const card = btn.closest('.card, .npc-trade-row') || btn.parentElement;
        card.scrollIntoView({ block: 'center' });
        card.classList.remove('src-flash');
        void card.offsetWidth;
        card.classList.add('src-flash');
    },
};

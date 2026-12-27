// ═══════════════════════════════════════════════════════════════════════════
// RETINUE — gear, bag plan and character sheets in Persona → Retinue.
// retinue-expedition-prep-mrd-2026-12-26.md, chapter 4
//
// Shown only together with the way into the vaults (five taps on the player's picture);
// until then PersonaSystem draws the old cards and the old weapon slot is used.
// One set of gear per person, for the dungeon and for the fights above (MercenaryBattle).
// Worn pieces stay counted in the stores, so they cannot be lost; one that is no longer there
// is simply replaced by his own. Saved in GameState.subterraneum:
//   worn: { player | archetype: { slot: itemId } }      only what differs from his own gear
//   plan: { torch_resin, bread, tool }                  missing = as much as may be taken
// ═══════════════════════════════════════════════════════════════════════════

const RetinueSystem = {

    TABS: ['trip', 'bag', 'gear', 'sheet'],
    // Same IDs and numbers as the dungeon's itemCatalog.ts; a weapon's atk_bonus for the fights above is in items.js
    PIECES: {
        iron_flail: { slot: 'weapon', man: true },
        dagger: { slot: 'weapon', man: true },
        silvered_sword: { slot: 'weapon', man: true },
        wooden_shield: { slot: 'offhand', man: true, ac: 1 },
        pavise: { slot: 'offhand', man: true, ac: 2 },
        gambeson: { slot: 'armor', man: true, scribe: true, ac: 2 },
        mail_shirt: { slot: 'armor', man: true, ac: 4 },
        scapular: { slot: 'relic', scribe: true, vul: 1 },
        silver_ring: { slot: 'relic', man: true, scribe: true, ac: 1 },
    },
    // His own, never taken from the stores. The staff is not an item of the stores at all.
    OWN: {
        scribe: { weapon: 'pilgrim_staff', armor: 'kutna', relic: null },
        man: { weapon: 'iron_flail', offhand: 'wooden_shield', armor: 'gambeson', relic: null },
    },
    // The rest of the stats is the same for both mercenaries, see SubterraneumBridge.BODIES
    STATS: {
        player: { sil: 0, obr: 2, odo: 1, duv: 3, vul: 2, cha: 2 },
        man: { odo: 2, duv: 1, vul: 1, cha: 0 },
    },
    // What life in the monastery adds to the player's stats, 1 at most [hypothesis: thresholds checked on the author's save, 26.12.2026].
    // Learning = books read, not research: research points can be bought and given, a book has to be read.
    LIFE: { odo: 60, duv: 40, vul: 60, cha: 40 },
    // The bag as the dungeon counts it: pieces per place; `free` is given for nothing
    BAG_PLACES: 12,
    BAG: {
        torch_resin: { icon: '🔥', stack: 5 },
        bread: { icon: '🍞', stack: 5 },
        bandage: { icon: '🩹', stack: 5, free: 3 },
        smoke_pellet: { icon: '💨', stack: 5, free: 2 },
        lockpick: { icon: '🗝️', stack: 10, free: 2 },
    },

    _tab: 'trip',
    _who: 'player',
    _man: null,

    _state: function () { return SubterraneumBridge._state(); },
    _own: function (id) { return id === 'player' ? this.OWN.scribe : this.OWN.man; },
    _name: function (id) {
        return id === 'player' ? (GameState.persona || {}).name || t('subterraneum.you') : CellariumSystem.mercenary(id).name;
    },
    _pieceName: function (piece) { return piece === 'pilgrim_staff' ? t('retinue.staff') : iName(piece); },
    _pieceIcon: function (piece) { return piece === 'pilgrim_staff' ? '🦯' : ItemsDB[piece].icon; },

    // ── Gear ────────────────────────────────────────────────────────────────
    worn: function (id) {
        const own = this._own(id), chosen = (this._state().worn || {})[id] || {}, out = {};
        Object.keys(own).forEach(slot => { out[slot] = GameState.inventory[chosen[slot]] > 0 ? chosen[slot] : own[slot]; });
        return out;
    },
    // The worn pieces that come from the stores
    fromStores: function (id) {
        const own = this._own(id), worn = this.worn(id);
        return Object.keys(worn).filter(slot => worn[slot] !== own[slot]).map(slot => worn[slot]);
    },
    _holder: function (piece) {
        return ['player'].concat(CellariumSystem.mercenaries().map(m => m.id)).find(id => this.fromStores(id).includes(piece));
    },
    _canWear: function (id, piece) {
        return !!this.PIECES[piece][id === 'player' ? 'scribe' : 'man'] && this._own(id)[this.PIECES[piece].slot] !== piece;
    },
    // Away with his gear on him: nothing can be put on or taken off
    _locked: function (id) {
        return id === 'player' ? SubterraneumBridge.isOpen() : ['below', 'wagon'].includes(CellariumSystem.mercenaryAway(CellariumSystem.mercenary(id)));
    },
    // Every piece is there only once, so it leaves whoever had it
    _dress: function (id, piece) {
        const st = this._state(), slot = this.PIECES[piece].slot;
        st.worn = st.worn || {};
        Object.values(st.worn).forEach(w => { if (w[slot] === piece) delete w[slot]; });
        st.worn[id] = Object.assign(st.worn[id] || {}, { [slot]: piece });
    },
    putOn: function (id, piece) {
        const holder = this._holder(piece);
        if (this._locked(id) || (holder && this._locked(holder)) || !this._canWear(id, piece) || !(GameState.inventory[piece] > 0)) return;
        this._dress(id, piece);
        this._saved();
    },
    takeOff: function (id, slot) {
        if (this._locked(id)) return;
        delete this._state().worn[id][slot];
        this._saved();
    },
    // A unique piece just brought up goes to the first of the two who has nothing better there. Returns his name.
    dressFound: function (piece, man) {
        if (!this.PIECES[piece]) return '';
        const slot = this.PIECES[piece].slot;
        const id = [man, 'player'].find(x => this._canWear(x, piece) && this.worn(x)[slot] === this._own(x)[slot]);
        if (id) this._dress(id, piece);
        return id ? this._name(id) : '';
    },
    // The driver of an attacked wagon takes what is left in the stores
    spareWeapon: function () {
        return ['dagger', 'iron_flail'].find(id => GameState.inventory[id] > 0 && !this._holder(id));
    },
    ac: function (id, change) {
        const worn = Object.assign(this.worn(id), change);
        return Object.values(worn).reduce((sum, p) => sum + ((this.PIECES[p] || {}).ac || 0), SubterraneumBridge.body(id).ac);
    },

    // After loading and after the first five taps: the scribe hands his blade back to the stores,
    // and pieces found before there was a choice stay on those who wore them.
    settle: function () {
        if (!SubterraneumBridge.isVisible()) return;
        const st = this._state(), eq = GameState.equipment, inv = GameState.inventory;
        if (!st.worn) {
            const man = CellariumSystem.mercenaries().find(m => SubterraneumBridge.MEN[m.id]);
            st.worn = {};
            Object.keys(this.PIECES).filter(p => st.found[p] && inv[p] > 0).forEach(p => {
                this._dress(this.PIECES[p].man ? SubterraneumBridge.manBelow() || (man ? man.id : 'strazce') : 'player', p);
            });
        }
        if (eq && eq.weapon) {
            inv[eq.weapon] = (inv[eq.weapon] || 0) + 1;
            eq.weapon = null;
        }
    },

    // ── Life in the monastery ───────────────────────────────────────────────
    life: function () {
        const p = GameState.persona || {}, inf = p.influence || {};
        const ill = Object.keys((GameState.health || {}).active || {})[0];
        const have = {
            odo: GameState.satiety || 0,
            duv: ((GameState.library || {}).readBooks || []).length,
            vul: p.zboznost || 0,
            cha: ((inf.village || 0) + (inf.church || 0) + (inf.scholars || 0)) / 3,
        };
        return Object.keys(this.LIFE).map(stat => ({
            stat: stat, have: Math.floor(have[stat]), need: this.LIFE[stat], ill: stat === 'odo' && ill,
            on: have[stat] >= this.LIFE[stat] && !(stat === 'odo' && ill),
        }));
    },
    // Counted at the moment of the descent and then kept for the whole expedition
    lifeOn: function () {
        return SubterraneumBridge.isOpen() ? this._state().open.life || [] : this.life().filter(x => x.on).map(x => x.stat);
    },

    // ── Bag ─────────────────────────────────────────────────────────────────
    _most: function (id) { return Math.min(SubterraneumBridge.SUPPLIES[id], Math.floor(GameState.inventory[id] || 0)); },
    _tools: function () { return SubterraneumBridge.PICKAXES.filter(id => GameState.inventory[id] > 0); },
    // What goes down: the plan as far as the stores allow
    supplies: function () {
        const plan = this._state().plan || {}, out = {};
        Object.keys(SubterraneumBridge.SUPPLIES).forEach(id => { out[id] = Math.min(plan[id] === undefined ? Infinity : plan[id], this._most(id)); });
        return out;
    },
    tool: function () {
        const plan = this._state().plan || {}, have = this._tools();
        return plan.tool === '' || have.includes(plan.tool) ? plan.tool : have[0] || '';
    },
    setPlan: function (key, value) {
        if (SubterraneumBridge.isOpen()) return;
        const st = this._state();
        st.plan = Object.assign(st.plan || {}, { [key]: value });
        this._saved();
    },

    _saved: function () {
        Game.save();
        PersonaSystem.render();
    },

    // ── Screen ──────────────────────────────────────────────────────────────
    showTab: function (tab) { this._tab = tab; PersonaSystem.render(); },
    // Tapping a person shows him; the player's picture also counts the five taps
    pick: function (id) {
        if (id === 'player') SubterraneumBridge.tap();
        if (this._who === id && ['gear', 'sheet'].includes(this._tab)) return;
        this._who = id;
        if (this._tab !== 'sheet') this._tab = 'gear';
        PersonaSystem.render();
    },
    pickMan: function (id) { this._man = id; PersonaSystem.render(); },

    render: function () {
        const men = CellariumSystem.mercenaries(), p = GameState.persona || {};
        if (this._who !== 'player' && !CellariumSystem.mercenary(this._who)) this._who = 'player';
        const picks = ['gear', 'sheet'].includes(this._tab);
        const status = m => {
            const away = CellariumSystem.mercenaryAway(m);
            return away ? { injured: '🩹', below: '🕯️', wagon: '🐎' }[away] + ' ' + t('retinue.is_' + away) : t('retinue.isFree');
        };
        const person = (id, icon, name, note) => `<button type="button" data-who="${id}" aria-pressed="${picks && this._who === id}" onclick="RetinueSystem.pick('${id}')"
            style="flex:1 1 0; min-width:0; padding:8px 4px; border-radius:8px; border:2px solid ${picks && this._who === id ? 'var(--accent-gold)' : 'rgba(197,160,89,0.3)'}; background:rgba(197,160,89,${picks && this._who === id ? '0.18' : '0.06'}); color:inherit; font-family:inherit; cursor:pointer; touch-action:manipulation; user-select:none; -webkit-user-select:none;">
            <span style="display:block; height:44px; line-height:44px; font-size:1.8rem;">${icon}</span>
            <b style="display:block; font-size:0.85rem; overflow:hidden; text-overflow:ellipsis;">${name}</b>
            <span style="font-size:0.7rem; opacity:0.75;">${note}</span></button>`;
        return `<div style="padding:4px;">
            <div style="display:flex; gap:8px; margin-bottom:12px;">
                ${person('player', p.portrait ? `<img src="${p.portrait}" alt="" style="width:44px; height:44px; object-fit:cover; border-radius:6px;">` : '🧑', this._name('player'), SubterraneumBridge.isOpen() ? '🕯️ ' + t('retinue.is_below') : t('retinue.scribe'))}
                ${men.map(m => person(m.id, m.icon || '🛡️', m.name, status(m))).join('')}
            </div>
            <div role="tablist" style="display:flex; gap:4px; margin-bottom:12px;">
                ${this.TABS.map(id => `<button type="button" role="tab" data-tab="${id}" aria-selected="${this._tab === id}" class="filter-btn ${this._tab === id ? 'active' : ''}" style="flex:1 1 0; min-width:0; padding:8px 2px; text-align:center; font-size:0.78rem;" onclick="RetinueSystem.showTab('${id}')">${t('retinue.tab_' + id)}</button>`).join('')}
            </div>
            ${{ trip: this._renderTrip, bag: this._renderBag, gear: this._renderGear, sheet: this._renderSheet }[this._tab].call(this)}
        </div>`;
    },

    _box: function (html) {
        return `<div style="padding:12px 14px; margin-bottom:10px; background:rgba(197,160,89,0.06); border-radius:8px; border-left:3px solid var(--accent-gold);">${html}</div>`;
    },
    _note: function (text) { return `<div style="font-size:0.76rem; opacity:0.75; margin-top:6px; line-height:1.45;">${text}</div>`; },
    _btn: function (call, label, off) {
        return `<button type="button" class="craft-btn" style="font-size:0.75rem; padding:6px 10px; white-space:nowrap;" ${off ? 'disabled' : ''} onclick="${call}">${label}</button>`;
    },

    _renderTrip: function () {
        const men = CellariumSystem.mercenaries();
        if (!men.length) return this._box(t('retinue.noMan'));
        const merc = CellariumSystem.mercenary(SubterraneumBridge.manBelow()) || CellariumSystem.mercenary(this._man) || CellariumSystem.mercenariesReady()[0] || men[0];
        const chooser = men.length < 2 ? '' : `<div style="margin-bottom:10px; font-size:0.85rem;">${t('mercBattle.ui.who')}:
            ${men.map(m => `<button type="button" class="filter-btn ${m === merc ? 'active' : ''}" aria-pressed="${m === merc}" data-man="${m.id}" style="margin-left:4px;" ${SubterraneumBridge.isOpen() ? 'disabled' : ''} onclick="RetinueSystem.pickMan('${m.id}')">${m.icon} ${m.name}</button>`).join('')}</div>`;
        const away = CellariumSystem.mercenaryAway(merc);
        return this._box(`${chooser || `<b>${merc.name}</b>`}
            ${away ? `<div style="font-size:0.85rem;">${CellariumSystem.mercenaryAwayText(merc)}</div>${CellariumSystem.renderTonic(merc)}` : ''}
            ${SubterraneumBridge.renderEntry(merc)}
            <div style="margin-top:14px;">${this._btn(`MercenaryBattle.openPatrol('${merc.id}')`, '🗺️ ' + t('mercBattle.ui.patrol'), !!away)}</div>
            ${this._note(t('mercBattle.ui.patrolNote').replace('{f}', MercenaryBattle.PATROL_FATIGUE).replace('{n}', VigorSystem.VIGOR_THRESHOLD_HEAVY))}`)
            + (men.length < CellariumSystem.mercenaryPlaces() ? `<div style="font-size:0.8rem; opacity:0.75; text-align:center;">${t('mercenaries.room')}</div>` : '');
    },

    _renderBag: function () {
        const open = SubterraneumBridge.isOpen() && this._state().open;
        const supplies = open ? open.supplies : this.supplies(), tool = open ? open.tools[0] || '' : this.tool();
        const cells = [];
        Object.keys(this.BAG).forEach(id => {
            const { icon, stack, free } = this.BAG[id];
            for (let n = free ? this._free(id) : supplies[id]; n > 0; n -= stack) cells.push([icon, Math.min(n, stack), this._bagName(id)]);
        });
        if (tool) cells.push([ItemsDB[tool].icon, 1, iName(tool)]);
        const row = (icon, name, note, control) => `<div style="display:flex; align-items:center; gap:10px; padding:8px 0; border-top:1px solid rgba(197,160,89,0.25);">
            <span style="font-size:1.3rem;">${icon}</span><span style="flex:1; min-width:0; font-size:0.85rem;">${name}<span style="display:block; font-size:0.72rem; opacity:0.7;">${note}</span></span>${control}</div>`;
        const step = (id, d, label) => `<button type="button" class="filter-btn" style="min-width:38px; padding:8px 0; text-align:center;" aria-label="${label}: ${iName(id)}" data-step="${id}${d}" ${supplies[id] + d < 0 || supplies[id] + d > this._most(id) ? 'disabled' : ''} onclick="RetinueSystem.setPlan('${id}', ${supplies[id] + d})">${d > 0 ? '+' : '−'}</button>`;
        const tools = this._tools();
        return this._box(`<div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:8px;"><b>${t(open ? 'retinue.bagBelow' : 'retinue.bagPlan')}</b><span>${t('retinue.places')} <b data-testid="bag-places">${cells.length}/${this.BAG_PLACES}</b></span></div>
            <div style="display:grid; grid-template-columns:repeat(6, 1fr); gap:6px; margin-bottom:12px;">
                ${Array.from({ length: this.BAG_PLACES }, (_, i) => cells[i]
                    ? `<div title="${cells[i][2]}" style="position:relative; height:46px; line-height:46px; text-align:center; font-size:1.4rem; border:2px solid rgba(197,160,89,0.6); border-radius:6px; background:rgba(197,160,89,0.12);">${cells[i][0]}<b style="position:absolute; right:4px; bottom:1px; font-size:0.72rem; line-height:1.2;">${cells[i][1]}</b></div>`
                    : '<div aria-hidden="true" style="height:46px; border:2px dashed rgba(197,160,89,0.3); border-radius:6px;"></div>').join('')}
            </div>
            ${Object.keys(supplies).map(id => row(this.BAG[id].icon, iName(id), open ? '' : t('retinue.inStores').replace('{n}', Math.floor(GameState.inventory[id] || 0)) + ' · ' + t('retinue.most').replace('{n}', SubterraneumBridge.SUPPLIES[id]),
                open ? `<b>×${supplies[id]}</b>` : `${step(id, -1, t('retinue.less'))}<b data-plan="${id}" style="min-width:16px; text-align:center;">${supplies[id]}</b>${step(id, 1, t('retinue.more'))}`)).join('')}
            ${row('⛏️', t('retinue.pickaxe'), tools.length || open ? t('retinue.pickaxeNote') : t('retinue.pickaxeNone'), open ? `<b>${tool ? '×1' : '×0'}</b>` : '')}
            ${open || !tools.length ? '' : `<div style="display:flex; flex-wrap:wrap; gap:6px; padding-bottom:10px;">${tools.concat('').map(id => `<button type="button" class="filter-btn ${id === tool ? 'active' : ''}" aria-pressed="${id === tool}" data-tool="${id}" onclick="RetinueSystem.setPlan('tool', '${id}')">${id ? iName(id) : t('retinue.leaveHome')}</button>`).join('')}</div>`}
            ${Object.keys(this.BAG).filter(id => this.BAG[id].free).map(id => row(this.BAG[id].icon, this._bagName(id), t(this._free(id) < this.BAG[id].free ? 'retinue.freeChest' : 'retinue.free'), `<b>×${this._free(id)}</b>`)).join('')}`)
            + this._note(t(open ? 'retinue.bagLocked' : 'retinue.bagNote'));
    },
    // The chest below already holds some: only the rest is given
    _free: function (id) { return Math.max(0, this.BAG[id].free - ((this._state().chest || {})[id] || 0)); },
    _bagName: function (id) { return this.BAG[id].free ? t('retinue.' + id) : iName(id); },

    _renderGear: function () {
        const id = this._who, worn = this.worn(id), own = this._own(id), locked = this._locked(id);
        const row = (piece, small, control, dim) => `<div style="display:flex; align-items:center; gap:10px; ${dim ? 'margin:8px 0 0 14px; font-size:0.82rem;' : ''}">
            <span style="flex:none; width:38px; height:38px; line-height:36px; text-align:center; font-size:1.25rem; border:2px ${piece ? 'solid rgba(197,160,89,0.6)' : 'dashed rgba(197,160,89,0.35)'}; border-radius:6px;">${piece ? this._pieceIcon(piece) : ''}</span>
            <span style="flex:1; min-width:0; font-size:0.85rem; line-height:1.35;">${small}<b>${piece ? this._pieceName(piece) : t('subterraneum.nothing')}</b>${piece ? `<span style="display:block; font-size:0.72rem; opacity:0.75;">${t('retinue.fx_' + piece)}</span>` : ''}</span>${control}</div>`;
        // Kunka stays above, where only a weapon counts
        const below = !!SubterraneumBridge.BODIES[id];
        const slots = Object.keys(own).filter(slot => below || slot === 'weapon').map(slot => {
            const options = Object.keys(this.PIECES).filter(p => this.PIECES[p].slot === slot && this._canWear(id, p) && GameState.inventory[p] > 0 && worn[slot] !== p);
            return this._box(row(worn[slot], `<span style="display:block; font-size:0.7rem; opacity:0.65;">${t('retinue.slot_' + slot)}</span>`,
                worn[slot] !== own[slot] ? this._btn(`RetinueSystem.takeOff('${id}', '${slot}')`, t('retinue.takeOff'), locked) : '')
                + options.map(p => {
                    const holder = this._holder(p), now = below && this.ac(id), then = below && this.ac(id, { [slot]: p });
                    const extra = [now !== then ? `${t('retinue.defence')} ${now} → ${then}` : '', holder ? t('retinue.has').replace('{name}', this._name(holder)) : ''].filter(Boolean).join(' · ');
                    return row(p, '', this._btn(`RetinueSystem.putOn('${id}', '${p}')`, t('retinue.putOn'), locked || (holder && this._locked(holder))), true)
                        + (extra ? `<div style="margin-left:62px; font-size:0.72rem; opacity:0.75;">${extra}</div>` : '');
                }).join(''));
        }).join('');
        let tonic = '';
        if (id === 'player') {
            const c = (GameState.equipment || {}).consumable, have = Math.floor(GameState.inventory.stamina_tonic || 0);
            tonic = this._box(`<div style="display:flex; align-items:center; gap:10px;"><span style="font-size:1.3rem;">⚡</span><span style="flex:1; font-size:0.85rem;"><span style="display:block; font-size:0.7rem; opacity:0.65;">${t('retinue.forPatrol')}</span><b>${iName('stamina_tonic')} ×${c ? c.qty : 0}</b><span style="display:block; font-size:0.72rem; opacity:0.75;">${t('retinue.inStores').replace('{n}', have)}</span></span>
                ${c ? this._btn('PersonaSystem.unequipConsumable()', t('retinue.giveBack')) : this._btn('PersonaSystem.equipConsumable()', t('retinue.take'), !have)}</div>`);
        }
        return (locked ? `<div style="font-size:0.82rem; margin-bottom:8px;">🔒 ${t('retinue.gearLocked')}</div>` : '') + slots + tonic
            + this._note((id === 'player' ? t('retinue.staffNote') + ' ' : '') + t('retinue.gearNote'));
    },

    _renderSheet: function () {
        const id = this._who, merc = CellariumSystem.mercenary(id), worn = this.worn(id);
        const above = `<div style="font-size:0.82rem;"><b>${t('retinue.above')}</b><br>❤️ ${merc ? merc.max : 60} · ${this._pieceName(worn.weapon)}: ${t('retinue.fx_' + worn.weapon)}</div>`
            + (merc ? this._note('✦ ' + (GameState.settings.language === 'en' ? merc.ability_en : merc.ability)) : '');
        if (!SubterraneumBridge.BODIES[id]) return this._box(above) + this._note(t('subterraneum.onlyMen').replace('{name}', merc.name));
        const b = SubterraneumBridge.body(id), top = b.notches === SubterraneumBridge.MAX_NOTCHES, all = SubterraneumBridge.LEVEL_NOTCHES, cut = top ? all : b.notches % all;
        const [sil, obr] = SubterraneumBridge.BODIES[id].stats || [];
        const stats = merc ? Object.assign({ sil: sil, obr: obr }, this.STATS.man) : Object.assign({}, this.STATS.player);
        if (!merc) this.lifeOn().forEach(s => { stats[s] += 1; });
        Object.values(worn).forEach(p => { stats.vul += (this.PIECES[p] || {}).vul || 0; });
        const tile = (label, value) => `<div style="padding:8px 2px; text-align:center; border:1px solid rgba(197,160,89,0.35); border-radius:6px;"><span style="display:block; font-size:0.7rem; opacity:0.7;">${label}</span><b>${value}</b></div>`;
        return this._box(`<b style="font-size:0.82rem;">🕯️ ${t('subterraneum.entryTitle')}</b>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin:8px 0;">${tile(t('retinue.health'), b.hp)}${tile(t('retinue.defence'), this.ac(id))}${tile(t('retinue.level'), b.level + '/3')}</div>
            <div style="font-size:0.8rem;">${t('retinue.notches')}
                <span aria-label="${cut}/${all}" style="white-space:nowrap; margin-left:4px;">${Array.from({ length: all }, (_, i) => `<i data-notch="${i < cut ? 1 : 0}" style="display:inline-block; width:5px; height:13px; margin-right:4px; vertical-align:-2px; border-radius:2px; border:1px solid #8a5a2b;${i < cut ? ' background:#8a5a2b;' : ' opacity:0.45;'}"></i>`).join('')}</span></div>
            ${this._note(top ? t('subterraneum.bodyTop') : t('subterraneum.bodyNext').replace('{xp}', b.next))}
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin-top:10px;">${Object.keys(stats).map(s => tile(t('retinue.stat_' + s), (stats[s] < 0 ? '−' : '+') + Math.abs(stats[s]))).join('')}</div>`)
            + (merc ? '' : this._renderLife())
            + this._box(above);
    },
    _renderLife: function () {
        const inf = (GameState.persona || {}).influence || {}, en = GameState.settings.language === 'en';
        const rows = this.life().map(({ stat, have, need, ill, on }) => {
            const from = t('retinue.life_' + stat).replace('{village}', Math.floor(inf.village || 0)).replace('{church}', Math.floor(inf.church || 0)).replace('{scholars}', Math.floor(inf.scholars || 0));
            const illness = ill && (HealthConditionsDB[ill] || {})[en ? 'name_en' : 'name'];
            return `<div data-life="${stat}" data-on="${on ? 1 : 0}" style="padding:9px 0; border-top:1px solid rgba(197,160,89,0.25); font-size:0.82rem; line-height:1.4;">
                <div style="display:flex; justify-content:space-between; gap:8px;"><b>${on ? '✦ ' : ''}${t('retinue.stat_' + stat)} ${on ? '+1' : ''}</b><b>${have}/${need}</b></div>
                <div style="height:5px; margin:4px 0; background:rgba(0,0,0,0.12); border-radius:3px;"><div style="height:100%; width:${Math.min(100, Math.round(have / need * 100))}%; background:${on ? '#5a9a5a' : 'var(--accent-gold)'}; border-radius:3px;"></div></div>
                <div style="font-size:0.75rem; opacity:0.8;">${from} ${t('retinue.lifeFx_' + stat)}</div>
                ${ill ? `<div style="font-size:0.75rem;">🤒 ${t('retinue.lifeIll').replace('{illness}', illness || ill)}</div>` : ''}</div>`;
        }).join('');
        return this._box(`<b style="font-size:0.82rem;">⛪ ${t('retinue.life')}</b>${this._note(t(SubterraneumBridge.isOpen() ? 'retinue.lifeBelow' : 'retinue.lifeNote'))}<div style="margin-top:8px;">${rows}</div>`);
    },
};

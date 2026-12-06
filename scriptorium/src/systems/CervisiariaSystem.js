// ═══════════════════════════════════════════════════════════════════════════
// CERVISIARIA SYSTEM — velkovýroba piva (uvnitř Pivovar tabu). Mirror
// CheeseSystem.js (fresh→mature→aged, aged volitelný), ale s JEDNÍM
// rozdílem: finální fáze nemapuje na "baseType_phase" příponu jako sýr,
// ale na HOLÉ jméno itemu (prima_cervisia / cervisia_nigra) — musí sedět
// s existujícím Athanor itemem a s GuildsDB.affectedGoods (šenkovní
// právo reguluje prodej "prima_cervisia", ne "prima_cervisia_mature").
// pivovar-velkovyroba-mrd.md v0.7 (7.9.2026), schváleno Bouvard.
//
// Gate: tech_braxatio (prima_cervisia) / tech_braxatio_nigra (cervisia_nigra).
// Render se volá z CellariumSystem.renderPivovarTab(), NE jako vlastní tab.
// ═══════════════════════════════════════════════════════════════════════════

const CervisiariaSystem = {

    DAY_MS: 24 * 60 * 60 * 1000,

    // Nástřel čísla — mirror CHEESE_TYPES řádu, podloženo historickým
    // podkladem (Unger): "3-7 dní" kvašení, "týdny" pro silnější piva.
    CERVISIA_TYPES: {
        prima_cervisia: { matureDays: 5, agedDays: null },  // slabé, rychlá spotřeba
        cervisia_nigra: { matureDays: 7, agedDays: 14 },     // silné, kvašení + zrání
    },

    isActive: function (baseType) {
        if (baseType === 'cervisia_nigra') {
            return !!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_braxatio_nigra'));
        }
        return !!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_braxatio'));
    },

    _ensureState: function () {
        if (!GameState.cervisiaInstances) GameState.cervisiaInstances = [];
        return GameState.cervisiaInstances;
    },

    // Voláno z recipe craft hooku PO JEDNÉ INSTANCI NA KUS (craftQty×), viz
    // InventoryManager.craft. Počítadlo várek tady NESMÍ být — jedna várka
    // by se počítala 6× (oprava 6.12.2026, schváleno Bouvard).
    registerInstance: function (baseType) {
        this._ensureState().push({ baseType: baseType, createdAt: Date.now(), phase: 'fresh' });
    },

    // Voláno z craft hooku JEDNOU za várku. Praxí-počítadlo pro tech_braxatio_nigra
    // gate (InventoryManager.study) — počítá VELKÉ várky Prima Cervisia, ne kusy
    // a ne Athanor várky (jiný účel než athanorBeerCraftCount).
    registerBrew: function (baseType) {
        if (baseType === 'prima_cervisia') {
            GameState.cervisiariaBrewCount = (GameState.cervisiariaBrewCount || 0) + 1;
        }
    },

    // Vrátí finální itemId pro danou fázi — bare jméno na konci řetězu
    // (mature když agedDays===null, jinak aged), jinak baseType_phase.
    _itemIdForPhase: function (baseType, phase) {
        const def = this.CERVISIA_TYPES[baseType];
        const isFinal = (phase === 'mature' && !def.agedDays) || (phase === 'aged');
        return isFinal ? baseType : (baseType + '_' + phase);
    },

    dailyTick: function () {
        // One-time starter yeast. brew_* recipes need 1 kvasnice and return it as a
        // byproduct, but nothing granted the first one when tech_fermentum came via
        // Athanor practice / book / paid research. Runs before the isActive guard so
        // it also reaches saves that already have tech_fermentum.
        if (!GameState.flags) GameState.flags = {};
        if (!GameState.flags.fermentumStarterGiven
            && GameState.researchedTechs && GameState.researchedTechs.includes('tech_fermentum')) {
            GameState.flags.fermentumStarterGiven = true;
            if ((GameState.inventory.kvasnice || 0) < 1 && typeof Game !== 'undefined' && Game.addItem) {
                Game.addItem('kvasnice', 1);
                if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                    NotificationSystem.panel('🥣 ' + t('brewery.yeastStarter'), 'info');
                }
                if (typeof Game !== 'undefined' && Game.save) Game.save();
            }
        }
        if (!(this.isActive('prima_cervisia') || this.isActive('cervisia_nigra'))) return;
        if (!GameState.cervisiaTick) GameState.cervisiaTick = { lastTick: 0 };
        const now = Date.now();
        if (now - (GameState.cervisiaTick.lastTick || 0) < this.DAY_MS) return;
        GameState.cervisiaTick.lastTick = now;

        const list = this._ensureState();
        let advanced = 0;
        list.forEach(inst => {
            const def = this.CERVISIA_TYPES[inst.baseType];
            if (!def) return;
            const ageMs = now - inst.createdAt;
            if (inst.phase === 'fresh' && ageMs >= def.matureDays * this.DAY_MS) {
                this._advance(inst, 'mature');
                advanced++;
            } else if (inst.phase === 'mature' && def.agedDays && ageMs >= def.agedDays * this.DAY_MS) {
                this._advance(inst, 'aged');
                advanced++;
            }
        });

        // Hotové instance už nic nedělají — pivo samo žije v inventáři (bare item
        // prima_cervisia / cervisia_nigra), instance jen hlídala fáze. Zahodit je,
        // ať sav i tenhle cyklus nerostou donekonečna. Nezná-li se baseType, nechat.
        const before = list.length;
        GameState.cervisiaInstances = list.filter(inst => {
            const def = this.CERVISIA_TYPES[inst.baseType];
            return !def || inst.phase !== (def.agedDays ? 'aged' : 'mature');
        });
        const pruned = before - GameState.cervisiaInstances.length;

        if (advanced > 0) {
            if (typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                NotificationSystem.panel('🍺 ' + t('brewery.matured').replace('{n}', advanced), 'info');
            }
        }
        if ((advanced > 0 || pruned > 0) && typeof Game !== 'undefined' && Game.save) Game.save();
    },

    _advance: function (inst, newPhase) {
        const oldId = this._itemIdForPhase(inst.baseType, inst.phase);
        const newId = this._itemIdForPhase(inst.baseType, newPhase);
        if ((GameState.inventory[oldId] || 0) > 0) {
            GameState.inventory[oldId] -= 1;
            GameState.inventory[newId] = (GameState.inventory[newId] || 0) + 1;
        }
        inst.phase = newPhase;
    },

    // ── UI — sub-sekce uvnitř Pivovar tabu. Karty jsou grid položky (rozložení
    // dělá CellariumSystem.renderPivovarTab): "Vařit" + jedna hero karta na druh
    // piva. Instance = 1 kus, takže se pro zobrazení seskupují do várek
    // (BatchGroup) a hotové kusy se nevykreslují (počet bere z inventáře).
    // Texty v i18n (brewery.*). ───────────────────────────────────────────────
    render: function () {
        if (!(this.isActive('prima_cervisia') || this.isActive('cervisia_nigra'))) return '';
        return this._renderBrewCard()
            + this._renderTypeCard('prima_cervisia')
            + this._renderTypeCard('cervisia_nigra');
    },

    setBatchesOpen: function (baseType, open) {
        if (!GameState.ui) GameState.ui = {};
        if (!GameState.ui.brewBatchesOpen) GameState.ui.brewBatchesOpen = {};
        GameState.ui.brewBatchesOpen[baseType] = !!open;
        Game.save();
    },

    _renderBrewCard: function () {
        const brewRecipeIds = ['brew_prima_cervisia', 'brew_cervisia_nigra'];
        const brewRecipes = brewRecipeIds
            .map(id => (typeof RecipesDB !== 'undefined') ? RecipesDB.find(r => r.id === id) : null)
            .filter(r => r && (!r.locked || (GameState.unlockedRecipes || []).includes(r.id)));
        if (brewRecipes.length === 0) return '';

        let h = `<div style="background:rgba(0,0,0,0.05); padding:14px; border-radius:10px; border-left:3px solid var(--accent-gold);">`;
        h += `<h4 style="margin:0 0 10px 0; color:var(--ink-primary);">🍺 ${t('brewery.brew')}</h4>`;
        h += `<div style="display:grid; grid-template-columns:1fr; gap:6px;">`;
        brewRecipes.forEach(r => {
            const prod = (typeof ItemsDB !== 'undefined') ? ItemsDB[r.output] : null;
            if (!prod) return;
            let can = true; let reqStr = '';
            Object.entries(r.req).forEach(([id, amt]) => {
                const has = InventoryManager.reqHave(id);
                const missing = (amt > 0 && has < amt) || (amt === 0 && !has);
                if (missing) can = false;
                const nm = (typeof iName === 'function') ? iName(id) : id;
                reqStr += `${amt === 0 ? t('brewery.reqLabel') : amt + 'x'} ${nm}, `;
            });
            reqStr = reqStr.slice(0, -2);
            const outName = (typeof iName === 'function') ? iName(r.output) : r.output;
            h += `<div style="background:rgba(255,255,255,0.4); padding:10px; border-radius:8px; border:1px solid rgba(197,160,89,0.3);">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                      <div>
                        <div style="font-size:0.82rem; font-weight:bold;">${prod.icon} ${outName}</div>
                        <div style="font-size:0.7rem; opacity:0.65;">${reqStr}</div>
                      </div>
                      <button class="craft-btn" onclick="Game.craft('${r.id}')" ${can ? '' : 'disabled'} style="font-size:0.75rem; white-space:nowrap;">🍺 ${t('brewery.brew')}</button>
                    </div>
                  </div>`;
        });
        h += `</div></div>`;
        return h;
    },

    // Hero karta jednoho druhu piva: pipeline s počty dávek, nejbližší událost,
    // a (jen při >1 várce) sbalený seznam várek.
    _renderTypeCard: function (baseType) {
        const def = this.CERVISIA_TYPES[baseType];
        if (!def || !this.isActive(baseType)) return '';
        const finalPhase = def.agedDays ? 'aged' : 'mature';
        const pending = this._ensureState().filter(i => i.baseType === baseType && i.phase !== finalPhase);
        const stock = GameState.inventory[baseType] || 0;
        if (pending.length === 0 && stock === 0) return '';

        const now = Date.now();
        const nFresh = pending.filter(i => i.phase === 'fresh').length;
        const nMature = pending.length - nFresh;

        const batches = BatchGroup.cluster(pending, i => i.phase).map(b => {
            const target = (b.first.phase === 'fresh') ? def.matureDays : def.agedDays;
            const ageDays = (now - b.createdAt) / this.DAY_MS;
            return {
                count: b.count,
                label: t(b.first.phase === 'fresh' ? 'brewery.toMature' : 'brewery.toAged'),
                pct: Math.min(100, Math.round(ageDays / target * 100)),
                remainDays: Math.max(0, Math.ceil(target - ageDays)),
                remain: target - ageDays,
            };
        }).sort((a, b) => a.remain - b.remain);

        const chip = (label, n) => `<span style="padding:3px 10px; border-radius:14px; font-size:0.76rem; background:rgba(255,255,255,0.4); border:1px solid rgba(197,160,89,${n > 0 ? '0.7' : '0.25'}); opacity:${n > 0 ? '1' : '0.5'}; white-space:nowrap;">${label} <strong>${n}</strong></span>`;
        const arrow = `<span style="opacity:0.4;">›</span>`;
        const chips = [chip(t('brewery.phaseFresh'), nFresh)];
        if (def.agedDays) chips.push(chip(t('brewery.phaseMature'), nMature));
        chips.push(chip(t('brewery.phaseStock'), stock));

        const name = (typeof iName === 'function') ? iName(baseType) : baseType;
        let h = `<div style="background:rgba(0,0,0,0.05); padding:14px; border-radius:10px; border-left:3px solid var(--accent-gold);">`;
        h += `<div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px; margin-bottom:10px;">
                <h4 style="margin:0; color:var(--ink-primary);">🍺 ${name} <span style="font-weight:normal; font-size:0.76rem; opacity:0.6;">${t('brewery.kind_' + baseType)}</span></h4>
                ${pending.length > 0 ? `<span style="font-size:0.74rem; opacity:0.65; white-space:nowrap;">${t('brewery.inProgress').replace('{n}', pending.length)}</span>` : ''}
              </div>`;
        h += `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-bottom:10px;">${chips.join(arrow)}</div>`;

        if (batches.length > 0) {
            const n = batches[0];
            h += `<div style="font-size:0.72rem; opacity:0.6; margin-bottom:3px;">${t('brewery.nearest')}</div>`;
            h += BatchGroup.row(n);
        }

        if (batches.length > 1) {
            const open = !!(GameState.ui && GameState.ui.brewBatchesOpen && GameState.ui.brewBatchesOpen[baseType]);
            h += `<details ${open ? 'open' : ''} ontoggle="CervisiariaSystem.setBatchesOpen('${baseType}', this.open)" style="margin-top:8px;">`;
            h += `<summary style="cursor:pointer; font-size:0.78rem; opacity:0.8; user-select:none;">${t('brewery.batches')} (${batches.length})</summary>`;
            h += `<div style="padding-top:8px;">${batches.map(b => BatchGroup.row(b)).join('')}</div>`;
            h += `</details>`;
        }
        h += `</div>`;
        return h;
    },
};

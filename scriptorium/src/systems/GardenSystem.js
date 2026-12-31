// ═══════════════════════════════════════════════════════════════════════════
// GardenSystem — Zahrada, Dvůr, Sad, Apiarium, Piscina, Studna
// ═══════════════════════════════════════════════════════════════════════════

const GardenSystem = {

    // ════════════════════════════════════════════════════════════════════════
    // GAME LOGIC — Sad, Apiarium, Piscina, Dvůr
    // ════════════════════════════════════════════════════════════════════════

    // plantTree odstraněno (19.8.2026) — mrtvá duplicita, tlačítko vždy
    // volalo Game.plantTree() (core/game.js přes GardenManager.js po Kroku 2
    // D3), tahle kopie se nikdy nespustila. Viz refactoring-audit-mrd-19-8-2026.md.

    fellTree: function(slotIdx) {
        if (!GameState.orchard) return;
        const slot = GameState.orchard[slotIdx];
        if (slot.state === 'empty') return;

        // Prerekvizita: sekera (kamenná nebo železná)
        const axe = ['iron_axe', 'stone_axe'].find(a => (GameState.inventory[a] || 0) > 0);
        if (!axe) {
            const lang = (GameState.settings && GameState.settings.language) || 'cs';
            UI.notify(lang === 'en' ? '🪓 You need an axe to fell trees.' : '🪓 Pro kácení potřebuješ sekeru.', true);
            return;
        }

        // Výnos: log (kulatina) + stick
        const isMature = slot.state === 'mature';
        const logQty   = isMature ? (Math.random() < 0.4 ? 3 : 2) : 1;
        const stickQty = isMature ? 3 : 1;

        Game.addItem('log',   logQty);
        Game.addItem('stick', stickQty);

        // Opotřebení sekery
        GardenSystem.useToolCharge(axe);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1.0);

        slot.state = 'empty';
        slot.treeType = null;
        slot.plantedAt = 0;
        slot.lastHarvestAt = 0;
        Game.save();
        GardenSystem.renderOrchard();
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const msg = lang === 'en'
            ? '🪓 Tree felled: +' + logQty + ' log, +' + stickQty + ' stick.'
            : '🪓 Strom pokácen: +' + logQty + ' kulatina, +' + stickQty + ' větve.';
        UI.notify(msg);
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // 19 metod odstraněno (19.8.2026) — mrtvé duplicity Piscina/Gallinarium/Ovile,
    // stejný vzorec jako feedPiscina výše (10.8.2026): tlačítka vždy volala živé
    // Game.* verze (core/game.js, po Kroku 2 přes PiscinaManager.js), tyhle kopie
    // se nikdy nespustily. Odstraněno: buildPiscina, addFry, transferFry,
    // harvestCarp, checkPiscinaGrowth, checkOrchardGrowth, buildHenhouse, addHen,
    // startNesting, slaughterChick, slaughterHen, collectHenhouse, buildSheepfold,
    // addSheep, startBreeding, slaughterLamb, slaughterSheep, collectSheepfold,
    // checkFarmyardProduction. Viz refactoring-audit-mrd-19-8-2026.md §Krok 2.
    // ═══════════════════════════════════════════════════════════════════════════

    // ════════════════════════════════════════════════════════════════════════
	// (Krmný systém žije v core/game.js — Game.checkAnimalFeeding())

	// ─── TOOL USES SYSTÉM ──────────────────────────────────────────────────────
	useToolCharge: function(itemId) {
		const item = ItemsDB[itemId];
		if (!item || !item.maxUses) return; // Nástroj bez maxUses — nespotřebovává se (pestle atd.)

		if (!GameState.toolUses) GameState.toolUses = {};
		if (GameState.toolUses[itemId] === undefined) {
			GameState.toolUses[itemId] = item.maxUses;
		}

		GameState.toolUses[itemId]--;
		const remaining = GameState.toolUses[itemId];
		const lang = (GameState.settings && GameState.settings.language) || 'cs';
		const name = (typeof iName === 'function') ? iName(itemId) : itemId;

		if (remaining <= 0) {
			// Nástroj se opotřeboval
			const wornId = 'worn_' + itemId; // worn_iron_axe atd.
			if (itemId.startsWith('worn_') && item.tier === 'iron') {
				// Worn iron po 3 použitích → nenávratně zničen
				Game.removeItem(itemId, 1);
				delete GameState.toolUses[itemId];
				UI.notify((lang==='en' ? '💀 ' + name + ' destroyed beyond repair.' : '💀 ' + name + ' — nenávratně zničena.'), true);
				if (typeof NotificationSystem !== 'undefined') {
					NotificationSystem.panel((lang==='en' ? '💀 ' + name + ' destroyed. Craft new tools.' : '💀 ' + name + ' zničena. Vykov nové nástroje.'), 'warning');
				}
			} else if (item.tier === 'iron' && ItemsDB[wornId]) {
				// Iron → degradace na worn
				Game.removeItem(itemId, 1);
				Game.addItem(wornId, 1);
				delete GameState.toolUses[itemId];
				UI.notify((lang==='en' ? name + ' worn out — repair it.' : name + ' se opotřebovala — oprav ji.'), true);
				if (typeof NotificationSystem !== 'undefined') {
					NotificationSystem.panel((lang==='en' ? '🔧 ' + name + ' worn out. Needs repair.' : '🔧 ' + name + ' opotřebována. Potřebuje opravu.'), 'system');
				}
			} else {
				// Stone → smazat
				Game.removeItem(itemId, 1);
				delete GameState.toolUses[itemId];
				UI.notify((lang==='en' ? name + ' broke.' : name + ' se zlomila.'), true);
			}
		} else if (remaining > 0) {
			if (itemId.startsWith('worn_') && item.tier === 'iron') {
				// Worn nástroj — varování při každém použití
				UI.notify((lang==='en'
					? '⚠️ ' + name + ': ' + remaining + ' use(s) before destruction!'
					: '⚠️ ' + name + ': ještě ' + remaining + '× než se zničí!'), true);
				if (typeof NotificationSystem !== 'undefined') {
					NotificationSystem.panel((lang==='en'
						? '⚠️ ' + name + ': ' + remaining + ' use(s) left — repair or replace!'
						: '⚠️ ' + name + ': zbývají ' + remaining + ' použití — oprav nebo vykov nové!'), 'warning');
				}
			} else if (remaining === 3) {
				// Varování před koncem pro normální nástroje
				UI.notify((lang==='en' ? '⚠️ ' + name + ': ' + remaining + ' uses left.' : '⚠️ ' + name + ': zbývají ' + remaining + ' použití.'));
			}
		}
	},

	buildStorage: function(type) {
		const lang = (GameState.settings && GameState.settings.language) || 'cs';
		if (!GameState.storage) GameState.storage = { almarium: {built:false}, cella: {built:false}, horreum: {built:false}, fabrica: {built:false} };
		if (!GameState.storage.fabrica) GameState.storage.fabrica = {built:false};
		if (!GameState.storage.transactions) GameState.storage.transactions = [];
		if (type === 'cella' && !GameState.storage.almarium.built) {
			UI.notify(lang==='en' ? 'Build Almarium first.' : 'Nejprve postav Almarium.', true); return;
		}
		if (type === 'horreum' && !GameState.storage.cella.built) {
			UI.notify(lang==='en' ? 'Build Cella first.' : 'Nejprve postav Cellu.', true); return;
		}
		if (GameState.storage[type] && GameState.storage[type].built) {
			UI.notify(lang==='en' ? 'Already built.' : 'Jiz postaveno.', true); return;
		}
		const costs = {
			almarium: { plank: 6, rope: 3, leather: 2 },
			cella:    { cut_stone: 12, rope: 5, chalk: 4 },
			horreum:  { cut_stone: 20, plank: 10, glue: 4, rope: 6 },
			fabrica:  { rock: 30, plank: 15, charcoal: 10, anvil: 1 },
		};
		const cost = costs[type];
		if (!cost) return;
		for (const [item, amt] of Object.entries(cost)) {
			if ((GameState.inventory[item] || 0) < amt) {
				const itemName = (typeof iName === 'function') ? iName(item) : item;
				UI.notify((lang==='en'?'Not enough: ':'Nedostatek: ')+itemName+' x'+amt, true); return;
			}
		}
		for (const [item, amt] of Object.entries(cost)) { Game.removeItem(item, amt); }
		GameState.storage[type].built = true;
		Game.save();
		const names = { almarium: 'Almarium', cella: 'Cella', horreum: 'Horreum', fabrica: 'Fabrica' };
		const n = names[type];
		UI.notifyPanel('🏗️ ' + (lang==='en' ? n+' built.' : n+' postaveno.'), 'system');
		Game.addKronikaEntry('important', n+' postaveno.', n+' built.', n+' aedificatum est.');
		// BUG #7 fix — re-render Buildings tabu po stavbě
		if (typeof CellariumSystem !== 'undefined') {
			if (!GameState.ui) GameState.ui = {};
			GameState.ui.cellariumEntity = 'buildings';
			const _cel = document.getElementById('cellarium-content');
			if (_cel) _cel.outerHTML = CellariumSystem.renderCellariumContent();
		}
	},

    // ════════════════════════════════════════════════════════════════════════
    // UI RENDER — Zahrada, Dvůr, Sad, Apiarium, Piscina
    // ════════════════════════════════════════════════════════════════════════

    _activeTab: 'dvur',

    switchGardenTab: function(tab, btn) {
        document.getElementById('garden-tab-zahony').style.display   = tab === 'zahony'   ? '' : 'none';
        document.getElementById('garden-tab-sad').style.display      = tab === 'sad'      ? '' : 'none';
        document.getElementById('garden-tab-apiarium').style.display = tab === 'apiarium' ? '' : 'none';
        document.getElementById('garden-tab-dvur').style.display     = tab === 'dvur'     ? '' : 'none';
        document.getElementById('garden-tab-piscina').style.display  = tab === 'piscina'  ? '' : 'none';
        const poleEl = document.getElementById('garden-tab-pole');
        if (poleEl) poleEl.style.display = tab === 'pole' ? '' : 'none';
        const vineaEl = document.getElementById('garden-tab-vinohrad');
        if (vineaEl) vineaEl.style.display = tab === 'vinohrad' ? '' : 'none';
        const chmelEl = document.getElementById('garden-tab-chmelnice');
        if (chmelEl) chmelEl.style.display = tab === 'chmelnice' ? '' : 'none';
        this._activeTab = tab;
        document.querySelectorAll('#screen-garden .filter-btn').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');
        if (tab === 'zahony')   GardenSystem.renderGarden();
        if (tab === 'dvur')     GardenSystem.renderFarmyard();
        if (tab === 'sad')      GardenSystem.renderOrchard();
        if (tab === 'apiarium') GardenSystem.renderApiary();
        if (tab === 'piscina')  GardenSystem.renderPiscina();
        if (tab === 'pole')     GardenSystem.renderFieldTab();
        if (tab === 'vinohrad') GardenSystem.renderVinohrad();
        if (tab === 'chmelnice') GardenSystem.renderChmelnice();
        // Kočka — init při prvním otevření Zahrady + kontrola, zda sídlí na tomto subtabu
        if (typeof ScriptoriumCat !== 'undefined') { ScriptoriumCat.show(); ScriptoriumCat.onTabSwitch(); }
        ViewMemory.mark('garden', tab);
    },

    renderFarmyard: function() {
        if (typeof FarmyardSystem !== 'undefined') {
            FarmyardSystem.renderFarmyard();
        }
    },

    // Stub delegace — vše farmyard přesunuto do FarmyardSystem.js

    _dvurTab: 'kurnik',
    switchDvurTab: function(tab) {
        if (typeof FarmyardSystem !== 'undefined') { FarmyardSystem.switchDvurTab(tab); }
    },
    buildAnimalPen: function(pen) { if (typeof FarmyardSystem !== 'undefined') FarmyardSystem.buildAnimalPen(pen); },
    placeAnimal: function(pen)    { if (typeof FarmyardSystem !== 'undefined') FarmyardSystem.placeAnimal(pen); },
    slaughterRabbit: function()   { if (typeof FarmyardSystem !== 'undefined') FarmyardSystem.slaughterRabbit(); },
    collectGoatMilk: function()   { if (typeof FarmyardSystem !== 'undefined') FarmyardSystem.collectGoatMilk(); },
    feedAcorn: function(i)        { if (typeof FarmyardSystem !== 'undefined') FarmyardSystem.feedAcorn(i); },
    slaughterPig: function(i)     { if (typeof FarmyardSystem !== 'undefined') FarmyardSystem.slaughterPig(i); },
    _animalCanBuild: function(c)  { return typeof FarmyardSystem !== 'undefined' ? FarmyardSystem._animalCanBuild(c) : false; },
    _ensureAnimals: function()    { if (typeof FarmyardSystem !== 'undefined') FarmyardSystem._ensureAnimals(); },
    ANIMAL_CFG: {},
    DVUR_TABS: [
        { id: 'kurnik',     icon: '🐔', tech: null },
        { id: 'ovcin',      icon: '🐑', tech: null },
        { id: 'kralikarna', icon: '🐇', tech: 'tech_cuniculi' },
        { id: 'kozi',       icon: '🐐', tech: 'tech_caprile' },
        { id: 'chlev',      icon: '🐖', tech: 'tech_suile' },
        { id: 'staj',       icon: '🐎', tech: 'tech_stabulum' },
        { id: 'oslarna',    icon: '🫏', tech: 'tech_asinus' },
        { id: 'studna',     icon: '🚰', tech: null },
    ],


    // PISCINA (Rybník) — renderPiscina
    // ═══════════════════════════════════════════════════════════════════════════
    // ── Pond scene helpers (pond-audit O61-3): stable (seeded) fish, ice, water level ──
    _pondRand: function(seed) {
        let a = (seed >>> 0) || 1;
        return function() {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    },

    // Animation phase derived from wall-clock time, so a re-render does not restart the swim.
    _pondDelay: function(durSec, offsetSec) {
        return -(((Date.now() / 1000) + offsetSec) % durSec);
    },

    // cfg: { seed, lo, span, durBase, durVar, szBase, szVar, waveBase, waveVar, diveBase, diveVar }
    _pondFishHtml: function(count, icons, cfg, level) {
        const rnd = this._pondRand(cfg.seed);
        let out = '';
        for (let i = 0; i < count; i++) {
            const topPct = (1 - level) * 55 + (cfg.lo + rnd() * cfg.span) * level;
            const dur = cfg.durBase + rnd() * cfg.durVar;
            const off = rnd() * 40;
            const sz = cfg.szBase + rnd() * cfg.szVar;
            const goLeft = rnd() > 0.5;
            const backward = rnd() < 0.15;
            const flipX = goLeft ? 'scaleX(1)' : (backward ? 'scaleX(1)' : 'scaleX(-1)');
            const swimAnim = goLeft ? 'piscinaSwimL' : 'piscinaSwim';
            const waveDur = cfg.waveBase + rnd() * cfg.waveVar;
            const diveDur = cfg.diveBase + rnd() * cfg.diveVar;
            out += `<div style="position:absolute; top:${topPct.toFixed(1)}%; font-size:${sz.toFixed(2)}rem;
                transform:${flipX};
                animation:${swimAnim} ${dur.toFixed(1)}s ${this._pondDelay(dur, off).toFixed(1)}s infinite linear,
                           piscinaWave ${waveDur.toFixed(1)}s ${this._pondDelay(waveDur, off * 0.7).toFixed(1)}s infinite ease-in-out,
                           piscinaDive ${diveDur.toFixed(1)}s ${this._pondDelay(diveDur, off * 0.3).toFixed(1)}s infinite ease-in-out;
                z-index:1;">${icons[i % icons.length]}</div>`;
        }
        return out;
    },

    _pondBubblesHtml: function(seed) {
        const rnd = this._pondRand(seed);
        let out = '';
        for (let i = 0; i < 6; i++) {
            const left = 10 + rnd() * 80;
            const dur = 2 + rnd() * 2;
            const size = 5 + rnd() * 5;
            out += `<div style="position:absolute; left:${left.toFixed(1)}%; bottom:5px; width:${size.toFixed(1)}px; height:${size.toFixed(1)}px;
                border-radius:50%; border:1px solid rgba(255,255,255,0.8); background:rgba(255,255,255,0.25);
                animation:piscinaBubble ${dur.toFixed(1)}s ${this._pondDelay(dur, rnd() * 10).toFixed(1)}s infinite ease-in; z-index:1;"></div>`;
        }
        return out;
    },

    _pondIceHtml: function(showHoles) {
        let out = `<div style="position:absolute; inset:0; z-index:1; pointer-events:none;
            background:linear-gradient(135deg, rgba(240,248,255,0.86), rgba(200,225,245,0.72)),
                       repeating-linear-gradient(60deg, rgba(255,255,255,0.35) 0 2px, transparent 2px 38px);"></div>`;
        if (showHoles) {
            const spots = [[28, 52], [58, 40], [78, 62]];
            PiscinaManager.openHoles().slice(0, 3).forEach((h, i) => {
                out += `<div style="position:absolute; left:${spots[i][0]}%; top:${spots[i][1]}%; width:46px; height:22px; margin-left:-23px;
                    border-radius:50%; background:radial-gradient(ellipse at center, #0f3a52 0%, #1a5a7a 70%, #cfe6f4 100%);
                    box-shadow:0 0 0 2px rgba(255,255,255,0.7); z-index:1; pointer-events:none;"></div>`;
            });
        }
        return out;
    },

    // Dry bed above the falling waterline (level 1 = full, 0 = dry).
    _pondBedHtml: function(level) {
        if (level >= 0.995) return '';
        const vp = PiscinaManager.vylovProgress();
        const rp = PiscinaManager.refillProgress();
        let target = level, secs = 0;
        if (vp && !vp.ready) { const x2 = Math.min(1, vp.x + 20000 / Math.max(1, GameState.piscinaVylov.readyAt - GameState.piscinaVylov.startedAt)); target = (1 - x2) * (1 - x2); secs = 20; }
        else if (rp) { target = Math.min(1, rp.x + 20000 / PiscinaManager.DAY_MS); secs = 20; }
        const topNow = ((1 - level) * 100).toFixed(1);
        const topNext = ((1 - target) * 100).toFixed(1);
        return `<div class="pond-bed" data-next="${topNext}" data-secs="${secs}" style="position:absolute; left:0; right:0; top:0; height:${topNow}%; z-index:0;
            background:linear-gradient(180deg, #9a8a68 0%, #7a6a48 100%); border-bottom:3px solid rgba(255,255,255,0.55);
            transition:height ${secs}s linear;"></div>`;
    },

    renderPiscina: function() {
        const el = document.getElementById('piscina-container');
        if (!el) return;
        const hasTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_piscina');

        if (!hasTech) {
            el.innerHTML = `
                <div style="text-align:center; padding:40px 20px; opacity:0.7;">
                    <div style="font-size:3rem; margin-bottom:16px;">🐟</div>
                    <em>Piscina clausa est.</em>
                    <div style="font-size:0.82rem; opacity:0.75; margin-top:8px;">${t('garden.piscinaLocked')}</div>
                </div>`;
            return;
        }

        const p = GameState.piscina || {};
        const now = Date.now();
        const WEEK  = 7  * 24 * 3600000;
        const WEEKS2 = 14 * 24 * 3600000;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const hasAdminTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_piscina_administratio');
        const frozen = PiscinaManager.isFrozen();
        const draining = PiscinaManager.isVylovActive();
        const level = PiscinaManager.waterLevel();

        let html = `<p class="text-sm" style="margin-bottom:12px; opacity:0.75;">${t('garden.piscinaDesc')}</p>`;
        let speciesBadge = null;
        if (hasAdminTech && typeof FishDB !== 'undefined') {
            const rows = p.fish || [];
            const species = new Set(rows.filter(r => r.qty > 0).map(r => r.species));
            const total = rows.reduce((s, r) => s + r.qty, 0);
            speciesBadge = `🐟 ${species.size} ${lang==='en'?'species':'druhů'} · ${total} ${lang==='en'?'fish':'ks'}`;
        }
        html += this._zahradaStatsBar(lang, [this._brotherBadge('piscina', lang), speciesBadge]);
        const t1locked = p.tier < 1;
        html += `<div style="
            margin-bottom:10px; border-radius:10px; overflow:hidden;
            border:2px solid ${t1locked ? 'rgba(0,0,0,0.15)' : '#4a7c8a'};
            background:${t1locked ? 'rgba(0,0,0,0.04)' : 'linear-gradient(180deg, #e8f4f8 0%, #b8dce8 100%)'};
            min-height:80px; position:relative;">
            <div style="padding:10px 14px; display:flex; align-items:center; gap:10px; position:relative; z-index:2;">
                <div style="flex:1;">
                    <strong style="font-size:0.9rem;">🥚 ${t('garden.piscinaTier1')}</strong>
                    <div style="font-size:0.75rem; opacity:0.7; font-style:italic;">${t('garden.piscinaTier1Sub')}</div>
                </div>`;

        if (t1locked) {
            const canBuild = (GameState.inventory['rock']||0)>=10 && (GameState.inventory['stick']||0)>=5;
            html += `<button class="craft-btn" onclick="Game.buildPiscina(1)" ${canBuild?'':'disabled'} style="font-size:0.75rem; white-space:normal;">
                🏗️ ${t('garden.piscinaBuild')} (10🪨 5🪵)</button>`;
        } else {
            html += `<div style="font-size:0.82rem;">🥚 ${t('garden.piscinaFry')}: <strong>${p.fry||0}</strong></div>`;
        }
        html += `</div>`;

        // Bublinky animace (stabilní, bez emoji)
        if (!t1locked) {
            html += this._pondBubblesHtml(101);
            if (frozen) html += this._pondIceHtml(false);

            // Přidat plůdek
            const hasFry = (GameState.inventory['fry']||0) > 0;
            html += `<div style="padding:6px 14px; display:flex; gap:8px; align-items:center; z-index:2; position:relative;">`;
            if (p.fryAddedAt && p.fry > 0) {
                const elapsed = now - p.fryAddedAt;
                const pct = Math.min(100, Math.round(elapsed / WEEK * 100));
                const daysLeft = Math.max(0, Math.ceil((WEEK - elapsed) / 86400000));
                html += `<div style="flex:1; font-size:0.75rem; opacity:0.8;">⏳ ${t('garden.piscinaGrowing')} ${pct}% (${daysLeft}d)</div>`;
            } else {
                html += `<button class="craft-btn" onclick="Game.addFry(1)" ${hasFry&&p.tier>=1?'':'disabled'} style="font-size:0.72rem;">+1 ${t('garden.piscinaAddFry')}</button>`;
                html += `<button class="craft-btn" onclick="Game.addFry(5)" ${hasFry&&(GameState.inventory['fry']||0)>=5&&p.tier>=1?'':'disabled'} style="font-size:0.72rem;">+5</button>`;
            }
            html += `</div>`;
        }
        html += `</div>`;

        // ── VÝTAŽNÍK (Tier 2) ── 2/7 výšky
        const t2locked = p.tier < 2;
        html += `<div style="
            margin-bottom:10px; border-radius:10px; overflow:hidden;
            border:2px solid ${t2locked ? 'rgba(0,0,0,0.15)' : '#2a6a7a'};
            background:${t2locked ? 'rgba(0,0,0,0.04)' : 'linear-gradient(180deg, #c8e8f0 0%, #88c4d8 100%)'};
            min-height:160px; position:relative;">
            <div style="padding:10px 14px; display:flex; align-items:center; gap:10px; position:relative; z-index:2;">
                <div style="flex:1;">
                    <strong style="font-size:0.9rem;">🐟 ${t('garden.piscinaTier2')}</strong>
                    <div style="font-size:0.75rem; opacity:0.7; font-style:italic;">${t('garden.piscinaTier2Sub')}</div>
                </div>`;

        if (t2locked && p.tier >= 1) {
            const canBuild = (GameState.inventory['rock']||0)>=20 && (GameState.inventory['stick']||0)>=10 && (GameState.inventory['rope']||0)>=5;
            html += `<button class="craft-btn" onclick="Game.buildPiscina(2)" ${canBuild?'':'disabled'} style="font-size:0.75rem; white-space:normal;">
                🏗️ ${t('garden.piscinaBuild')} (20🪨 10🪵 5➰)</button>`;
        } else if (t2locked) {
            html += `<div style="font-size:0.75rem; opacity:0.5; font-style:italic;">${t('garden.piscinaUpgradeFirst')}</div>`;
        } else {
            html += `<div style="font-size:0.82rem;">🐟 ${t('garden.piscinaYoung')}: <strong>${p.youngCarp||0}</strong></div>`;
        }
        html += `</div>`;

        // Plovoucí rybičky (tier 2)
        if (!t2locked && (p.youngCarp||0) > 0) {
            html += this._pondFishHtml(Math.min(p.youngCarp, 4), ['🐟','🐠','🐟','🐡'],
                { seed: 202, lo: 15, span: 60, durBase: 10, durVar: 12, szBase: 0.9, szVar: 0.6, waveBase: 4, waveVar: 5, diveBase: 4, diveVar: 5 }, 1);
            if (frozen) html += this._pondIceHtml(false);
            if (p.youngAddedAt > 0) {
                const elapsed2 = now - p.youngAddedAt;
                const pct2 = Math.min(100, Math.round(elapsed2 / WEEKS2 * 100));
                const daysLeft2 = Math.max(0, Math.ceil((WEEKS2 - elapsed2) / 86400000));
                html += `<div style="padding:6px 14px; font-size:0.75rem; opacity:0.8; position:relative; z-index:2;">
                    ⏳ ${t('garden.piscinaMaturing')} ${pct2}% (${daysLeft2}d)</div>`;
            }
        }
        html += `</div>`;

        // ── KAPROVÝ RYBNÍK (Tier 3) ── 4/7 výšky
        const t3locked = p.tier < 3;
        // Tier 3 je sdílená nádrž pro VŠECHNY dospělé ryby (Game.stockFish vyžaduje
        // tier>=3 a zapisuje štiku/pstruha/úhoře do stejného p.fish pole jako kapra).
        // p.carp (agregát jen kapra) zůstává zdrojem pro harvestCarp/fry produkci —
        // ty jsou mechanicky čistě kaprové. Tohle jen doplňuje zobrazení o ostatní druhy.
        const otherAdultQty = t3locked ? 0 : (p.fish||[]).filter(r => r.stage === 'adult' && r.species !== 'kapr').reduce((s, r) => s + r.qty, 0);
        const totalAdultQty = (p.carp||0) + otherAdultQty;
        html += `<div style="
            margin-bottom:10px; border-radius:10px; overflow:hidden;
            border:2px solid ${t3locked ? 'rgba(0,0,0,0.15)' : '#1a4a5a'};
            background:${t3locked ? 'rgba(0,0,0,0.04)' : 'linear-gradient(180deg, #a8d8e8 0%, #4898b8 50%, #1a6888 100%)'};
            min-height:260px; position:relative;">
            <div style="padding:10px 14px; display:flex; align-items:center; gap:10px; position:relative; z-index:2;">
                <div style="flex:1;">
                    <strong style="font-size:0.9rem; color:${t3locked?'inherit':(frozen?'#12303f':'#fff')};">🐠 ${t('garden.piscinaTier3')}</strong>
                    <div style="font-size:0.75rem; opacity:0.7; font-style:italic; color:${t3locked?'inherit':(frozen?'#23506a':'#e0f0ff')};">${t('garden.piscinaTier3Sub')}</div>
                </div>`;

        if (t3locked && p.tier >= 2) {
            const canBuild = (GameState.inventory['rock']||0)>=40 && (GameState.inventory['stick']||0)>=20 && (GameState.inventory['rope']||0)>=10;
            html += `<button class="craft-btn" onclick="Game.buildPiscina(3)" ${canBuild?'':'disabled'} style="font-size:0.75rem; white-space:normal;">
                🏗️ ${t('garden.piscinaBuild')} (40🪨 20🪵 10➰)</button>`;
        } else if (t3locked) {
            html += `<div style="font-size:0.75rem; opacity:0.5; font-style:italic;">${t('garden.piscinaUpgradeFirst')}</div>`;
        } else {
            html += `<div style="font-size:0.82rem; color:${frozen?'#12303f':'#fff'};">🐠 ${t('garden.piscinaCarp')}: <strong>${p.carp||0}</strong>${otherAdultQty>0 ? ` <span style="opacity:0.75; font-size:0.85em;">+ ${otherAdultQty} ${lang==='en'?'other':'ostatní'}</span>` : ''}</div>`;
        }
        html += `</div>`;
        if (!t3locked) {
            html += this._pondBedHtml(level);
            if (frozen) html += this._pondIceHtml(true);
        }

        // Kapři + ostatní dospělé druhy — plovoucí + potápěcí animace, čistě dekorativní
        if (!t3locked && totalAdultQty > 0) {
            html += this._pondFishHtml(Math.min(totalAdultQty, 6), ['🐠','🐟','🐡','🐠','🐡','🐟'],
                { seed: 303, lo: 10, span: 70, durBase: 12, durVar: 15, szBase: 1.1, szVar: 0.8, waveBase: 5, waveVar: 7, diveBase: 6, diveVar: 5 }, level);
        } else if (!t3locked) {
            html += `<div style="padding:8px 14px; position:absolute; top:38%; left:0; right:0; z-index:2; color:#e0f0ff; font-size:0.8rem; font-style:italic; text-align:center;">${t('garden.piscinaWaitingCarp')}</div>`;
        }
        // Tlačítka vždy na spodku rybníku
        if (!t3locked) {
            // Pending plůdky z produkce
            const pendingFry = p.pendingFry || 0;
            const DAY = 24 * 3600000;
            const hunger = PiscinaManager.hungerLevel(now);
            const penPct = Math.round(PiscinaManager.hungerPenalty(now) * 100);
            const nextFryIn = p.lastFryProductionAt > 0 ? Math.max(0, Math.ceil((p.lastFryProductionAt + DAY / (1 - PiscinaManager.hungerPenalty(now)) - now) / 3600000)) : 24;
            const fedToday = p.lastFedAt && (now - p.lastFedAt) < DAY;
            const weakLeft = (p.weakUntil && p.weakUntil > now) ? Math.ceil((p.weakUntil - now) / 86400000) : 0;
            const stateLines = [];
            if (draining) stateLines.push(lang==='en' ? '🚰 The pond is draining — the fish wait for the harvest.' : '🚰 Rybník se vypouští — ryby čekají na výlov.');
            else if (frozen) stateLines.push(lang==='en' ? '🧊 Ice: the fish rest — no growth, no feeding.' : '🧊 Led: ryby odpočívají — neporostou a nežerou.');
            else {
                if (hunger > 0) stateLines.push(lang==='en' ? `🍽️ Hungry: fry production −${penPct}%.` : `🍽️ Hladové ryby: produkce plůdku −${penPct} %.`);
                if (weakLeft > 0) stateLines.push(lang==='en' ? `🧊 Fish weakened after winter: no fry for ${weakLeft} more d.` : `🧊 Ryby oslabené po zimě: plůdek se nemnoží ještě ${weakLeft} d.`);
                if (PiscinaManager.carpTotal() >= PiscinaManager.CARP_CAP) stateLines.push(lang==='en' ? `🐟 The pond is full (${PiscinaManager.CARP_CAP} carp): no more fry is produced.` : `🐟 Rybník je plný (${PiscinaManager.CARP_CAP} kaprů): plůdek se už netvoří.`);
                if ((p.carp||0) <= 0 && totalAdultQty > 0) stateLines.push(lang==='en' ? '⚠️ No adult carp — no fry is produced.' : '⚠️ Žádný dospělý kapr — plůdek se netvoří.');
            }
            const stateLine = stateLines.join('<br>');
            const keepN = PiscinaManager.keepCount();
            const surplus = PiscinaManager.carpSurplus();
            html += `<div style="position:absolute; bottom:0; left:0; right:0; z-index:3; background:rgba(8,38,52,0.88);">`;
            if (stateLine) html += `<div style="padding:4px 14px 0; font-size:0.72rem; color:#ffe9a8;">${stateLine}</div>`;
            if ((p.carp||0) > 0) {
                html += `<div style="padding:4px 14px 2px; font-size:0.72rem; color:#e0f0ff; opacity:0.95;">
                    🥚 ${lang==='en'?'Fry produced':'Plůdek vyprodukován'}: <strong>${pendingFry}</strong>
                    ${pendingFry > 0
                        ? `<button class="craft-btn" onclick="Game.transferFry()" style="margin-left:8px; font-size:0.68rem; padding:2px 8px; background:#1a5a6a;">
                            → ${lang==='en'?'Move to breeding pond':'Přesunout do třecího'}</button>`
                        : (frozen || draining ? '' : `<span style="opacity:0.75; margin-left:6px;">(+${PiscinaManager.fryPerStep(p.carp||0)}, ${lang==='en'?'next in':'další za'} ${nextFryIn}h)</span>`)
                    }
                </div>`;
            }
            const harvestOff = (frozen || draining || surplus <= 0) ? 'disabled' : '';
            const feedOff = (frozen || draining || fedToday) ? 'disabled' : '';
            if ((p.carp||0) > 0) {
                html += `<div style="padding:2px 14px 0; font-size:0.72rem; color:#e0f0ff; display:flex; align-items:center; gap:6px;">
                    ${lang==='en'?'Kept for breeding':'Na chov ponechat'}:
                    <button class="craft-btn" onclick="Game.setVylovKeep(${keepN - 1})" ${(keepN <= 0 || draining) ? 'disabled' : ''} style="font-size:0.7rem; padding:0 8px; background:#1a5a6a;">−</button>
                    <strong>${keepN}</strong>
                    <button class="craft-btn" onclick="Game.setVylovKeep(${keepN + 1})" ${(keepN >= p.carp || draining) ? 'disabled' : ''} style="font-size:0.7rem; padding:0 8px; background:#1a5a6a;">+</button>
                    <span style="opacity:0.8;">· ${lang==='en'?'harvestable':'k odlovu'}: <strong>${surplus}</strong></span></div>`;
                if (surplus <= 0 && !frozen && !draining) html += `<div style="padding:2px 14px 0; font-size:0.7rem; color:#ffe9a8;">${lang==='en'?'All adult carp are kept for breeding — lower the number to harvest.':'Všichni dospělí kapři jsou ponecháni na chov — sniž počet, chceš-li sklízet.'}</div>`;
            }
            html += `<div style="padding:4px 14px 8px; display:flex; gap:8px; flex-wrap:wrap;">`;
            if ((p.carp||0) > 0) {
                html += `<button class="craft-btn" ${harvestOff} onclick="Game.harvestCarp(1)" style="font-size:0.75rem; background:#2a5a3a;">🐠 ${lang==='en'?'Harvest 1':'Sklidit 1'}</button>`;
                html += `<button class="craft-btn" ${harvestOff} onclick="Game.harvestCarp(${surplus})" style="font-size:0.75rem; background:#2a5a3a;">🐠 ${lang==='en'?'All':'Vše'} (${surplus})</button>`;
            }
            html += `<button class="craft-btn" ${feedOff} onclick="Game.feedPiscina()" style="font-size:0.75rem; background:#4a7c59;">🌿 ${t('farmyard.feed')}${fedToday ? ' ✓' : ''}</button>`;
            html += `</div></div>`;
        }
        html += `</div>`;

        // ── ZIMNÍ RYBNÍK (O61-5..O61-7): led, průduchy, odlov pod ledem ─────────
        if (frozen && p.tier >= 1) {
            const open = PiscinaManager.openHoles();
            const maxH = PiscinaManager.maxHoles();
            const hasIceTech = GameState.researchedTechs.includes('tech_ice_fishing');
            const hasAxe = !!PiscinaManager._axe();
            const left = PiscinaManager.iceCatchesLeft();
            const noHoleDays = Math.floor((p.noHoleMs || 0) / PiscinaManager.DAY_MS);
            const weak = p.weakUntil && p.weakUntil > now;
            html += `<div style="margin-top:10px; padding:10px 14px; border-radius:8px; border-left:3px solid #7fb4d4; background:rgba(160,205,235,0.18); font-size:0.78rem;">
                <div style="font-weight:bold; margin-bottom:4px;">🧊 ${lang==='en'?'Winter pond':'Zimní rybník'}</div>
                <div style="opacity:0.85; margin-bottom:6px;">${lang==='en'
                    ? 'The pond is frozen. Fish rest under the ice: they do not grow, feed or breed. An air hole keeps them healthy; without one for a long time they come out of winter weakened (no deaths).'
                    : 'Rybník je zamrzlý. Ryby odpočívají pod ledem: neporostou, nežerou a nemnoží se. Průduch jim pomáhá; bez něj po dlouhé zimě vyjdou oslabené (bez úhynu).'}</div>
                <div style="margin-bottom:6px;">${lang==='en'?'Air holes':'Průduchy'}: <strong>${open.length}/${maxH}</strong> · ${lang==='en'?'catches left today':'odlovů dnes zbývá'}: <strong>${left}</strong>
                    ${(!open.length && noHoleDays >= 3) ? ` · <span style="color:#a05a00;">${lang==='en'?'no hole for '+noHoleDays+' d':'bez průduchu '+noHoleDays+' d'}</span>` : ''}
                    ${weak ? ` · <span style="color:#a05a00;">${lang==='en'?'fish weakened':'ryby oslabené'}</span>` : ''}</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button class="craft-btn" onclick="Game.cutPondHole()" ${(open.length < maxH && hasAxe) ? '' : 'disabled'} style="font-size:0.72rem;">🪓 ${lang==='en'?'Cut an air hole':'Prosekat průduch'}</button>
                    <button class="craft-btn" onclick="Game.catchUnderIce()" ${(hasIceTech && left > 0) ? '' : 'disabled'} style="font-size:0.72rem;">🎣 ${lang==='en'?'Catch under the ice':'Ulovit pod ledem'}</button>
                </div>
                ${!hasAxe ? `<div style="opacity:0.65; margin-top:4px; font-style:italic;">${lang==='en'?'You need an axe to cut the ice.':'K prosekání ledu potřebuješ sekeru.'}</div>` : ''}
                ${!hasIceTech ? `<div style="opacity:0.65; margin-top:4px; font-style:italic;">${lang==='en'?'Catching under the ice needs the ice fishing technique.':'Odlov pod ledem vyžaduje techniku rybolovu pod ledem.'}</div>` : ''}
            </div>`;
        }

        // ── SPRÁVA RYBNÍKA (gate: tech_piscina_administratio) ──────────────
        // Přehled druhů, nasazení nakoupené ryby, úlovek štiky, sádky, výlov.
        // Nezasahuje do Tier 1/2/3 boxů výše — čistě nová sekce navíc.
        if (hasAdminTech && typeof FishDB !== 'undefined') {
            const fishRows = p.fish || [];
            html += `<div style="margin-top:14px; padding:12px 14px; background:rgba(0,0,0,0.03); border-radius:8px; border-left:3px solid var(--accent-gold);">`;
            html += `<div style="font-weight:bold; font-size:0.88rem; margin-bottom:8px;">📋 ${lang==='en'?'Pond Management':'Správa rybníka'}</div>`;

            // Přehled ryb — seskupené podle druhu a stádia
            const grouped = {};
            fishRows.forEach(r => { if (r.qty > 0) grouped[r.species + '|' + r.stage] = (grouped[r.species + '|' + r.stage] || 0) + r.qty; });
            const stageLabel = { fry: lang==='en'?'fry':'plůdek', young: lang==='en'?'young':'mladí', adult: lang==='en'?'adult':'dospělí' };
            html += `<div style="font-size:0.78rem; margin-bottom:10px;">`;
            if (Object.keys(grouped).length === 0) {
                html += `<span style="opacity:0.6; font-style:italic;">${lang==='en'?'The pond is empty.':'Rybník je prázdný.'}</span>`;
            } else {
                Object.keys(grouped).forEach(key => {
                    const [sp, stage] = key.split('|');
                    const def = FishDB[sp] || { icon: '🐟', name: sp, name_en: sp };
                    const spName = lang==='en' ? (def.name_en || sp) : (def.name || sp);
                    html += `<span style="display:inline-block; margin:2px 10px 2px 0;">${def.icon} ${spName} (${stageLabel[stage] || stage}): <strong>${grouped[key]}</strong></span>`;
                });
            }
            html += `</div>`;

            // Evidence rybníka (pond ledger, 2 Dec 2026): jen počítadla, žádné pravidlo hry z nich nečte.
            {
                const sv = PiscinaManager.statsView();
                const g = (o, k) => o[k] || 0;
                const spNames = { kapr: lang==='en'?'carp':'kapr', stika: lang==='en'?'pike':'štika', pstruh: lang==='en'?'trout':'pstruh', uhor: lang==='en'?'eel':'úhoř' };
                const rows = [];
                const add = (icon, label, k) => { const a = g(sv.cur, k), b = g(sv.total, k); if (a || b) rows.push([icon + ' ' + label, a, b]); };
                add('🥚', lang==='en'?'Fry produced':'Plůdek vyprodukován', 'fryMade');
                add('🚫', lang==='en'?'Fry not produced (pond full)':'Plůdek nevznikl (rybník plný)', 'fryCapped');
                const pk = (o) => g(o, 'pikeEaten_fry') + g(o, 'pikeEaten_young');
                if (pk(sv.cur) || pk(sv.total)) rows.push(['🐊 ' + (lang==='en'?'Eaten by pike':'Sežráno štikami'), pk(sv.cur), pk(sv.total)]);
                ['kapr','pstruh','uhor','stika'].forEach(sp => add('🎣', (lang==='en'?'Taken: ':'Odebráno: ') + spNames[sp], 'taken_' + sp));
                ['pstruh','uhor','stika'].forEach(sp => add('🛒', (lang==='en'?'Stocked: ':'Nasazeno: ') + spNames[sp], 'stocked_' + sp));
                add('🧊', lang==='en'?'Caught under the ice':'Úlovky pod ledem', 'iceCatches');
                add('🪣', lang==='en'?'Autumn harvests':'Podzimní výlovy', 'harvests');
                const pi = PiscinaManager.predationInfo();
                html += `<div style="margin:2px 0 10px; padding:8px 10px; background:rgba(0,0,0,0.04); border-radius:6px; font-size:0.74rem;">`;
                html += `<div style="font-weight:bold; margin-bottom:4px;">📒 ${lang==='en'?'Pond ledger':'Evidence rybníka'}</div>`;
                if (pi) {
                    const days = pi.nextAt ? Math.max(0, Math.ceil((pi.nextAt - now) / 86400000)) : null;
                    const when = pi.frozen ? (lang==='en'?'paused by ice':'pozastaveno ledem') : (days === null ? '' : (lang==='en'?`next meal in ${days} d`:`další hostina za ${days} d`));
                    html += `<div style="margin-bottom:4px;">🐊 ${lang==='en'?'Pike in the pond':'Štik v rybníku'}: <strong>${pi.pike}</strong> — ${lang==='en'?'each eats 1 young or fry a week':'každá sežere týdně 1 mladou rybu nebo plůdek'}${when ? ' (' + when + ')' : ''}${pi.lastAt ? `; ${lang==='en'?'last time':'naposledy'}: <strong>${pi.lastN}</strong>` : ''}</div>`;
                }
                if (rows.length) {
                    html += `<table style="width:100%; border-collapse:collapse; font-size:inherit;"><tr style="opacity:0.65;"><td></td><td style="text-align:right; padding-left:8px;">${sv.year}</td><td style="text-align:right; padding-left:8px;">${lang==='en'?'total':'celkem'}</td></tr>`;
                    rows.forEach(r => { html += `<tr><td>${r[0]}</td><td style="text-align:right; padding-left:8px;"><strong>${r[1]}</strong></td><td style="text-align:right; padding-left:8px;">${r[2]}</td></tr>`; });
                    html += `</table>`;
                    const sp = Object.keys(spNames).filter(k => g(sv.total, 'pikeSp_' + k) > 0).map(k => spNames[k] + ' ' + g(sv.total, 'pikeSp_' + k));
                    if (sp.length) html += `<div style="margin-top:4px; opacity:0.8;">🐊 ${lang==='en'?'Eaten by pike, by species (total)':'Sežráno štikami podle druhu (celkem)'}: ${sp.join(', ')}</div>`;
                } else {
                    html += `<div style="opacity:0.6; font-style:italic;">${lang==='en'?'Nothing recorded yet.':'Zatím nic zaznamenáno.'}</div>`;
                }
                html += `<div style="margin-top:4px; opacity:0.55; font-size:0.68rem;">${lang==='en'?'Counted from the day the ledger was introduced; older events are not included.':'Počítá se od zavedení evidence; starší události v ní nejsou.'}</div>`;
                html += `</div>`;
            }

            // Nasadit nakoupenou rybu — jen nenativní druhy, co má hráč v inventáři
            const stockable = Object.keys(FishDB).filter(sp => !FishDB[sp].native && (GameState.inventory[sp] || 0) > 0);
            if (stockable.length) {
                html += `<div style="font-size:0.75rem; margin-bottom:8px;">`;
                stockable.forEach(sp => {
                    const def = FishDB[sp];
                    const spName = lang==='en' ? def.name_en : def.name;
                    const have = GameState.inventory[sp] || 0;
                    html += `<button class="craft-btn" onclick="Game.stockFish('${sp}',1)" style="font-size:0.7rem; margin:2px 4px 2px 0;">${def.icon} ${lang==='en'?'Stock':'Nasadit'} ${spName} (${have})</button>`;
                });
                html += `</div>`;
            }

            // Štika, pstruh, úhoř — samostatný úlovek (nikdy ne Konvrš, viz Sprint 4; O61-1: pstruh a úhoř dřív nešli vyndat)
            const stikaAdult = fishRows.filter(r => r.stage === 'adult' && r.species === 'stika').reduce((s, r) => s + r.qty, 0);
            ['stika', 'pstruh', 'uhor'].forEach(sp => {
                const qtyAd = fishRows.filter(r => r.stage === 'adult' && r.species === sp).reduce((s, r) => s + r.qty, 0);
                if (qtyAd <= 0) return;
                const def = FishDB[sp] || { icon: '🐟', name: sp, name_en: sp };
                const spName = lang==='en' ? (def.name_en || sp) : (def.name || sp);
                const off = (frozen || draining) ? 'disabled' : '';
                html += `<div style="font-size:0.75rem; margin-bottom:8px;">
                    ${def.icon} ${spName} ${lang==='en'?'ready':'k ulovení'}: <strong>${qtyAd}</strong>
                    <button class="craft-btn" ${off} onclick="Game.catchFish('${sp}',1)" style="font-size:0.7rem; margin-left:6px;">🎣 ${lang==='en'?'Catch 1':'Ulovit 1'}</button>
                    <button class="craft-btn" ${off} onclick="Game.catchFish('${sp}',${qtyAd})" style="font-size:0.7rem; margin-left:4px;">${lang==='en'?'All':'Vše'} (${qtyAd})</button>
                </div>`;
            });

            // Sádky — přehled + přesun z rybníka
            const kaprAdultQty = fishRows.filter(r => r.stage === 'adult' && r.species === 'kapr').reduce((s, r) => s + r.qty, 0);
            const sadkyItems = ['kapr_sadky_fresh', 'kapr_sadky_purified', 'stika_sadky_fresh', 'stika_sadky_purified'];
            const sadkyHave = sadkyItems.some(id => (GameState.inventory[id] || 0) > 0);
            // fishing-species-mrd (10.8.2026): volný úlovek z rybaření-scavenge,
            // odlišný zdroj od Piscina chovu (kaprAdultQty/stikaAdult výš).
            const caughtCarp = GameState.inventory['carp'] || 0;
            const caughtStika = GameState.inventory['stika'] || 0;
            if (sadkyHave || kaprAdultQty > 0 || stikaAdult > 0 || caughtCarp > 0 || caughtStika > 0) {
                html += `<div style="font-size:0.75rem; margin-bottom:8px; padding-top:6px; border-top:1px solid rgba(0,0,0,0.08);">`;
                html += `<div style="opacity:0.7; margin-bottom:4px;">🏺 ${lang==='en'?'Holding tank (sádky)':'Sádky'}</div>`;
                sadkyItems.forEach(id => {
                    const qty = GameState.inventory[id] || 0;
                    if (qty > 0) html += `${(typeof iName === 'function') ? iName(id) : id}: <strong>${qty}</strong>&nbsp;&nbsp;`;
                });
                if (kaprAdultQty > 0) html += `<button class="craft-btn" ${PiscinaManager.carpSurplus() > 0 ? '' : 'disabled'} onclick="Game.moveToSadky('kapr',${PiscinaManager.carpSurplus()})" style="font-size:0.68rem; margin:4px 4px 0 0;">${lang==='en'?'→ Carp to tank':'→ Kapr do sádek'}</button>`;
                if (stikaAdult > 0) html += `<button class="craft-btn" onclick="Game.moveToSadky('stika',${stikaAdult})" style="font-size:0.68rem; margin:4px 0 0;">${lang==='en'?'→ Pike to tank':'→ Štika do sádek'}</button>`;
                if (caughtCarp > 0) html += `<button class="craft-btn" onclick="Game.stockCaughtFish('carp',${caughtCarp})" style="font-size:0.68rem; margin:4px 4px 0 0;" title="${lang==='en'?'From wild catch':'Z volného úlovku'}">${lang==='en'?'→ Caught carp to tank':'→ Ulovený kapr do sádek'}</button>`;
                if (caughtStika > 0) html += `<button class="craft-btn" onclick="Game.stockCaughtFish('stika',${caughtStika})" style="font-size:0.68rem; margin:4px 0 0;" title="${lang==='en'?'From wild catch':'Z volného úlovku'}">${lang==='en'?'→ Caught pike to tank':'→ Ulovená štika do sádek'}</button>`;
                html += `</div>`;
            }

            // Výlov — sezónní event (jen říjen/listopad). Plán: kolik kaprů se ponechá na chov.
            const vylov = GameState.piscinaVylov;
            const nowMonth = new Date().getMonth() + 1;
            const isAutumn = (nowMonth === 10 || nowMonth === 11);
            html += `<div style="font-size:0.75rem; padding-top:6px; border-top:1px solid rgba(0,0,0,0.08);">`;
            if (vylov && vylov.active) {
                const vp = PiscinaManager.vylovProgress();
                if (vp && vp.ready) {
                    html += `🎣 ${lang==='en'?'The pond is drained — the catch awaits at the dam.':'Rybník je vypuštěn — úlovek čeká na hrázi.'} <button class="craft-btn" onclick="Game.harvestVylov()" style="font-size:0.7rem; margin-left:6px;">${lang==='en'?'Harvest the catch':'Sklidit výlov'}</button>`;
                } else {
                    const hoursLeft = vp ? Math.ceil(vp.msLeft / 3600000) : 0;
                    html += `🚰 ${lang==='en'?'Sluices draining':'Stavidla vypouští'}... ${Math.round((vp ? vp.x : 0) * 100)} % (${hoursLeft}h)`;
                }
            } else {
                const plan = PiscinaManager.vylovPlan();
                const blockedTxt = PiscinaManager.vylovBlockedText();
                html += `<div style="margin-bottom:4px;">🎣 ${lang==='en'?'Autumn harvest plan':'Plán podzimního výlovu'}: ${lang==='en'?'carp':'kapr'} <strong>${plan.carpTake}</strong>`
                    + (plan.pstruh ? `, ${lang==='en'?'trout':'pstruh'} <strong>${plan.pstruh}</strong>` : '')
                    + (plan.uhor ? `, ${lang==='en'?'eel':'úhoř'} <strong>${plan.uhor}</strong>` : '') + `</div>`;
                html += `<div style="margin-bottom:6px; display:flex; align-items:center; gap:6px;">${lang==='en'?'Carp kept for breeding':'Kaprů ponechat na chov'}:
                    <button class="craft-btn" onclick="Game.setVylovKeep(${plan.keep - 1})" ${plan.keep <= 0 ? 'disabled' : ''} style="font-size:0.7rem; padding:1px 8px;">−</button>
                    <strong>${plan.keep}</strong>
                    <button class="craft-btn" onclick="Game.setVylovKeep(${plan.keep + 1})" ${plan.keep >= plan.carp ? 'disabled' : ''} style="font-size:0.7rem; padding:1px 8px;">+</button></div>`;
                html += `<button class="craft-btn" onclick="Game.startVylov()" ${(isAutumn && !blockedTxt) ? '' : 'disabled'} style="font-size:0.7rem;">🎣 ${lang==='en'?'Begin the autumn harvest':'Zahájit podzimní výlov'}</button>`;
                if (!isAutumn) html += `<span style="opacity:0.55; margin-left:6px; font-style:italic;">${lang==='en'?'(autumn only)':'(jen na podzim)'}</span>`;
                else if (blockedTxt) html += `<div style="opacity:0.7; margin-top:4px; font-style:italic;">${blockedTxt}</div>`;
            }
            html += `</div>`;

            // Vyzí tah (tech_piscina_expansio) — UI skryto: Game.startTahVyz/harvestTahVyz/harvestVyza neexistují
            // (pond-audit R3, varianta Y-A). Implementace čeká na samostatné MRD (Y-B).

            html += `</div>`;
        }

        el.innerHTML = html;

        // Hladina klesá/stoupá plynule: po vykreslení posuň suché dno k hodnotě za ~20 s a v tu chvíli překresli.
        const bed = el.querySelector('.pond-bed');
        if (bed && Number(bed.dataset.secs) > 0) {
            requestAnimationFrame(() => requestAnimationFrame(() => { bed.style.height = bed.dataset.next + '%'; }));
            clearTimeout(this._pondTimer);
            this._pondTimer = setTimeout(() => {
                const host = document.getElementById('piscina-container');
                if (host && host.offsetParent !== null) this.renderPiscina();
            }, Number(bed.dataset.secs) * 1000);
        }

        // CSS animace — vložit pokud chybí
        if (!document.getElementById('piscina-style')) {
            const style = document.createElement('style');
            style.id = 'piscina-style';
            style.textContent = [
                '@keyframes piscinaBubble {',
                '  0%   { transform: translateY(0) scale(1); opacity:0.7; }',
                '  60%  { transform: translateY(-25px) scale(1.1); opacity:0.4; }',
                '  100% { transform: translateY(-45px) scale(0.7); opacity:0; }',
                '}',
                '@keyframes piscinaSwim {',
                '  0%   { left: -8%; }',
                '  100% { left: 108%; }',
                '}',
                '@keyframes piscinaSwimL {',
                '  0%   { left: 108%; }',
                '  100% { left: -8%; }',
                '}',
                '@keyframes piscinaWave {',
                '  0%   { margin-top: 0px; }',
                '  25%  { margin-top: 12px; }',
                '  50%  { margin-top: -8px; }',
                '  75%  { margin-top: 18px; }',
                '  100% { margin-top: 0px; }',
                '}',
                '@keyframes piscinaDive {',
                '  0%   { margin-top: 0px; opacity: 1; }',
                '  40%  { margin-top: 30px; opacity: 0.7; }',
                '  55%  { margin-top: 35px; opacity: 0.5; }',
                '  70%  { margin-top: 20px; opacity: 0.8; }',
                '  100% { margin-top: 0px; opacity: 1; }',
                '}'
            ].join('\n');
            document.head.appendChild(style);
        }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // SAD (Pomarium) — renderOrchard
    // ═══════════════════════════════════════════════════════════════════════════
    renderOrchard: function() {
        const el = document.getElementById('orchard-container');
        if (!el) return;
        const hasTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_tractatus_arboribus');

        if (!hasTech) {
            el.innerHTML = `
                <div style="text-align:center; padding:40px 20px; opacity:0.7;">
                    <div style="font-size:3rem; margin-bottom:16px;">🌳</div>
                    <div style="font-style:italic; font-size:0.95rem; margin-bottom:12px;">
                        <em>Pomarium clausum est.</em>
                    </div>
                    <div style="font-size:0.82rem; opacity:0.75;">
                        ${t('garden.orchardLocked')}
                    </div>
                </div>`;
            return;
        }

        // Inicializace orchard v GameState pokud chybí
        if (!GameState.orchard) {
            GameState.orchard = Array.from({length: 10}, () => ({
                state: 'empty',   // empty | growing | mature | fruiting
                treeType: null,   // seed id (seed_apple atd.)
                plantedAt: 0,
                lastHarvestAt: 0,
            }));
        }

        const TREE_DATA = {
            seed_apple:    { fruit: 'apple',        icon: '🍎', growHours: 48, harvestHours: 24 },
            seed_pear:     { fruit: 'pear',         icon: '🍐', growHours: 48, harvestHours: 24 },
            seed_plum:     { fruit: 'plum',         icon: '🫐', growHours: 36, harvestHours: 20 },
            seed_cherry:   { fruit: 'cherry',       icon: '🍒', growHours: 36, harvestHours: 18 },
            seed_walnut:   { fruit: 'walnut',       icon: '🥜', growHours: 72, harvestHours: 48 },
            seed_mulberry: { fruit: 'mulberry',     icon: '🍇', growHours: 48, harvestHours: 24 },
            seed_quince:   { fruit: 'quince',       icon: '🍋', growHours: 60, harvestHours: 36 },
            seed_sorb:     { fruit: 'sorb',         icon: '🟤', growHours: 72, harvestHours: 48 },
            seed_rowan:    { fruit: 'rowan',        icon: '🔴', growHours: 48, harvestHours: 24 },
            seed_linden:   { fruit: 'linden_fruit', icon: '🌸', growHours: 60, harvestHours: 36 },
        };

        let html = `<p class="text-sm" style="margin-bottom:15px; opacity:0.75;">${t('garden.orchardDesc')}</p>`;
        html += this._zahradaStatsBar((typeof UI !== 'undefined' && UI.lang && UI.lang()==='en')?'en':'cs', [this._brotherBadge('sad', (typeof UI !== 'undefined' && UI.lang && UI.lang()==='en')?'en':'cs')]);
        html += `<div class="garden-grid">`;

        GameState.orchard.forEach((slot, idx) => {
            const now = Date.now();
            let content = '';
            let btn = '';

            if (slot.state === 'empty') {
                // Zjisti dostupná semena v inventáři
                const availableSeeds = Object.keys(TREE_DATA).filter(s => (GameState.inventory[s] || 0) > 0);
                if (availableSeeds.length === 0) {
                    content = `<div class="plot-soil" style="opacity:0.3;">🌱</div><div class="text-sm">${t('garden.orchardEmpty')}</div>`;
                    btn = `<button class="craft-btn" disabled>${t('garden.orchardNoSeeds')}</button>`;
                } else {
                    content = `<div class="plot-soil" style="opacity:0.3;">🟫</div><div class="text-sm">${t('garden.orchardEmpty')}</div>`;
                    const opts = availableSeeds.map(s => `<option value="${s}">${iName(s)} (${GameState.inventory[s]}x)</option>`).join('');
                    btn = `<select id="orchard-seed-${idx}" class="craft-btn" style="margin-bottom:4px; font-size:0.75rem;">${opts}</select>
                           <button class="craft-btn" onclick="Game.plantTree(${idx}, document.getElementById('orchard-seed-${idx}').value)">${t('garden.orchardPlant')}</button>`;
                }
            } else if (slot.state === 'growing') {
                const td = TREE_DATA[slot.treeType];
                const growHours = slot.growHoursActual || (td ? td.growHours : 48);
                const matureAt = slot.plantedAt + (growHours * 3600000);
                const pct = Math.min(100, Math.round(((now - slot.plantedAt) / (matureAt - slot.plantedAt)) * 100));
                const iconSize = (1.0 + (pct / 100) * 1.0).toFixed(2);
                content = `<div class="plot-soil" style="font-size:${iconSize}rem;">🌱</div><div class="text-sm">${slot.treeType ? iName(slot.treeType) : '?'}</div>`;
                btn = `<button class="craft-btn" disabled style="font-size:0.72rem;">${t('garden.orchardGrowing')} ${pct}%</button>`;
            } else if (slot.state === 'mature') {
                const td = TREE_DATA[slot.treeType];
                const fruitAt = slot.lastHarvestAt + (td ? td.harvestHours * 3600000 : 86400000);
                if (now >= fruitAt) {
                    // Plodí!
                    content = `<div class="plot-soil" style="color:#4caf50;">${td ? td.icon : '🌳'}</div><div class="text-sm">${slot.treeType ? iName(slot.treeType) : '?'}</div>`;
                    btn = `<button class="craft-btn" onclick="Game.harvestTree(${idx})">${t('garden.orchardHarvest')}</button>
                           <button class="craft-btn" onclick="Game.fellTree(${idx})" style="background:#8b4a3a; margin-top:4px; font-size:0.72rem;">🪓 ${t('garden.orchardFell')}</button>`;
                } else {
                    const waitH = Math.ceil((fruitAt - now) / 3600000);
                    content = `<div class="plot-soil" style="color:#888;">${td ? td.icon : '🌳'}</div><div class="text-sm">${slot.treeType ? iName(slot.treeType) : '?'}</div>`;
                    btn = `<button class="craft-btn" disabled style="font-size:0.72rem;">${t('garden.orchardWait')} ${waitH}h</button>
                           <button class="craft-btn" onclick="Game.fellTree(${idx})" style="background:#8b4a3a; margin-top:4px; font-size:0.72rem;">🪓 ${t('garden.orchardFell')}</button>`;
                }
            }

            html += `<div class="garden-plot">${content}<div style="margin-top:auto;">${btn}</div></div>`;
        });

        html += `</div>`;
        el.innerHTML = html;
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // APIARIUM (Včelín) — renderApiary
    // ═══════════════════════════════════════════════════════════════════════════
    // ── Stavový souhrn apiáře — co se děje napříč všemi úly, na první pohled ──
    _buildApiaryOverviewBar: function(apiary, now, hours, season) {
        const lang = (typeof UI !== 'undefined' && UI.lang && UI.lang() === 'en') ? 'en' : 'cs';
        let ready = 0, working = 0, empty = 0, needsQueen = 0, attention = 0, wintering = 0;
        apiary.forEach(h => {
            if (!h.built) { empty++; return; }
            if (!h.hasQueen) { needsQueen++; return; }
            if (season === 'winter') { wintering++; return; }
            const readyAt = h.lastCollectAt + (hours * 3600000);
            if (now >= readyAt) ready++; else working++;
            if ((h.varroaRevealed && (h.varroa || 0) >= 40) || (h.swarmMood || 0) >= 60) attention++;
        });

        const parts = [];
        if (ready > 0) parts.push(`<span style="color:#5a9a5a;">🍯 ${ready} ${lang==='en' ? (ready===1?'ready':'ready') : 'ke sklizni'}</span>`);
        if (working > 0) parts.push(`<span style="opacity:0.65;">⏳ ${working} ${lang==='en' ? 'working' : 'pracuje'}</span>`);
        if (wintering > 0) parts.push(`<span style="opacity:0.55;">❄️ ${wintering} ${lang==='en' ? 'wintering' : 'v zimě'}</span>`);
        if (needsQueen > 0) parts.push(`<span style="color:#c8961e;">🪹 ${needsQueen} ${lang==='en' ? 'need a queen' : 'bez matky'}</span>`);
        if (attention > 0) parts.push(`<span style="color:#c55;">⚠️ ${attention} ${lang==='en' ? 'need attention' : 'potřebuje pozornost'}</span>`);
        if (empty > 0) parts.push(`<span style="opacity:0.4;">➕ ${empty} ${lang==='en' ? 'empty' : 'volných'}</span>`);

        if (parts.length === 0 && apiary.every(h => !h.built)) return '';
        const statusRow = parts.length > 0 ? `<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;
            font-size:0.76rem;padding:6px 12px;margin-bottom:8px;
            background:rgba(0,0,0,0.04);border-radius:6px;border:1px solid rgba(0,0,0,0.08);">
            ${parts.join('')}
        </div>` : '';

        // Dashboard — agregované "high stats", trvale viditelné (ne za klikem)
        const built = apiary.filter(h => h.built);
        const withQueen = built.filter(h => h.hasQueen);
        const stats = GameState.apiaryStats || { totalHoney: 0, totalWax: 0, totalPropolis: 0, totalBeeBread: 0, totalCollections: 0 };
        let dashboardRow = '';
        if (built.length > 0) {
            const avgQueen = withQueen.length > 0
                ? (withQueen.reduce((s, h) => s + (h.queenStrength || 3), 0) / withQueen.length).toFixed(1)
                : null;
            const bestHive = withQueen.length > 0
                ? withQueen.reduce((best, h) => ((h.strength || 0) > (best.strength || 0) ? h : best), withQueen[0])
                : null;
            const grandCount = built.filter(h => h.grand).length;

            const card = (icon, value, label) => `<span style="display:inline-flex; align-items:baseline; gap:4px; padding:2px 8px; background:rgba(200,160,60,0.06); border-radius:4px;">
                <strong>${icon} ${value}</strong><span style="font-size:0.62rem; opacity:0.55;">${label}</span>
            </span>`;

            dashboardRow = `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;
                font-size:0.74rem;padding:6px 12px;margin-bottom:8px;
                background:rgba(0,0,0,0.02);border-radius:6px;border:1px solid rgba(0,0,0,0.06);">
                ${card('🐝', `${withQueen.length}/${built.length}`, lang==='en' ? 'colonies' : 'včelstev')}
                ${grandCount > 0 ? card('🛖', grandCount, lang==='en' ? 'Great Hives' : 'Velkých úlů') : ''}
                ${avgQueen ? card('⭐', avgQueen, lang==='en' ? 'avg. quality' : 'prům. kvalita') : ''}
                ${bestHive ? card('👑', bestHive.queenName, lang==='en' ? `top (str. ${bestHive.strength}/10)` : `top (síla ${bestHive.strength}/10)`) : ''}
                ${card('🍯', stats.totalHoney, lang==='en' ? 'honey total' : 'medu celkem')}
                ${card('🕯️', stats.totalWax, lang==='en' ? 'wax total' : 'vosku celkem')}
                ${stats.totalPropolis > 0 ? card('🟤', stats.totalPropolis, lang==='en' ? 'propolis total' : 'propolisu celkem') : ''}
                ${card('📖', stats.totalCollections, lang==='en' ? 'harvests' : 'sklizní')}
            </div>`;
        }

        return dashboardRow + statusRow;
    },

    renderApiary: function() {
        const el = document.getElementById('apiary-container');
        if (!el) return;
        const hasTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_liber_apium');

        if (!hasTech) {
            el.innerHTML = `
                <div style="text-align:center; padding:40px 20px; opacity:0.7;">
                    <div style="font-size:3rem; margin-bottom:16px;">🐝</div>
                    <div style="font-style:italic; font-size:0.95rem; margin-bottom:12px;">
                        <em>Apiarium clausum est.</em>
                    </div>
                    <div style="font-size:0.82rem; opacity:0.75;">
                        ${t('garden.apiaryLocked')}
                    </div>
                </div>`;
            return;
        }

        // Inicializace apiary v GameState pokud chybí
        if (!GameState.apiary) {
            GameState.apiary = Array.from({length: 6}, () => ({
                built: false,
                hasQueen: false,
                queenName: null,
                queenStrength: 0,
                queenVarroaResist: 0,
                queenWinter: 0,
                strength: 0,
                varroa: 0,
                swarmMood: 0,
                lastCollectAt: 0,
            }));
        }

        // Celoživotní statistiky apiária — "high stats" pro Včelařův přehled (dashboard)
        if (!GameState.apiaryStats) {
            GameState.apiaryStats = { totalHoney: 0, totalWax: 0, totalPropolis: 0, totalBeeBread: 0, totalCollections: 0 };
        }

        // Migrace starých save — přidej chybějící pole (varroaRisk boolean → varroa gradient)
        GameState.apiary.forEach(h => {
            if (h.queenName         === undefined || (h.hasQueen && h.queenName === null)) {
                h.queenName = h.hasQueen ? (typeof Game !== 'undefined' && Game._randomQueenName ? Game._randomQueenName() : 'Matka') : null;
            }
            if (h.queenStrength     === undefined) h.queenStrength     = 0;
            if (h.queenVarroaResist === undefined) h.queenVarroaResist = h.hasQueen ? (Math.floor(Math.random()*3)+2) : 0;
            if (h.queenWinter       === undefined) h.queenWinter       = h.hasQueen ? (Math.floor(Math.random()*3)+2) : 0;
            if (h.queenMildness     === undefined) h.queenMildness     = h.hasQueen ? (Math.floor(Math.random()*3)+2) : 0; // MRD 5.2
            if (h.queenSwarm        === undefined) h.queenSwarm        = h.hasQueen ? (Math.floor(Math.random()*3)+2) : 0; // MRD 5.2
            if (h.strength          === undefined) h.strength          = h.hasQueen ? 3 : 0;
            if (h.varroa            === undefined) h.varroa            = h.varroaRisk ? 50 : 0;
            if (h.varroaRevealed    === undefined) h.varroaRevealed    = false; // MRD 5.1
            if (h.lastCutAt         === undefined) h.lastCutAt         = 0; // MRD 5.3
            if (h.swarmMood         === undefined) h.swarmMood         = 0;
        });

        const season = Game._getApiarySeason ? Game._getApiarySeason() : 'summer';
        const seasonLabel = { spring: t('garden.seasonSpring'), summer: t('garden.seasonSummer'), autumn: t('garden.seasonAutumn'), winter: t('garden.seasonWinter') };
        const COLLECT_HOURS = { spring: 16, summer: 8, autumn: 20, winter: 999 };
        const hours = COLLECT_HOURS[season] || 12;
        const now = Date.now();

        // Zimní check
        if (Game.checkApiaryWinter) Game.checkApiaryWinter();

        let html = `<p class="text-sm" style="margin-bottom:12px; opacity:0.75;">${t('garden.apiaryDesc')}</p>`;
        const _apLang = (typeof UI !== 'undefined' && UI.lang && UI.lang()==='en')?'en':'cs';
        html += this._zahradaStatsBar(_apLang, [seasonLabel[season] || '', this._brotherBadge('apiarium', _apLang)]);
        html += this._buildApiaryOverviewBar(GameState.apiary, now, hours, season);
        html += `<div class="garden-grid">`;

        GameState.apiary.forEach((hive, idx) => {
            let content = '';
            let btn = '';
            let extra = '';

            if (!hive.built) {
                // ── Prázdný slot ───────────────────────────────────────────
                const canBuild = (GameState.inventory['stick'] || 0) >= 10 && (GameState.inventory['rope'] || 0) >= 5;
                const hasGrandItem = (GameState.inventory['velky_ul_2'] || 0) > 0 || (GameState.inventory['velky_ul_1'] || 0) > 0;
                const _gLang = (typeof UI !== 'undefined' && UI.lang && UI.lang()==='en') ? 'en' : 'cs';
                content = `<div class="plot-soil" style="opacity:0.3;">🪵</div>
                           <div class="text-sm">${t('garden.apiaryEmpty')}</div>`;
                btn = `<button class="craft-btn" onclick="Game.buildHive(${idx})"
                        ${canBuild ? '' : 'disabled'} style="font-size:0.75rem;">
                        ${t('garden.apiaryBuild')}</button>`;
                if (hasGrandItem) {
                    btn += `<button class="craft-btn" onclick="Game.buildGrandHive(${idx})" style="font-size:0.75rem;margin-top:4px;">
                        ${_gLang === 'en' ? '🛖 Build Great Hive' : '🛖 Postavit Velký úl'}</button>`;
                }

            } else if (!hive.hasQueen) {
                // ── Úl bez matky ───────────────────────────────────────────
                const hasQueen = (GameState.inventory['queen_bee'] || 0) > 0;
                const hasVeteran = (GameState.inventory['veteran_queen'] || 0) > 0;
                content = `<div class="plot-soil" style="opacity:0.5;">🪹</div>
                           <div class="text-sm">${t('garden.apiaryNoQueen')}</div>`;
                btn = `<button class="craft-btn" onclick="Game.addQueen(${idx})"
                        ${hasQueen ? '' : 'disabled'} style="font-size:0.75rem;">
                        ${t('garden.apiaryAddQueen')}</button>`;
                if (hasVeteran) {
                    btn += `<button class="craft-btn" onclick="Game.breedQueen(${idx})"
                             style="font-size:0.7rem; margin-top:4px; background:rgba(150,110,40,0.75);"
                             title="${t('garden.apiaryVeteranTip')}">
                             ${t('garden.apiaryVeteranBreed')}</button>`;
                }

            } else {
                // ── Aktivní úl ─────────────────────────────────────────────
                const strength = hive.strength || 3;
                const stars = '⭐'.repeat(Math.min(5, Math.ceil(strength / 2)));
                const _gLang2 = (typeof UI !== 'undefined' && UI.lang && UI.lang()==='en') ? 'en' : 'cs';
                const grandBadge = hive.grand
                    ? `<div style="font-size:0.68rem; color:var(--accent-gold); margin-bottom:2px;">🛖 ${_gLang2==='en' ? 'Great Hive' : 'Velký úl'} (${hive.grand === 2 ? 'II' : 'I'})</div>`
                    : '';
                const queenInfo = hive.queenName
                    ? `<div style="font-size:0.72rem; opacity:0.65; font-style:italic;">
                         👑 ${hive.queenName} ${'★'.repeat(hive.queenStrength || 2)}
                       </div>
                       <div style="font-size:0.65rem; opacity:0.55;" title="${t('garden.apiaryPestResistTip')}">
                         🛡️${'★'.repeat(hive.queenVarroaResist || 2)} ❄️${'★'.repeat(hive.queenWinter || 2)}
                       </div>
                       <div style="font-size:0.65rem; opacity:0.55;" title="${t('garden.apiaryTemperTip')}">
                         🕊️${'★'.repeat(hive.queenMildness || 2)} 🌪️${'★'.repeat(hive.queenSwarm || 2)}
                       </div>`
                    : '';

                // Odhad příští sklizně — rovnou na kartě, žádný klikání (mimo zimu)
                let yieldEstimate = '';
                if (season !== 'winter') {
                    const honeyBaseMap = { spring: 1, summer: 3, autumn: 1 };
                    const waxBaseMap = { spring: 1, summer: 1, autumn: 2 };
                    const wMod = Game._apiaryWeatherMod ? Game._apiaryWeatherMod() : 1.0;
                    const sMod = (hive.strength || 3) / 5;
                    const qMod = (hive.queenStrength || 3) / 3;
                    const vPenalty = (hive.varroa || 0) >= 70 ? 0.5 : (hive.varroa || 0) >= 40 ? 0.8 : 1.0;
                    const gMult = hive.grand === 2 ? 1.5 : hive.grand === 1 ? 1.2 : 1.0;
                    const estHoney = Math.max(1, Math.round((honeyBaseMap[season] || 1) * sMod * qMod * wMod * vPenalty * gMult));
                    const estWax = Math.max(1, Math.round((waxBaseMap[season] || 1) * sMod * vPenalty * gMult));
                    yieldEstimate = `<div style="font-size:0.65rem; opacity:0.5; margin-top:2px;">
                        ~🍯${estHoney} ~🕯️${estWax}${!hive.varroaRevealed ? ' ❔' : ''}
                    </div>`;
                }

                // Varování před zavíječem/plísní (interně varroa) — MRD 5.1: skryté, dokud hráč úl nezkontroluje nebo nesklidí
                const varroa = hive.varroa || 0;
                const varroaWarn = !hive.varroaRevealed
                    ? `<div style="font-size:0.68rem; opacity:0.5; margin-top:2px;">🐝❔ ${t('garden.apiaryPestUnknown')}</div>`
                    : varroa >= 70
                    ? `<div style="font-size:0.72rem; color:#c55; margin-top:2px;">🚨 ${t('garden.apiaryPest')} ${varroa}/100</div>`
                    : varroa >= 40
                    ? `<div style="font-size:0.72rem; color:#c90; margin-top:2px;">⚠️ ${t('garden.apiaryPest')} ${varroa}/100</div>`
                    : varroa > 0
                    ? `<div style="font-size:0.68rem; opacity:0.5; margin-top:2px;">${t('garden.apiaryPest')} ${varroa}/100</div>`
                    : '';

                // Rojivá nálada — jen když je patrná
                const swarmMood = hive.swarmMood || 0;
                const swarmWarn = swarmMood >= 60
                    ? `<div style="font-size:0.72rem; color:#c55; margin-top:2px;">🐝 ${t('garden.apiarySwarmy')}</div>`
                    : swarmMood >= 30
                    ? `<div style="font-size:0.68rem; opacity:0.55; margin-top:2px;">🐝 ${t('garden.apiaryRestless')}</div>`
                    : '';

                if (season === 'winter') {
                    // ── Zima: jen přikrmení ────────────────────────────────
                    content = `<div class="plot-soil" style="color:#7aa;">❄️</div>
                               <div class="text-sm">${t('garden.apiaryWintering')}</div>`;
                    extra = grandBadge + queenInfo + varroaWarn + swarmWarn +
                        `<div style="font-size:0.72rem; margin-top:3px;">${stars}</div>`;
                    const hasHoney = (GameState.inventory['honey'] || 0) >= 1;
                    btn = `<button class="craft-btn" onclick="Game.feedHive(${idx})"
                            ${hasHoney ? '' : 'disabled'} style="font-size:0.72rem;">
                            🍯 ${t('garden.apiaryFeed')}</button>`;
                    if (!hive.varroaRevealed) {
                        btn += `<button class="craft-btn" onclick="Game.inspectHive(${idx})"
                                 style="font-size:0.7rem; margin-top:4px; background:rgba(90,90,140,0.6);">
                                 ${t('garden.apiaryInspect')}</button>`;
                    }

                } else {
                    const readyAt = hive.lastCollectAt + (hours * 3600000);
                    if (now >= readyAt) {
                        content = `<div class="plot-soil" style="color:#c5a059;">🐝</div>
                                   <div class="text-sm">${t('garden.apiaryReady')}</div>`;
                        btn = `<button class="craft-btn" onclick="Game.collectHive(${idx})">
                                ${t('garden.apiaryCollect')}</button>`;
                    } else {
                        const waitH = Math.ceil((readyAt - now) / 3600000);
                        content = `<div class="plot-soil" style="color:#888;">🐝</div>
                                   <div class="text-sm">${t('garden.apiaryWorking')}</div>`;
                        btn = `<button class="craft-btn" disabled style="font-size:0.72rem;">
                                ${t('garden.apiaryWait')} ${waitH}h</button>`;
                    }
                    extra = grandBadge + queenInfo + varroaWarn + swarmWarn +
                        `<div style="font-size:0.72rem; margin-top:3px; opacity:0.7;">${stars}</div>` + yieldEstimate;
                    if (!hive.varroaRevealed) {
                        btn += `<button class="craft-btn" onclick="Game.inspectHive(${idx})"
                                 style="font-size:0.7rem; margin-top:4px; background:rgba(90,90,140,0.6);">
                                 ${t('garden.apiaryInspect')}</button>`;
                    }

                    // Vykouření úlu — dostupné jakmile je tlak patrný
                    if (varroa > 0) {
                        const hasThyme = (GameState.inventory['thyme'] || 0) >= 1;
                        btn += `<button class="craft-btn" onclick="Game.treatVarroa(${idx})"
                                 ${hasThyme ? '' : 'disabled'}
                                 style="font-size:0.7rem; margin-top:4px; background:rgba(60,120,60,0.8);">
                                 ${t('garden.apiarySmoke')}</button>`;
                    }

                    // Řez matečníků — aktivní správa roje (MRD 5.3), jen s tech_custos_apium
                    const hasCustosApium = GameState.researchedTechs && GameState.researchedTechs.includes('tech_custos_apium');
                    if (hasCustosApium && (hive.swarmMood || 0) > 0) {
                        const cutCooldownLeft = ((hive.lastCutAt || 0) + (12 * 3600000)) - now;
                        if (cutCooldownLeft > 0) {
                            const waitCutH = Math.ceil(cutCooldownLeft / 3600000);
                            btn += `<button class="craft-btn" disabled style="font-size:0.7rem; margin-top:4px;">
                                     ✂️ ${waitCutH}h</button>`;
                        } else {
                            btn += `<button class="craft-btn" onclick="Game.cutQueenCells(${idx})"
                                     style="font-size:0.7rem; margin-top:4px; background:rgba(150,110,40,0.75);">
                                     ✂️ ${t('garden.apiaryCutCells')}</button>`;
                        }
                    }

                    // Oddělek — silné včelstvo (síla ≥6) může založit nový úl ve volném slotu (MRD 5.4)
                    if (hasCustosApium && (hive.strength || 0) >= 6 && GameState.apiary.some(h => !h.built)) {
                        btn += `<button class="craft-btn" onclick="Game.makeNuc(${idx})"
                                 style="font-size:0.7rem; margin-top:4px; background:rgba(90,140,90,0.7);"
                                 title="${t('garden.apiaryNucTip')}">
                                 ${t('garden.apiaryNuc')}</button>`;
                    }
                }
            }

            html += `<div class="garden-plot">
                        ${content}
                        ${extra}
                        <div style="margin-top:auto; display:flex; flex-direction:column; gap:4px;">
                            ${btn}
                        </div>
                     </div>`;
        });

        html += `</div>`;

        // MRD 5.6 — Zrání propolisové tinktury (vzor Foudres), jen když je co zrát/vyzvednout
        const tinkturaHave = GameState.inventory['propolis_tinktura'] || 0;
        const aging = GameState.apiaryTinkturaAging;
        if (aging || tinkturaHave > 0) {
            html += `<div style="margin-top:12px; padding:12px 14px; background:rgba(150,110,40,0.06); border-radius:8px; border-left:3px solid rgba(150,110,40,0.4);">`;
            html += `<div style="font-weight:bold; font-size:0.85rem; margin-bottom:6px;">🏺 ${_apLang==='en'?'Aging tincture':'Zrání tinktury'}</div>`;
            if (aging) {
                const daysLeft = Math.max(0, Math.ceil((aging.readyAt - now) / 86400000));
                const ready = now >= aging.readyAt;
                html += `<div style="font-size:0.78rem; opacity:0.75; margin-bottom:6px;">
                    ${_apLang==='en'?'Tincture':'Tinktura'} ×${aging.amount} — ${ready ? (_apLang==='en'?'ready!':'hotovo!') : (daysLeft+'d')}
                </div>
                <button class="craft-btn" onclick="Game.collectTinkturaAging()" ${ready?'':'disabled'} style="background:${ready?'#4a7c59':'#888'};">
                    🏺 ${_apLang==='en'?'Collect':'Vyzvednout'}</button>`;
            } else {
                html += `<div style="font-size:0.72rem; opacity:0.6; margin-bottom:6px;">${_apLang==='en'?'Available':'K dispozici'}: ${tinkturaHave}</div>
                <input type="number" id="apiary-aging-amount" min="1" max="${tinkturaHave}" placeholder="${_apLang==='en'?'amount':'množství'}" style="font-size:0.72rem;padding:3px;width:100%;margin-bottom:4px;">
                <button class="craft-btn" onclick="Game.startTinkturaAging(document.getElementById('apiary-aging-amount').value)" style="font-size:0.75rem;">
                    🏺 ${_apLang==='en'?'Set to age (10d)':'Uložit ke zrání (10d)'}</button>`;
            }
            html += `</div>`;
        }

        el.innerHTML = html;
    },

    // Herbularius II (winter-garden-mrd-2026-12-26.md): five herb beds under the windows of the kitchen corridor.
    // Ordinary beds of GameState.garden behind the outdoor ones, so everything that tends the garden tends them too.
    // The same troughs are shown in Subterra (SubterraneumBridge.gardenReply).
    INDOOR_FROM: 16,
    INDOOR_BEDS: 5,
    indoorBuilt: function() {
        return !!(GameState.storage && GameState.storage.herbularius_ii && GameState.storage.herbularius_ii.built);
    },

    // Herbs sown outdoors in winter take twice as long. Decided at sowing, so a bed never grows backwards when the season turns.
    WINTER_HERB_MULT: 2,
    _sownInCold: function(plot) {
        return plot.cropType === 'herb' && !plot.indoor && Game._getApiarySeason() === 'winter';
    },
    markSown: function(plot) { plot.cold = this._sownInCold(plot); },
    // May Day: every growing bed moves on by a share of its own growing time. Returns how many beds moved.
    hastenBeds: function(share) {
        const speed = CONFIG.GROWTH_SPEED * (GameState.researchedTechs.includes('tech_advanced_farming') ? 2 : 1);
        let moved = 0;
        GameState.garden.forEach(plot => {
            if (plot.state !== 2 || !plot.plantedAt) return;
            const needed = this.bedGrowHours(plot) * 3600000 / speed;
            if (Date.now() >= plot.plantedAt + needed) return;
            plot.plantedAt -= needed * share;
            moved++;
        });
        return moved;
    },
    bedGrowHours: function(plot) {
        return this.getGrowHours(plot.crop) * (plot.cold ? this.WINTER_HERB_MULT : 1);
    },

    _syncGardenLocks: function() {
        const techs = GameState.researchedTechs || [];
        let unlocked = 2;
        if (techs.includes('tech_garden_expand'))        unlocked = Math.max(unlocked, 4);
        if (techs.includes('tech_garden_expand_2'))      unlocked = Math.max(unlocked, 6);
        if (techs.includes('tech_garden_expand_3'))      unlocked = Math.max(unlocked, 8);
        if (techs.includes('tech_horticulture'))         unlocked = Math.max(unlocked, 10);
        if (techs.includes('tech_advanced_farming'))     unlocked = Math.max(unlocked, 14);
        if (techs.includes('tech_hortus_conclusus'))     unlocked = Math.max(unlocked, 16);

        // Migrace: přidat sloty 14–15 pokud chybí
        while (GameState.garden.length < 16) {
            const defaults = [
                { state: 0, water: false, crop: null, plantedAt: 0, cropType: 'herb',    locked: true, fertStage: 0, fertQuality: 0, midGrowFertilized: false },
                { state: 0, water: false, crop: null, plantedAt: 0, cropType: 'special', locked: true, fertStage: 0, fertQuality: 0, midGrowFertilized: false },
            ];
            GameState.garden.push(defaults[GameState.garden.length - 14] || { state: 0, water: false, crop: null, plantedAt: 0, cropType: 'herb', locked: true, fertStage: 0, fertQuality: 0, midGrowFertilized: false });
        }

        while (GameState.garden.length < this.INDOOR_FROM + this.INDOOR_BEDS) {
            GameState.garden.push({ state: 0, water: false, crop: null, plantedAt: 0, cropType: 'herb', locked: true, fertStage: 0, fertQuality: 0, midGrowFertilized: false });
        }

        // Kanonická mapa cropType podle indexu (migrace poškozených save)
        const cropTypeMap = [
            'herb','herb','herb','herb',
            'vegetable','vegetable','vegetable','vegetable',
            'special','special',
            'vegetable','vegetable','vegetable','vegetable',
            'herb','special',
            'herb','herb','herb','herb','herb'
        ];
        GameState.garden.forEach((plot, i) => {
            plot.indoor = i >= this.INDOOR_FROM;
            plot.locked = plot.indoor ? !this.indoorBuilt() : i >= unlocked;
            if (cropTypeMap[i]) plot.cropType = cropTypeMap[i];
            // MRD zahony-tiers — starý save neměl fertStage vůbec; plot už v setí/růstu
            // pod starým pravidlem musel projít hnojením, takže tier 1 (bez regrese)
            if (plot.fertStage === undefined) plot.fertStage = (plot.state >= 1) ? 1 : 0;
            if (plot.fertQuality === undefined) plot.fertQuality = (plot.state >= 1) ? 1 : 0;
            if (plot.midGrowFertilized === undefined) plot.midGrowFertilized = false;
        });
    },

    renderGarden: function() {
        // Obnovit aktivní tab po renderAll
        const activeTab = this._activeTab || 'zahony';
        if (activeTab !== 'zahony' || document.getElementById('garden-tab-zahony').style.display === 'none') {
            // Přepnout na správný tab bez animace
            const btn = document.getElementById('garden-tab-btn-' + activeTab);
            this.switchGardenTab(activeTab, btn);
            return;
        }
        const el = document.getElementById('garden-container');
        this._syncGardenLocks();

        // Calculate growth time with tech bonuses (per-plodina, viz GARDEN_PLANTS_DB.growHours)
        let growthSpeed = CONFIG.GROWTH_SPEED;
        if(GameState.researchedTechs.includes('tech_advanced_farming')) {
            growthSpeed *= 2.0; // +100% faster growth
        }
        
        const hasCustomPlant = GameState.researchedTechs.includes('tech_hortus_conclusus');
        const lang = (typeof UI !== 'undefined' && UI.lang) ? UI.lang() : 'cs';

        let html = this._zahradaStatsBar(lang, [this._brotherBadge('zahony', lang)]);
        if (Game._getApiarySeason() === 'winter') html += `<p class="text-sm" style="margin-bottom:10px;">❄️ ${t('garden.winterHerbs').replace('{n}', this.WINTER_HERB_MULT)}${this.indoorBuilt() ? ' ' + t('garden.winterHerbsIndoor') : ''}</p>`;
        html += `<div class="garden-grid">`;

        GameState.garden.forEach((plot, idx) => {
            let c = "", b = "", typeLabel = "";
            if (plot.indoor) {
                if (!hasCustomPlant) return;    // Hortus Conclusus comes first
                if (idx === this.INDOOR_FROM) html += `</div>${this._indoorHead()}<div class="garden-grid">`;
                if (plot.locked) return;
            }
            const growHoursForPlot = this.bedGrowHours(plot);
            const needed = (growHoursForPlot * 3600000) / growthSpeed;
            
            if(plot.locked) {
                c = `<div class="plot-soil" style="opacity:0.2">🔒</div><div class="text-sm">${t('garden.locked')}</div>`;
                b = `<button class="craft-btn" disabled>${t('garden.lockedTech')}</button>`;
            }
            else if (plot.state === 0) { 
                if(plot.cropType === 'herb') typeLabel = t('garden.herb');
                else if(plot.cropType === 'vegetable') typeLabel = t('garden.vegetable');
                else if(plot.cropType === 'special') typeLabel = t('garden.special');
                c = `<div class="plot-soil" style="opacity:0.3">🟫</div><div class="text-sm">${typeLabel}</div>`; 
                b = `<button class="craft-btn" onclick="Game.farmAction(${idx})">${t('garden.fertilize')}</button>
                     <button class="craft-btn" onclick="Game.skipFertilize(${idx})" style="font-size:0.68rem;margin-top:3px;opacity:0.75;"
                             title="${lang==='en'?'Sow now, lower yield (~60%), no fertilizer needed':'Zasadit hned, nižší výnos (~60 %), bez hnojiva'}">
                             🟫 ${lang==='en'?'Sow without fertilizer':'Zasadit bez hnojiva'}</button>`; 
            }
            else if (plot.state === 1) {
                if(plot.cropType === 'herb') typeLabel = t('garden.herb');
                else if(plot.cropType === 'vegetable') typeLabel = t('garden.vegetable');
                else if(plot.cropType === 'special') typeLabel = t('garden.special');
                c = `<div class="plot-soil">🟫</div><div class="text-sm">${typeLabel}</div>`;
                if (hasCustomPlant) {
                    // Custom select — filtrovat podle cropType, jen ty co máme semena
                    let opts = Object.entries(GardenSystem.GARDEN_PLANTS_DB)
                        .filter(([, p]) => p.cropType === plot.cropType && (GameState.inventory[p.seed] || 0) > 0)
                        .map(([key, p]) => `<option value="${key}">${p.icon} ${lang==='en'?p.name_en:p.name} (${GameState.inventory[p.seed]||0}×) · ≈ ${GardenSystem._fmtGrowTime(GardenSystem.getGrowHours(key) * (GardenSystem._sownInCold(plot) ? GardenSystem.WINTER_HERB_MULT : 1), growthSpeed)}</option>`)
                        .join('');
                    // Legacy: staré seeds_vegetable (dřív sdílené mrkví+cibulí) — vysází namátkou
                    // jednu z nich, dokud se zásoba přirozeně nevyčerpá (zahrada-rust-kveteni-mrd)
                    if (plot.cropType === 'vegetable' && (GameState.inventory['seeds_vegetable'] || 0) > 0) {
                        opts += `<option value="__legacy_vegetable__">🌱 ${lang==='en'?'Old vegetable seed (random)':'Stará semena zeleniny (namátkou)'} (${GameState.inventory['seeds_vegetable']}×)</option>`;
                    }
                    if (opts) {
                        b = `<select id="gp-sel-${idx}" style="font-size:0.7rem;margin-bottom:3px;width:100%;border-radius:6px;padding:2px;">${opts}</select>
                             <button class="craft-btn" onclick="GardenSystem.plantGardenPlot(${idx}, document.getElementById('gp-sel-${idx}').value)">${t('garden.plant')}</button>`;
                    } else {
                        b = `<button class="craft-btn" onclick="Game.farmAction(${idx})">${t('garden.sow')}</button>
                             <div style="font-size:0.68rem;opacity:0.6;margin-top:2px;">${t('garden.noSeedsAvail')}</div>`;
                    }
                } else {
                    b = `<button class="craft-btn" onclick="Game.farmAction(${idx})">${t('garden.sow')}</button>`;
                }
            }
            else if (plot.state === 2) {
                const cropIcon = ItemsDB[plot.crop] ? ItemsDB[plot.crop].icon : '🌱';
                const cropName = ItemsDB[plot.crop] ? (lang==='en' ? ItemsDB[plot.crop].name_en : ItemsDB[plot.crop].name) : '';
                const isMature = Date.now() >= plot.plantedAt + needed;
                // MRD zahony-tiers — malý odznak aktuálního tieru + tlačítko přihnojit (hard cap 1×), skryto po dozrání
                let tierBadge = '';
                if (plot.midGrowFertilized) tierBadge = `<div style="font-size:0.62rem;opacity:0.6;margin-top:2px;">🌱+ ${lang==='en'?'boosted':'posíleno'}</div>`;
                else if (plot.fertStage < 1) tierBadge = `<div style="font-size:0.62rem;opacity:0.5;margin-top:2px;">🟫 ${lang==='en'?'no fertilizer':'bez hnojiva'}</div>`;
                else if (plot.fertQuality === 2) tierBadge = `<div style="font-size:0.62rem;opacity:0.5;margin-top:2px;">♻️ ${lang==='en'?'compost':'kompost'}</div>`;
                const midFertBtn = (!isMature && !plot.midGrowFertilized)
                    ? `<button class="craft-btn" onclick="Game.fertilizeDuringGrowth(${idx})" style="font-size:0.65rem;margin-top:2px;opacity:0.8;"
                        title="${lang==='en'?'Fertilize once more — boosts yield, hard cap for now':'Přihnojit ještě jednou — zvýší výnos, zatím tvrdý strop'}">
                        🌱 ${lang==='en'?'Fertilize':'Hnojit'}</button>`
                    : '';
                if (!plot.water) { 
                    c = `<div class="plot-soil">${cropIcon}</div><div class="text-sm">${cropName||t('garden.dry')}</div>${tierBadge}`; 
                    b = `<button class="craft-btn" onclick="Game.farmAction(${idx})">${t('garden.water')}</button>${midFertBtn}`; 
                }
                else if (!isMature) { 
                    const growPct = Math.min(1, Math.max(0, (Date.now() - plot.plantedAt) / needed));
                    const iconSize = (1.0 + growPct * 1.0).toFixed(2);
                    c = `<div class="plot-soil" style="color:#888; font-size:${iconSize}rem;">${cropIcon}</div><div class="text-sm">${cropName||t('garden.growing')}</div>${tierBadge}`; 
                    b = `<button class="craft-btn" disabled>${t('garden.wait')}</button>${midFertBtn}`;
                    if (hasCustomPlant) b += ` <button class="craft-btn" style="background:#8b4a3a;margin-top:3px;font-size:0.7rem;" onclick="GardenSystem.uprootGardenPlot(${idx})">🪴 ${t('garden.uproot')}</button>`;
                }
                else { 
                    c = `<div class="plot-soil" style="color:#4caf50">${cropIcon}</div><div class="text-sm">${cropName||t('garden.grown')}</div>`; 
                    const gp = this.GARDEN_PLANTS_DB[plot.crop];
                    if (gp && gp.canFlower) {
                        b = `<button class="craft-btn" onclick="Game.farmAction(${idx})">${t('garden.harvest')}</button>
                             <button class="craft-btn" style="background:#c5a059;margin-top:3px;font-size:0.7rem;" onclick="GardenSystem.letFlower(${idx})">🌸 ${lang==='en'?'Let flower':'Nechat vykvést'}</button>`;
                    } else {
                        b = `<button class="craft-btn" onclick="Game.farmAction(${idx})">${t('garden.harvest')}</button>`;
                    }
                    if (hasCustomPlant) b += ` <button class="craft-btn" style="background:#8b4a3a;margin-top:3px;font-size:0.7rem;" onclick="GardenSystem.uprootGardenPlot(${idx})">🪴 ${t('garden.uproot')}</button>`;
                }
            }
            else if (plot.state === 3) {
                // Kvetení — čeká na semínka, žádná plodina (zahrada-rust-kveteni-mrd)
                const gp = this.GARDEN_PLANTS_DB[plot.crop];
                const flowerNeeded = (growHoursForPlot * 3600000) / growthSpeed; // stejná doba jako dozrání
                if (Date.now() < (plot.floweredAt || 0) + flowerNeeded) {
                    const growPct = Math.min(1, Math.max(0, (Date.now() - (plot.floweredAt||0)) / flowerNeeded));
                    const iconSize = (1.0 + growPct * 1.0).toFixed(2);
                    c = `<div class="plot-soil" style="color:#c58fd9; font-size:${iconSize}rem;">🌸</div><div class="text-sm">${lang==='en'?'Flowering':'Kvete'}</div>`;
                    b = `<button class="craft-btn" disabled>${t('garden.wait')}</button>`;
                } else {
                    c = `<div class="plot-soil" style="color:#c58fd9">🌸</div><div class="text-sm">${lang==='en'?'Seeds ready':'Semínka zralá'}</div>`;
                    b = `<button class="craft-btn" onclick="GardenSystem.collectSeeds(${idx})">🌱 ${lang==='en'?'Collect seeds':'Sklidit semínka'}</button>`;
                }
                b += ` <button class="craft-btn" style="background:#8b4a3a;margin-top:3px;font-size:0.7rem;" onclick="GardenSystem.uprootGardenPlot(${idx})">🪴 ${t('garden.uproot')}</button>`;
            }
            html += `<div class="garden-plot">${c}<div style="margin-top:auto">${b}</div></div>`;
        });

        html += `</div>`;
        el.innerHTML = html;
    },

    // Heading of the indoor beds; until they exist it says what to do about it
    _indoorHead: function() {
        const key = this.indoorBuilt() ? 'indoorNote' : (GameState.researchedTechs || []).includes('tech_herbularius_ii') ? 'indoorBuild' : 'indoorResearch';
        return `<div data-testid="herbularius-ii" style="margin:18px 0 10px;"><b>🪟 ${t('garden.indoorTitle')}</b>
            <div class="text-sm" style="opacity:0.8;">${t('garden.' + key)}${this.indoorBuilt() && SubterraneumBridge.isVisible() ? ' ' + t('garden.indoorBelow') : ''}</div></div>`;
    },
    // ════════════════════════════════════════════════════════════════════════
    // POLE (Ager) — polní hospodářství
    // ════════════════════════════════════════════════════════════════════════

    _syncFieldLocks: function() {
        const techs = GameState.researchedTechs || [];
        let unlocked = 2;
        if (techs.includes('tech_de_re_rustica'))  unlocked = Math.max(unlocked, 4);
        if (techs.includes('tech_crop_rotation'))  unlocked = Math.max(unlocked, 6);
        if (techs.includes('tech_polnosti_ii'))    unlocked = Math.max(unlocked, 14);
        if (techs.includes('tech_polnosti_iii'))   unlocked = Math.max(unlocked, 18);
        GameState.fields.forEach((f, i) => { f.locked = i >= unlocked; });
    },

    // Polnosti III (polnosti-iii-vozovy-park-mrd.md §2, 18.9.2026): pružné
    // osivo se řídí typem slotu (field.type === 'flexible'), ne napevno
    // zadrátovaným indexem — sloty 0–1 zůstávají 'normal' se svým vlastním
    // idx<2 rozsahem (2–10, beze změny, viz renderFieldTab/sowField), nové
    // sloty 14–17 dostávají vlastní tier s rozsahem 5–20.
    FIELD_FLEXIBLE_SEED_RANGE: { min: 5, max: 20 },

    _makeFieldSlot: function(i) {
        return {
            locked: i >= 2,    // výchozí, _syncFieldLocks pak přepočítá
            state: 'empty',    // empty | ploughed | sown | growing | ready
            crop: null,        // id plodiny
            phase: 0,          // 0-3 (orba/klíčení/růst/zrání)
            phaseStart: 0,     // timestamp začátku fáze
            watered: false,
            wateredPhases: 0,  // kolik fází bylo zalitých v aktuálním cyklu (0-3, sucho-kompenzace)
            strawBonus: false, // má Humno?
            // Polnosti II: 11 normálních + 3 úhorné; Polnosti III (18.9.2026):
            // dalších 4 sloty (14–17) jako druhý, dražší pružný tier — 'flexible'.
            type: i < 11 ? 'normal' : (i < 14 ? 'fallow' : 'flexible'),
        };
    },

    _initFields: function() {
        if (!GameState.fields) {
            GameState.fields = Array.from({length: 18}, (_, i) => this._makeFieldSlot(i));
        }
        // Migrace — existující save měl jen 6/14 slotů, doplnit na 18 + type pole
        while (GameState.fields.length < 18) {
            GameState.fields.push(this._makeFieldSlot(GameState.fields.length));
        }
        GameState.fields.forEach((f, i) => {
            if (f.strawBonus === undefined) f.strawBonus = false;
            if (f.wateredPhases === undefined) f.wateredPhases = 0;
            if (f.type === undefined) f.type = i < 11 ? 'normal' : (i < 14 ? 'fallow' : 'flexible');
            // fields-winter-mrd (29.8.2026): staré savy bez per-plodina timing/frost stavu
            if (f.phaseMs === undefined) f.phaseMs = null;
            if (f.lastFrostCheckDate === undefined) f.lastFrostCheckDate = null;
        });
        this._syncFieldLocks();
    },

    // ── ZÁHONY — databáze plantovatelných rostlin ────────────────────────────
    GARDEN_PLANTS_DB: {
        // cropType: 'herb'
        herb_red:    { cropType:'herb',      item:'herb_red',    seed:'seeds_herb',      icon:'🌺', name:'Krvavý květ',    name_en:'Bloodwort',     yield:2, growHours:72 },
        chamomile:   { cropType:'herb',      item:'chamomile',   seed:'seeds_yellow',    icon:'🌼', name:'Heřmánek',       name_en:'Chamomile',     yield:2, growHours:72 },
        herb_blue:   { cropType:'herb',      item:'herb_blue',   seed:'seeds_blue',      icon:'💜', name:'Levandule',      name_en:'Lavender',      yield:2, growHours:144 },
        mint:        { cropType:'herb',      item:'mint',        seed:'seeds_mint',      icon:'🌿', name:'Máta',           name_en:'Mint',          yield:2, growHours:36 },
        thyme:       { cropType:'herb',      item:'thyme',       seed:'seeds_thyme',     icon:'🌿', name:'Tymián',         name_en:'Thyme',         yield:2, growHours:72 },
        kopr:        { cropType:'herb',      item:'kopr',        seed:'seeds_kopr',      icon:'🌿', name:'Kopr',           name_en:'Dill',          yield:2, growHours:72 },
        st_johns_wort:{ cropType:'herb',     item:'st_johns_wort',seed:'seeds_herb',     icon:'🌻', name:'Třezalka',       name_en:"St. John's Wort",yield:2, growHours:144 },
        sage:        { cropType:'herb',      item:'sage',        seed:'seeds_sage',      icon:'🌿', name:'Šalvěj',         name_en:'Sage',          yield:2, growHours:144 },
        lemon_balm:  { cropType:'herb',      item:'lemon_balm',  seed:'seeds_lemon_balm',icon:'🌿', name:'Meduňka',        name_en:'Lemon Balm',    yield:2, growHours:72 },
        fennel:      { cropType:'herb',      item:'fennel',      seed:'seeds_fennel',    icon:'🌿', name:'Fenykl',         name_en:'Fennel',        yield:2, growHours:72 },
        wormwood:    { cropType:'herb',      item:'wormwood',    seed:'seeds_wormwood',  icon:'🌿', name:'Pelyněk',        name_en:'Wormwood',      yield:2, growHours:144 },
        hyssop:      { cropType:'herb',      item:'hyssop',      seed:'seeds_hyssop',    icon:'🌿', name:'Yzop',           name_en:'Hyssop',        yield:2, growHours:72 },
        yarrow:      { cropType:'herb',      item:'yarrow',      seed:'seeds_yarrow',    icon:'🌿', name:'Řebříček',       name_en:'Yarrow',        yield:2, growHours:36 },
        plantain:    { cropType:'herb',      item:'plantain',    seed:'seeds_plantain',  icon:'🌿', name:'Jitrocel',       name_en:'Plantain',      yield:2, growHours:36 },
        // cropType: 'vegetable'
        carrot:      { cropType:'vegetable', item:'carrot',      seed:'seeds_carrot',    icon:'🥕', name:'Mrkev',          name_en:'Carrot',        yield:3, growHours:72,  canFlower:true, seedYield:2 },
        onion:       { cropType:'vegetable', item:'onion',       seed:'seeds_onion',     icon:'🧅', name:'Cibule',         name_en:'Onion',         yield:3, growHours:72,  canFlower:true, seedYield:2 },
        leek:        { cropType:'vegetable', item:'leek',        seed:'seeds_leek',      icon:'🌿', name:'Pór',            name_en:'Leek',          yield:3, growHours:144, canFlower:true, seedYield:2 },
        cabbage:     { cropType:'vegetable', item:'cabbage',     seed:'seeds_cabbage',   icon:'🥬', name:'Zelí',           name_en:'Cabbage',       yield:3, growHours:144, canFlower:true, seedYield:2 },
        radish:      { cropType:'vegetable', item:'radish',      seed:'seeds_radish',    icon:'🌱', name:'Ředkev',         name_en:'Radish',        yield:3, growHours:36 },
        turnip:      { cropType:'vegetable', item:'turnip',      seed:'seeds_turnip',    icon:'🟣', name:'Řepa',           name_en:'Turnip',        yield:3, growHours:72,  canFlower:true, seedYield:2 },
        garlic:      { cropType:'vegetable', item:'garlic',      seed:'seeds_garlic',    icon:'🧄', name:'Česnek',         name_en:'Garlic',        yield:3, growHours:312 },
        // cropType: 'special'
        mandrake:    { cropType:'special',   item:'mandrake',    seed:'seeds_mandrake',  icon:'🌿', name:'Mandragora',     name_en:'Mandrake',      yield:1, growHours:312 },
        belladonna:  { cropType:'special',   item:'belladonna',  seed:'seeds_belladonna',icon:'🫐', name:'Rulík zlomocný', name_en:'Belladonna',    yield:1, growHours:312 },
        poppy:       { cropType:'special',   item:'poppy',       seed:'seeds_poppy',     icon:'🌸', name:'Mák',            name_en:'Poppy',         yield:2, growHours:144 },
        nettle:      { cropType:'special',   item:'nettle',      seed:'seeds_nettle',    icon:'🌿', name:'Kopřiva',        name_en:'Nettle',        yield:3, growHours:36 },
        cannabis:    { cropType:'special',   item:'cannabis',    seed:'seeds_cannabis',  icon:'🌿', name:'Konopí seté',    name_en:'Hemp',          yield:3, growHours:312 },
        hops:        { cropType:'special',   item:'hops',        seed:'seeds_hops',      icon:'🌿', name:'Chmel',          name_en:'Hops',          yield:2, growHours:312 },
    },

    // Doba růstu podle druhu (hodiny) — fallback 24h, pokud druh chybí (zahrada-rust-kveteni-mrd)
    getGrowHours: function(cropId) {
        const p = this.GARDEN_PLANTS_DB[cropId];
        return (p && p.growHours) ? p.growHours : 24;
    },

    // sowing-info (31.10.2026): fill {name} placeholders of an i18n template
    // (t() has no interpolation); unknown placeholders are left as written.
    _fmt: function(tpl, vars) {
        return String(tpl).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined) ? vars[k] : m);
    },

    // sowing-info: bed growth time for the dropdown, hours → "36 h" / "3 d"
    // (real time, already divided by the growth speed of the active techs).
    _fmtGrowTime: function(hours, growthSpeed) {
        const h = Math.max(1, Math.round(hours / (growthSpeed || 1)));
        return h >= 48 ? Math.round(h / 24) + ' d' : h + ' h';
    },

    _plantName: function(plant) {
        return GameState.settings.language === 'en' ? plant.name_en : plant.name;
    },

    // Zasadit konkrétní plodinu (tech_hortus_conclusus)
    plantGardenPlot: function(idx, plantKey) {
        const plot = GameState.garden[idx];
        if (!plot || plot.locked) return;
        if (plot.state !== 1) { UI.notify(t('garden.plotNotReady'), true); return; }

        // Legacy: staré seeds_vegetable od hráčů před novým systémem semen/růstu —
        // namátkou zasadí mrkev nebo cibuli, dokud se zásoba přirozeně nevyčerpá
        if (plantKey === '__legacy_vegetable__') {
            if (!(GameState.inventory['seeds_vegetable'] > 0)) { UI.notify('⚠️ ' + this._fmt(t('garden.notEnoughSeed'), { seed: iName('seeds_vegetable'), have: GameState.inventory['seeds_vegetable'] || 0, need: 1 }), true); return; }
            if (plot.cropType !== 'vegetable') { UI.notify(t('garden.plotNotVegetable'), true); return; }
            Game.removeItem('seeds_vegetable', 1);
            if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
            const legacyPick = this.GARDEN_PLANTS_DB[Math.random() < 0.5 ? 'carrot' : 'onion'];
            plot.state = 2;
            plot.crop = legacyPick.item;
            this.markSown(plot);
            plot.plantedAt = Date.now();
            plot.water = false;
            Game.save();
            GardenSystem.renderGarden();
            UI.notify(this._fmt(t('garden.plotPlantedOld'), { plant: this._plantName(legacyPick) }));
            return;
        }

        const plant = this.GARDEN_PLANTS_DB[plantKey];
        if (!plant) return;
        if (plant.cropType !== plot.cropType) {
            UI.notify(t('garden.plotFor_' + (['herb', 'vegetable'].includes(plot.cropType) ? plot.cropType : 'special')), true);
            return;
        }
        if (!(GameState.inventory[plant.seed] > 0)) {
            UI.notify('⚠️ ' + this._fmt(t('garden.notEnoughSeed'), { seed: iName(plant.seed), have: GameState.inventory[plant.seed] || 0, need: 1 }), true);
            return;
        }
        Game.removeItem(plant.seed, 1);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        plot.state = 2;
        plot.crop = plant.item;
        this.markSown(plot);
        plot.plantedAt = Date.now();
        plot.water = false;
        Game.save();
        GardenSystem.renderGarden();
        UI.notify(this._fmt(t('garden.plotPlanted'), { plant: this._plantName(plant) }));
    },

    // Vykořenit plodinu (vrátí 1 semínko, ale ne pokud právě kvete — o obojí bys přišel zadarmo)
    uprootGardenPlot: function(idx) {
        const plot = GameState.garden[idx];
        if (!plot || plot.locked) return;
        if (plot.state === 0) { UI.notify(t('garden.plotEmpty'), true); return; }
        if (!confirm(t('garden.uprootConfirm'))) return;
        const plant = plot.crop ? Object.values(this.GARDEN_PLANTS_DB).find(p => p.item === plot.crop) : null;
        if (plant && plot.state !== 3) Game.addItem(plant.seed, 1);
        plot.state = 0;
        plot.crop = null;
        plot.water = false;
        plot.plantedAt = 0;
        plot.floweredAt = 0;
        Game.save();
        GardenSystem.renderGarden();
        UI.notify(t('garden.uprooted'));
    },

    // Nechat vykvést místo sklizně — žádná plodina, ale za stejnou dobu jako
    // dozrání dá seedYield semínek (zahrada-rust-kveteni-mrd)
    letFlower: function(idx) {
        const plot = GameState.garden[idx];
        if (!plot || plot.locked || plot.state !== 2) return;
        const gp = this.GARDEN_PLANTS_DB[plot.crop];
        if (!gp || !gp.canFlower) return;
        plot.state = 3;
        this.markSown(plot);
        plot.floweredAt = Date.now();
        Game.save();
        this.renderGarden();
        UI.notify(this._fmt(t('garden.leftToFlower'), { plant: this._plantName(gp) }));
    },

    // Sklizeň semínek po odkvětu
    collectSeeds: function(idx) {
        const plot = GameState.garden[idx];
        if (!plot || plot.locked || plot.state !== 3) return;
        const gp = this.GARDEN_PLANTS_DB[plot.crop];
        if (!gp) return;
        const growthSpeed = CONFIG.GROWTH_SPEED * (GameState.researchedTechs.includes('tech_advanced_farming') ? 2.0 : 1.0);
        const flowerNeeded = (this.bedGrowHours(plot) * 3600000) / growthSpeed;
        if (Date.now() < (plot.floweredAt || 0) + flowerNeeded) { UI.notify(t('garden.notFloweredYet'), true); return; }
        Game.addItem(gp.seed, gp.seedYield || 1);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        plot.state = 0; plot.crop = null; plot.water = false; plot.floweredAt = 0;
        Game.save();
        this.renderGarden();
        UI.notify(t('garden.seedsCollected'));
    },

    // Délka jedné fáze v ms (3 reálné dny) — fallback/default, používá se
    // jen pro staré savy bez field.phaseMs (viz sowField/checkFieldGrowth).
    FIELD_PHASE_MS: 3 * 24 * 60 * 60 * 1000,

    // fields-winter-mrd (29.8.2026): per-plodina doba růstu (dny, léto=1.0×
    // baseline) + mrazuvzdornost. Žito/pšenice = anchor 9 dní (beze změny
    // proti dřívějšímu flat baseline), zbytek škáluje relativně dolů podle
    // reálný rychlosti dozrávání (luštěniny/pohanka nejrychlejší).
    // hardy = tvrdost vůči mrazu (viz FIELD_FREEZE_KILL_CHANCE níž) —
    // historicky obilí (zvlášť žito) přežívá mráz nejlíp (ozimá tradice),
    // teplomilné plodiny (proso/pohanka/luštěniny) umíraj skoro jistě.
    // Sezónní tempo/výnos: FIELD_SEASON_GROWTH_MULT / FIELD_SEASON_YIELD_MULT.
    FIELD_SEASON_GROWTH_MULT: { spring: 1.2, summer: 1.0, autumn: 1.3, winter: 2.0 },
    FIELD_SEASON_YIELD_MULT:  { spring: 0.9, summer: 1.0, autumn: 0.85, winter: 0.7 },
    FIELD_FREEZE_KILL_CHANCE: { hardy: 0.20, medium: 0.60, fragile: 1.0 },

    // Plodiny DB
    CROPS_DB: {
        rye:    { id:'rye_grain',   icon:'🌾', name:'Žito',    name_en:'Rye',     seeds:'seeds_rye',    yield:3, strawYield:2, feedVal:1, growDays:9, hardy:'hardy' },
        wheat:  { id:'wheat_grain', icon:'🌾', name:'Pšenice', name_en:'Wheat',   seeds:'seeds_wheat',  yield:3, strawYield:1, feedVal:0, growDays:9, hardy:'hardy' },
        barley: { id:'barley',      icon:'🌾', name:'Ječmen',  name_en:'Barley',  seeds:'seeds_barley', yield:3, strawYield:2, feedVal:0, growDays:7, hardy:'medium' },
        oats:   { id:'oats',        icon:'🌾', name:'Oves',    name_en:'Oats',    seeds:'seeds_oats',   yield:3, strawYield:2, feedVal:2, growDays:7, hardy:'medium' },
        millet: { id:'millet',      icon:'🌾', name:'Proso',   name_en:'Millet',  seeds:'seeds_millet', yield:4, strawYield:1, feedVal:2, growDays:6, hardy:'fragile' },
        // coquina-tier1-mrd (7.8.2026): nová plodina, dostupná od začátku
        // hry přes sloty 0-1 (proměnlivé množství semen, viz pole-mala-policka-mrd)
        pohanka: { id:'pohanka',    icon:'🌾', name:'Pohanka', name_en:'Buckwheat', seeds:'seeds_pohanka', yield:3, strawYield:1, feedVal:1, growDays:5, hardy:'fragile' },
        peas:   { id:'peas',        icon:'🫛', name:'Hrách',   name_en:'Peas',    seeds:'seeds_peas',   yield:4, strawYield:0, feedVal:1, growDays:5, hardy:'fragile' },
        lentils: { id:'lentils',    icon:'🟤', name:'Čočka',   name_en:'Lentils', seeds:'seeds_lentils', yield:4, strawYield:0, feedVal:1, growDays:5, hardy:'fragile' },
        vetch:  { id:'vikev',       icon:'🌸', name:'Vikev',   name_en:'Vetch',   seeds:'seeds_vikev',  yield:3, strawYield:0, feedVal:2, fallow:true, growDays:5, hardy:'fragile' },
        flax:   { id:'flax_fiber',  icon:'🧵', name:'Len',     name_en:'Flax',    seeds:'seeds_flax',   yield:2, strawYield:1, feedVal:0, growDays:7, hardy:'medium' },
    },

    // ── VINOHRAD (Vinea) — databáze odrůd ────────────────────────────────────
    VINEA_DB: {
        belina:      { id:'belina',      name:'Bělina',      name_en:'Heunisch',    icon:'🍇',
                       ripeDays:90,  windowDays:30, viticis:'viticis_belina',
                       outputs:['mustum','pryk'],    outputPrimary:'mustum' },
        klevner:     { id:'klevner',     name:'Klevner',     name_en:'Klevner',     icon:'🍇',
                       ripeDays:120, windowDays:21, viticis:'viticis_klevner',
                       outputs:['vinum'],            outputPrimary:'vinum' },
        frankovka:   { id:'frankovka',   name:'Frankovka',   name_en:'Frankovka',   icon:'🍇',
                       ripeDays:120, windowDays:21, viticis:'viticis_frankovka',
                       outputs:['vinum_rubrum'],     outputPrimary:'vinum_rubrum' },
        tramin:      { id:'tramin',      name:'Tramín',      name_en:'Traminer',    icon:'🍇',
                       ripeDays:150, windowDays:14, viticis:'viticis_tramin',
                       outputs:['vinum_praeclarum'], outputPrimary:'vinum_praeclarum' },
        modry_janek: { id:'modry_janek', name:'Modrý Janek', name_en:'Modrý Janek', icon:'🍇',
                       ripeDays:105, windowDays:18, viticis:'viticis_modry_janek',
                       outputs:['vinum_obscurum'],   outputPrimary:'vinum_obscurum' },
        baco:        { id:'baco',        name:'Baco Noir (Bago)', name_en:'Baco Noir', icon:'🍇',
                       ripeDays:75,  windowDays:25, viticis:'viticis_baco',
                       outputs:['vinum_baci'],       outputPrimary:'vinum_baci' },
    },

    // ── VINOHRAD (Vinea) — inicializace GameState ─────────────────────────────
    _initVinea: function() {
        if (!GameState.vinea) {
            GameState.vinea = Array.from({length: 6}, () => ({
                state: 'empty',           // empty | planted | growing | ripe | overripe | dormant
                variety: null,            // key do VINEA_DB
                plantedAt: 0,             // timestamp výsadby
                ripeAt: 0,                // timestamp dozrání (plantedAt + ripeDays*ms)
                windowEnd: 0,             // timestamp konce sklizňového okna
                pruned: false,            // byl proveden jarní řez? (+výnos bonus)
                cuttingsAvailable: 0,     // počet dostupných řízků po jarním řezu
                lastWateredAt: 0,         // timestamp poslední zálivky (sucho-kompenzace při sklizni)
            }));
        }
        // Migrace — přidat nová pole pokud chybí
        GameState.vinea.forEach(slot => {
            if (slot.cuttingsAvailable === undefined) slot.cuttingsAvailable = 0;
            if (slot.pruned === undefined) slot.pruned = false;
            if (slot.lastWateredAt === undefined) slot.lastWateredAt = 0;
        });
    },

    // ── VINOHRAD — herní logika ───────────────────────────────────────────────

    plantVine: function(idx, varietyId) {
        this._initVinea();
        const slot = GameState.vinea[idx];
        const variety = this.VINEA_DB[varietyId];
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!slot || !variety) return;
        // Blokace — Vinea musí být postavena
        if (!(GameState.storage && GameState.storage.vinea && GameState.storage.vinea.built)) {
            UI.notify(lang==='en' ? 'Build Vineyard (Vinea) first — Cellarium → Buildings.' : 'Nejprve postav Vinohrad (Vinea) — Cellarium → Budovy.', true); return;
        }
        if (slot.state !== 'empty') {
            UI.notify(lang==='en' ? 'Slot is occupied.' : 'Záhon je obsazený.', true); return;
        }
        if ((GameState.inventory[variety.viticis] || 0) < 1) {
            UI.notify(lang==='en' ? 'No cutting available.' : 'Nemáš řízek.', true); return;
        }
        Game.removeItem(variety.viticis, 1);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        const now = Date.now();
        const DAY_MS = 86400000;
        // Outside the planting window (Mar–Apr) the cutting is set dormant and wakes in spring
        const plantMonth = new Date().getMonth() + 1;
        if (plantMonth < 3 || plantMonth > 4) {
            slot.state     = 'dormant';
            slot.variety   = varietyId;
            slot.plantedAt = 0;
            slot.ripeAt    = 0;
            slot.windowEnd = 0;
            slot.pruned    = false;
            slot.cuttingsAvailable = 0;
            slot.lastWateredAt = 0;
            Game.save();
            this.renderVinohrad();
            UI.notify('🌿 ' + (lang==='en'
                ? (variety.name_en + ' set in the ground. It will wake in spring.')
                : (variety.name + ' zasazena do země. Probudí se na jaře.')));
            return;
        }
        slot.state     = 'planted';
        slot.variety   = varietyId;
        slot.plantedAt = now;
        slot.ripeAt    = now + (variety.ripeDays * DAY_MS);
        slot.windowEnd = now + ((variety.ripeDays + variety.windowDays) * DAY_MS);
        slot.pruned    = false;
        slot.cuttingsAvailable = 0;
        slot.lastWateredAt = 0;
        Game.save();
        this.renderVinohrad();
        UI.notify('🌿 ' + (lang==='en' ? variety.name_en : variety.name) + (lang==='en' ? ' planted.' : ' zasazena.'));
    },

    pruneVine: function(idx) {
        this._initVinea();
        const slot = GameState.vinea[idx];
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!slot || slot.state === 'empty') return;
        if (slot.pruned) { UI.notify(lang==='en' ? 'Already pruned this season.' : 'Již prořezáno.', true); return; }
        const month = new Date().getMonth() + 1;
        if (month < 3 || month > 4) {
            UI.notify(lang==='en' ? '✂️ Pruning is done in spring (March–April).' : '✂️ Prořez se dělá na jaře (březen–duben).', true); return;
        }
        const variety = slot.variety ? this.VINEA_DB[slot.variety] : null;
        slot.pruned = true;
        if (variety) {
            const cuttings = Math.random() < 0.5 ? 2 : 1;
            slot.cuttingsAvailable = cuttings;
            Game.addItem(variety.viticis, cuttings);
            UI.notify('✂️ ' + (lang==='en' ? 'Pruned. +' + cuttings + ' cutting(s).' : 'Prořezáno. +' + cuttings + ' řízek/řízky.'));
        }
        // vigor-audit-mrd (7.8.2026): chybelo
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        Game.save();
        this.renderVinohrad();
    },

    uprootVine: function(idx) {
        this._initVinea();
        const slot = GameState.vinea[idx];
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!slot || slot.state === 'empty') return;
        if (!confirm(lang==='en' ? 'Uproot this vine? It will be permanently destroyed.' : 'Vykořenit tuto révu? Bude nenávratně zničena.')) return;
        slot.state     = 'empty';
        slot.variety   = null;
        slot.plantedAt = 0;
        slot.ripeAt    = 0;
        slot.windowEnd = 0;
        slot.pruned    = false;
        slot.cuttingsAvailable = 0;
        slot.lastWateredAt = 0;
        Game.save();
        this.renderVinohrad();
        UI.notify('🪴 ' + (lang==='en' ? 'Vine uprooted.' : 'Réva vykořeněna.'));
    },

    waterVine: function(idx) {
        this._initVinea();
        const slot = GameState.vinea[idx];
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!slot || (slot.state !== 'planted' && slot.state !== 'growing' && slot.state !== 'ripe')) return;
        if ((Date.now() - (slot.lastWateredAt || 0)) <= 4 * 24 * 3600000) {
            UI.notify(lang==='en' ? 'Already watered recently.' : 'Nedávno zalito.', true); return;
        }
        const techs = GameState.researchedTechs || [];
        const waterCost = techs.includes('tech_field_irrigation') ? 1 : 2;
        if ((GameState.inventory['water'] || 0) < waterCost) {
            UI.notify(lang==='en' ? 'Not enough water.' : 'Nedostatek vody!', true); return;
        }
        Game.removeItem('water', waterCost);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        slot.lastWateredAt = Date.now();
        Game.save();
        this.renderVinohrad();
        UI.notify('💧 ' + (lang==='en' ? 'Watered.' : 'Zalito.'));
    },

    harvestVine: function(idx) {
        this._initVinea();
        const slot = GameState.vinea[idx];
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!slot || slot.state !== 'ripe') { UI.notify(lang==='en'?'Not ready.':'Není zralá.', true); return; }
        const variety = this.VINEA_DB[slot.variety];
        if (!variety) return;

        // Výnos: base 2, +1 za prořez
        let qty = 2;
        if (slot.pruned) qty += 1;

        // Sucho/zálivka — poslední 4 dny (stejné okno jako Pole: countDryDays(3))
        let isDry = false, wasWatered = false;
        try {
            if (typeof WeatherSystem !== 'undefined' && WeatherSystem.countDryDays) {
                isDry = WeatherSystem.countDryDays(3).dry >= 3;
            }
        } catch(e) {}
        wasWatered = (Date.now() - (slot.lastWateredAt || 0)) <= 4 * 24 * 3600000;

        let wateringMult = 1.0;
        if (isDry && !wasWatered) wateringMult = 0.5;       // sucho, nezaléváno — minimální výnos
        else if (isDry && wasWatered) wateringMult = 1.0;   // sucho, ale zaléváno — kompenzováno
        else if (!isDry && wasWatered) wateringMult = 2.0;  // není sucho, přesto zaléváno — bonus
        // !isDry && !wasWatered → 1.0 (výchozí, beze změny)

        qty = Math.max(1, Math.round(qty * wateringMult));

        // Sklizeň dává vždy syrové hrozny — zpracování (lis/fermentace) řeší Prelum/Cella fermentaria
        const outputId = 'grapes_' + variety.id;

        Game.addItem(outputId, qty);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        const itemName = (typeof iName === 'function') ? iName(outputId) : outputId;
        UI.notify('🍇 ' + (lang==='en'?'Harvested: ':'Sklizeno: ') + itemName + ' ×' + qty);
        Game.addKronikaEntry('important',
            '🍇 Vinohrad: sklizeno ' + (typeof iName==='function'?iName(outputId):outputId) + ' ×' + qty + '.',
            '🍇 Vineyard: harvested ' + outputId + ' ×' + qty + '.',
            '🍇 Vinea: collectum ' + outputId + ' ×' + qty + '.'
        );

        // Slot → dormant (réva přežije zimu)
        slot.state = 'dormant';
        Game.save();
        this.renderVinohrad();
    },

    // ── LIS (Prelum) — hrozny → víno / mošt ─────────────────────────────────
    pressGrapes: function(varietyId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!(GameState.storage && GameState.storage.prelum && GameState.storage.prelum.built)) {
            UI.notify(lang==='en' ? 'Build Prelum first.' : 'Nejprve postav Prelum.', true); return;
        }
        const variety = this.VINEA_DB[varietyId];
        if (!variety) return;
        const grapesId = 'grapes_' + varietyId;
        const qty = GameState.inventory[grapesId] || 0;
        if (qty <= 0) {
            UI.notify(lang==='en' ? 'No grapes to press.' : 'Žádné hrozny k lisování.', true); return;
        }

        // 3 lehčí odrůdy → rovnou hotové víno (Bělina dle sucha mustum/pryk)
        // 3 těžší odrůdy → mustum_<odrůda>, čeká na fermentaci v Cella fermentaria
        let outputId;
        if (varietyId === 'belina') {
            let droughtDays = 0;
            try {
                if (typeof WeatherSystem !== 'undefined' && WeatherSystem.countDryDays) {
                    droughtDays = WeatherSystem.countDryDays(6).dry;  // 7denní okno: dnes + 6 dní zpět
                }
            } catch(e) {}
            outputId = droughtDays >= 5 ? 'pryk' : 'mustum';
        } else if (varietyId === 'baco') {
            outputId = 'vinum_baci';
        } else if (varietyId === 'modry_janek') {
            outputId = 'vinum_obscurum';
        } else if (varietyId === 'klevner') {
            outputId = 'mustum_klevner';
        } else if (varietyId === 'frankovka') {
            outputId = 'mustum_frankovka';
        } else if (varietyId === 'tramin') {
            outputId = 'mustum_tramin';
        } else {
            return;
        }

        Game.removeItem(grapesId, qty);
        Game.addItem(outputId, qty);
        GameState.vintages = (GameState.vintages || 0) + 1;   // TechNeeds: the press has been used
        const itemName = (typeof iName === 'function') ? iName(outputId) : outputId;
        UI.notify('🍷 ' + (lang==='en'?'Pressed: ':'Nalisováno: ') + itemName + ' ×' + qty);
        Game.addKronikaEntry('important',
            '🍷 Prelum: nalisováno ' + (typeof iName==='function'?iName(outputId):outputId) + ' ×' + qty + '.',
            '🍷 Prelum: pressed ' + outputId + ' ×' + qty + '.',
            '🍷 Prelum: pressum ' + outputId + ' ×' + qty + '.'
        );
        Game.save();
        this.renderVinohrad();
    },

    // ── FERMENTACE (Cella fermentaria) — mošt → víno ────────────────────────
    fermentMustum: function(varietyId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!(GameState.storage && GameState.storage.cella_fermentaria && GameState.storage.cella_fermentaria.built)) {
            UI.notify(lang==='en' ? 'Build Cella fermentaria first.' : 'Nejprve postav Cella fermentaria.', true); return;
        }
        const mustumId = 'mustum_' + varietyId;
        const qty = GameState.inventory[mustumId] || 0;
        if (qty <= 0) {
            UI.notify(lang==='en' ? 'No must to ferment.' : 'Žádný mošt k fermentaci.', true); return;
        }

        // Frankovka → Vinum Rubrum, Klevner a Tramín → Vinum (generické, beze stopy odrůdy)
        let outputId;
        if (varietyId === 'frankovka') outputId = 'vinum_rubrum';
        else if (varietyId === 'klevner' || varietyId === 'tramin') outputId = 'vinum';
        else return;

        Game.removeItem(mustumId, qty);
        Game.addItem(outputId, qty);
        const itemName = (typeof iName === 'function') ? iName(outputId) : outputId;
        UI.notify('⚗️ ' + (lang==='en'?'Fermented: ':'Zfermentováno: ') + itemName + ' ×' + qty);
        Game.addKronikaEntry('important',
            '⚗️ Cella fermentaria: zfermentováno ' + (typeof iName==='function'?iName(outputId):outputId) + ' ×' + qty + '.',
            '⚗️ Cella fermentaria: fermented ' + outputId + ' ×' + qty + '.',
            '⚗️ Cella fermentaria: fermentatum ' + outputId + ' ×' + qty + '.'
        );
        Game.save();
        this.renderVinohrad();
    },

    // ── FOUDRES — zrání vína (1 běžící sud, 14 dní) ─────────────────────────
    startAging: function(amount) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!(GameState.storage && GameState.storage.foudres && GameState.storage.foudres.built)) {
            UI.notify(lang==='en' ? 'Build Foudres first.' : 'Nejprve postav Foudres.', true); return;
        }
        if (GameState.foudresBarrel) {
            UI.notify(lang==='en' ? 'A barrel is already aging.' : 'Sud už zraje.', true); return;
        }
        amount = parseInt(amount, 10) || 0;
        const have = GameState.inventory['vinum'] || 0;
        if (amount <= 0 || amount > have) {
            UI.notify(lang==='en' ? 'Not enough vinum.' : 'Nedostatek vinum.', true); return;
        }
        Game.removeItem('vinum', amount);
        GameState.foudresBarrel = {
            amount: amount,
            startedAt: Date.now(),
            readyAt: Date.now() + 14 * 86400000,   // 14 herních dní zrání
        };
        UI.notify('🛢️ ' + (lang==='en'?'Barrel started aging.':'Sud uložen ke zrání.'));
        Game.addKronikaEntry('important',
            '🛢️ Foudres: uloženo ' + amount + '× vinum ke zrání.',
            '🛢️ Foudres: ' + amount + '× vinum placed to age.',
            '🛢️ Foudres: ' + amount + '× vinum ad maturationem positum.'
        );
        Game.save();
        this.renderVinohrad();
    },

    collectAging: function() {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const barrel = GameState.foudresBarrel;
        if (!barrel) return;
        if (Date.now() < barrel.readyAt) {
            UI.notify(lang==='en' ? 'Not ready yet.' : 'Ještě nezraje.', true); return;
        }
        Game.addItem('vinum_praeclarum', barrel.amount);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        const itemName = (typeof iName === 'function') ? iName('vinum_praeclarum') : 'vinum_praeclarum';
        UI.notify('🏺 ' + (lang==='en'?'Collected: ':'Vyzvednuto: ') + itemName + ' ×' + barrel.amount);
        Game.addKronikaEntry('important',
            '🏺 Foudres: vyzdviženo ' + itemName + ' ×' + barrel.amount + '.',
            '🏺 Foudres: collected ' + itemName + ' ×' + barrel.amount + '.',
            '🏺 Foudres: collectum ' + itemName + ' ×' + barrel.amount + '.'
        );
        GameState.foudresBarrel = null;
        Game.save();
        this.renderVinohrad();
    },

    // ── UVARIUM — sušení hroznů (1 běžící dávka, 5 dní) ─────────────────────
    startDrying: function(varietyId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!(GameState.storage && GameState.storage.uvarium && GameState.storage.uvarium.built)) {
            UI.notify(lang==='en' ? 'Build Uvarium first.' : 'Nejprve postav Uvarium.', true); return;
        }
        if (GameState.uvariumDrying) {
            UI.notify(lang==='en' ? 'Grapes are already drying.' : 'Hrozny už schnou.', true); return;
        }
        const variety = this.VINEA_DB[varietyId];
        if (!variety) return;
        const grapesId = 'grapes_' + varietyId;
        const qty = GameState.inventory[grapesId] || 0;
        if (qty <= 0) {
            UI.notify(lang==='en' ? 'No grapes to dry.' : 'Žádné hrozny k sušení.', true); return;
        }
        Game.removeItem(grapesId, qty);
        GameState.uvariumDrying = {
            varietyId: varietyId,
            amount: qty,
            startedAt: Date.now(),
            readyAt: Date.now() + 5 * 86400000,   // 5 herních dní sušení
        };
        UI.notify('☀️ ' + (lang==='en'?'Grapes set to dry.':'Hrozny uloženy k sušení.'));
        Game.addKronikaEntry('important',
            '☀️ Uvarium: uloženo ' + qty + '× hroznů k sušení.',
            '☀️ Uvarium: ' + qty + '× grapes set to dry.',
            '☀️ Uvarium: ' + qty + '× uvae ad siccandum positae.'
        );
        Game.save();
        this.renderVinohrad();
        // susarna-uvarium-bridge (1.9.2026): stejná oprava jako kdysi Foculus→
        // Sušárna (DryingSystem.startDrying) — refresh i druhého tabu, pokud
        // je zrovna viditelný.
        const _susarnaEl = document.getElementById('home-drying-content');
        if (_susarnaEl && _susarnaEl.style.display !== 'none' && typeof DryingSystem !== 'undefined') {
            _susarnaEl.innerHTML = DryingSystem.renderSusarna();
        }
    },

    collectDrying: function() {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const drying = GameState.uvariumDrying;
        if (!drying) return;
        if (Date.now() < drying.readyAt) {
            UI.notify(lang==='en' ? 'Not dry yet.' : 'Ještě neuschly.', true); return;
        }
        Game.addItem('raisins', drying.amount);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        const itemName = (typeof iName === 'function') ? iName('raisins') : 'raisins';
        UI.notify('🍇 ' + (lang==='en'?'Collected: ':'Vyzvednuto: ') + itemName + ' ×' + drying.amount);
        Game.addKronikaEntry('important',
            '🍇 Uvarium: vyzdviženo ' + itemName + ' ×' + drying.amount + '.',
            '🍇 Uvarium: collected ' + itemName + ' ×' + drying.amount + '.',
            '🍇 Uvarium: collectum ' + itemName + ' ×' + drying.amount + '.'
        );
        GameState.uvariumDrying = null;
        Game.save();
        this.renderVinohrad();
        // susarna-uvarium-bridge (1.9.2026): viz komentář ve startDrying výš.
        const _susarnaEl = document.getElementById('home-drying-content');
        if (_susarnaEl && _susarnaEl.style.display !== 'none' && typeof DryingSystem !== 'undefined') {
            _susarnaEl.innerHTML = DryingSystem.renderSusarna();
        }
    },

    checkVineaGrowth: function() {
        if (!GameState.vinea) return;
        const now = Date.now();
        const month = new Date().getMonth() + 1;
        let changed = false;

        GameState.vinea.forEach(slot => {
            if (slot.state === 'empty') return;

            // Dormant → planted: jaro (březen), réva se probouzí
            if (slot.state === 'dormant' && month >= 3 && month <= 4) {
                const variety = slot.variety ? this.VINEA_DB[slot.variety] : null;
                if (variety) {
                    slot.state     = 'planted';
                    slot.plantedAt = now;
                    slot.ripeAt    = now + (variety.ripeDays * 86400000);
                    slot.windowEnd = now + ((variety.ripeDays + variety.windowDays) * 86400000);
                    slot.pruned    = false;
                    changed = true;
                }
                return;
            }

            // Planted → growing (po 7 dnech — viditelný růst)
            if (slot.state === 'planted' && now >= slot.plantedAt + (7 * 86400000)) {
                slot.state = 'growing';
                changed = true;
            }

            // Growing → ripe
            if (slot.state === 'growing' && now >= slot.ripeAt) {
                slot.state = 'ripe';
                changed = true;
            }

            // Ripe → overripe: okno prošlo
            if (slot.state === 'ripe' && now >= slot.windowEnd) {
                slot.state = 'overripe';
                changed = true;
            }

            // Overripe → dormant: zima (listopad–únor; do března se budí jako dormant)
            if (slot.state === 'overripe' && (month >= 11 || month <= 2)) {
                slot.state = 'dormant';
                changed = true;
            }
        });

        if (changed) Game.save();
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // CHMELNICE (Hop Yard) — chmelnice-mrd v0.3; scope approved 6.12.2026 (Bouvard)
    // Vinea state machine mirror, single crop (hops), no varieties, no guild.
    // Three tiers (4 / 10 / 20 plots): tier 1 = tech_humulus + abbotPetition.chmelnice;
    // tier 2 = tech_humulus_maior + parcel chmelnice_ii; tier 3 = tech_humulus_magnus +
    // parcel chmelnice_iii (the book for tier 3 is still pending — added later).
    // Numeric values below are proposals [hypotéza] — one place to tune them.
    // ═══════════════════════════════════════════════════════════════════════════
    CHMELNICE_CFG: {
        tierSlots: [0, 4, 10, 20],
        maxSlots: 20,
        ripeDays: 150,          // planted Mar–Apr -> ripe Aug–Sep
        windowDays: 21,         // harvest window before overripe
        baseYield: 2,           // mirror Vinea
        prunedBonus: 1,         // mirror Vinea
        waterWindowMs: 4 * 86400000,
        output: 'hops',
        rhizome: 'hop_rhizome',
        // hop-rhizome-sourcing-mrd (6.12.2026, Bouvard): rhizome kinds. 'proven' = cut from a bush known to
        // bear cones (abbot, own cut). The others are a gamble: the sex only shows at flowering.
        rhizomeKinds: [
            { id: 'hop_rhizome',        kind: 'proven', maleChance: 0 },
            { id: 'hop_rhizome_market', kind: 'market', maleChance: 0.2 },
            { id: 'hop_rhizome_wild',   kind: 'wild',   maleChance: 0.5 },
        ],
        revealFraction: 1 / 3,  // flowering = a third of ripeDays after planting (~50 days)
        pruneRhizomes: 4,       // rhizomes from one rooted bush at the spring cut
        debtDays: 60,           // abbot's debt: deadline counted from the first harvest
        tierTechs: [null, 'tech_humulus', 'tech_humulus_maior', 'tech_humulus_magnus'],
        tierParcels: [null, null, 'chmelnice_ii', 'chmelnice_iii'],
    },

    _initChmelnice: function() {
        if (!GameState.chmelnice) GameState.chmelnice = [];
        while (GameState.chmelnice.length < this.CHMELNICE_CFG.maxSlots) {
            GameState.chmelnice.push({
                state: 'empty',   // empty | planted | growing | ripe | overripe | dormant
                plantedAt: 0,
                ripeAt: 0,
                windowEnd: 0,
                pruned: false,
                lastWateredAt: 0,
                rooted: false,    // true after the bush's first harvest: only then it can be cut for rhizomes
                unproven: false,  // market/wild rhizome whose sex is not known yet
                male: false,      // pre-rolled at planting; revealed at flowering
                source: null,     // 'market' | 'wild' while unproven
            });
        }
    },

    // 0 = locked; 1..3 = tier reached. Tiers are cumulative.
    _chmelniceTier: function() {
        const cfg = this.CHMELNICE_CFG;
        const techs = GameState.researchedTechs || [];
        const pet = GameState.abbotPetition && GameState.abbotPetition.chmelnice;
        if (!(techs.includes(cfg.tierTechs[1]) && pet && pet.status === 'approved')) return 0;
        const owned = (id) => !!(GameState.landParcels && GameState.landParcels[id] && GameState.landParcels[id].status === 'owned');
        if (!(techs.includes(cfg.tierTechs[2]) && owned(cfg.tierParcels[2]))) return 1;
        if (!(techs.includes(cfg.tierTechs[3]) && owned(cfg.tierParcels[3]))) return 2;
        return 3;
    },

    _hopSlot: function(idx) {
        this._initChmelnice();
        const slots = this.CHMELNICE_CFG.tierSlots[this._chmelniceTier()];
        if (!(idx >= 0 && idx < slots)) return null;
        return GameState.chmelnice[idx];
    },

    _hopResetSlot: function(slot, state) {
        slot.state = state;
        slot.plantedAt = 0;
        slot.ripeAt = 0;
        slot.windowEnd = 0;
        slot.pruned = false;
        slot.lastWateredAt = 0;
        slot.rooted = false;
        slot.unproven = false;
        slot.male = false;
        slot.source = null;
    },

    // Which rhizome kind "Plant" uses: the player's pick if he still has it, else the first kind in stock.
    _hopPlantKind: function() {
        const kinds = this.CHMELNICE_CFG.rhizomeKinds;
        const have = (k) => (GameState.inventory[k.id] || 0) > 0;
        const pick = GameState.ui && GameState.ui.hopPlantKind;
        return kinds.find(k => k.kind === pick && have(k)) || kinds.find(have) || null;
    },

    setHopPlantKind: function(kind) {
        if (!GameState.ui) GameState.ui = {};
        GameState.ui.hopPlantKind = kind;
        this.renderChmelnice();
    },

    // Marks a freshly planted slot. The male roll is stored now, so a reload cannot change it.
    _hopMarkKind: function(slot, kind) {
        slot.unproven = kind.maleChance > 0;
        slot.male = slot.unproven && Math.random() < kind.maleChance;
        slot.source = slot.unproven ? kind.kind : null;
    },

    // Flowering: the bush shows its sex. A male bush bears no cones and its pollen would spoil the crop.
    _hopReveal: function(slot) {
        if (slot.male) {
            this._hopResetSlot(slot, 'empty');
            UI.notifyPanel('⚠️ ' + t('chmelnice.sexMale'), 'warning', true);
            Game.addKronikaEntry('important',
                t('chmelnice.kronikaMale'), t('chmelnice.kronikaMaleEn'), t('chmelnice.kronikaMaleLa'));
        } else {
            slot.unproven = false;
            slot.source = null;
            UI.notifyPanel('✅ ' + t('chmelnice.sexFemale'), 'success');
        }
    },

    // The abbot's rhizomes come with a debt (letter l31). The deadline starts with the first harvest.
    _hopDebtStart: function() {
        const f = GameState.flags;
        if (!f || f.hopSadDebt !== 'promised') return;
        f.hopSadDebt = 'commissioned';
        f.hopSadDebtDeadline = Date.now() + this.CHMELNICE_CFG.debtDays * 86400000;
        UI.notifyPanel('📜 ' + t('chmelnice.debtStarted').replace('{days}', this.CHMELNICE_CFG.debtDays), 'info');
        Game.addKronikaEntry('important',
            t('chmelnice.kronikaDebt'), t('chmelnice.kronikaDebtEn'), t('chmelnice.kronikaDebtLa'));
    },

    plantHop: function(idx) {
        const slot = this._hopSlot(idx);
        const cfg = this.CHMELNICE_CFG;
        if (!slot) return;
        if (slot.state !== 'empty') { UI.notify(t('chmelnice.occupied'), true); return; }
        const kind = this._hopPlantKind();
        if (!kind) { UI.notify(t('chmelnice.noRhizome'), true); return; }
        Game.removeItem(kind.id, 1);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        const now = Date.now();
        // Outside the planting window (Mar–Apr) the rhizome is set dormant and wakes in spring
        const month = new Date().getMonth() + 1;
        if (month < 3 || month > 4) {
            this._hopResetSlot(slot, 'dormant');
            this._hopMarkKind(slot, kind);
            Game.save();
            this.renderChmelnice();
            UI.notify(slot.unproven ? t('chmelnice.dormantSetUnsexed') : t('chmelnice.dormantSet'));
            return;
        }
        this._hopResetSlot(slot, 'planted');
        this._hopMarkKind(slot, kind);
        slot.plantedAt = now;
        slot.ripeAt = now + cfg.ripeDays * 86400000;
        slot.windowEnd = now + (cfg.ripeDays + cfg.windowDays) * 86400000;
        Game.save();
        this.renderChmelnice();
        UI.notify(slot.unproven
            ? t('chmelnice.plantedUnsexed').replace('{n}', Math.round(cfg.ripeDays * cfg.revealFraction))
            : t('chmelnice.planted'));
    },

    pruneHop: function(idx) {
        const slot = this._hopSlot(idx);
        if (!slot || slot.state === 'empty') return;
        if (slot.pruned) { UI.notify(t('chmelnice.alreadyPruned'), true); return; }
        const month = new Date().getMonth() + 1;
        if (month < 3 || month > 4) { UI.notify(t('chmelnice.pruneSpring'), true); return; }
        // Only a rooted bush (one that has been harvested once) gives cuttings
        if (!slot.rooted) { UI.notify(t('chmelnice.pruneNotRooted'), true); return; }
        slot.pruned = true;
        const n = this.CHMELNICE_CFG.pruneRhizomes;
        Game.addItem(this.CHMELNICE_CFG.rhizome, n);
        UI.notify(t('chmelnice.prunedNotify').replace('{n}', n));
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        Game.save();
        this.renderChmelnice();
    },

    waterHop: function(idx) {
        const slot = this._hopSlot(idx);
        if (!slot || (slot.state !== 'planted' && slot.state !== 'growing' && slot.state !== 'ripe')) return;
        if ((Date.now() - (slot.lastWateredAt || 0)) <= this.CHMELNICE_CFG.waterWindowMs) {
            UI.notify(t('chmelnice.alreadyWatered'), true); return;
        }
        const techs = GameState.researchedTechs || [];
        const waterCost = techs.includes('tech_field_irrigation') ? 1 : 2;
        if ((GameState.inventory['water'] || 0) < waterCost) { UI.notify(t('chmelnice.noWater'), true); return; }
        Game.removeItem('water', waterCost);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        slot.lastWateredAt = Date.now();
        Game.save();
        this.renderChmelnice();
        UI.notify(t('chmelnice.watered'));
    },

    uprootHop: function(idx) {
        const slot = this._hopSlot(idx);
        if (!slot || slot.state === 'empty') return;
        if (!confirm(t('chmelnice.uprootConfirm'))) return;
        this._hopResetSlot(slot, 'empty');
        Game.save();
        this.renderChmelnice();
        UI.notify(t('chmelnice.uprooted'));
    },

    harvestHop: function(idx) {
        const slot = this._hopSlot(idx);
        const cfg = this.CHMELNICE_CFG;
        if (!slot || slot.state !== 'ripe') { UI.notify(t('chmelnice.notReady'), true); return; }

        let qty = cfg.baseYield + (slot.pruned ? cfg.prunedBonus : 0);

        // Drought / watering — same 4-day window and multipliers as Vinea
        let isDry = false;
        try {
            if (typeof WeatherSystem !== 'undefined' && WeatherSystem.countDryDays) {
                isDry = WeatherSystem.countDryDays(3).dry >= 3;
            }
        } catch (e) {}
        const wasWatered = (Date.now() - (slot.lastWateredAt || 0)) <= cfg.waterWindowMs;
        let mult = 1.0;
        if (isDry && !wasWatered) mult = 0.5;
        else if (!isDry && wasWatered) mult = 2.0;
        qty = Math.max(1, Math.round(qty * mult));

        Game.addItem(cfg.output, qty);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        const itemName = (typeof iName === 'function') ? iName(cfg.output) : cfg.output;
        UI.notify(t('chmelnice.harvested').replace('{name}', itemName).replace('{n}', qty));
        Game.addKronikaEntry('important',
            t('chmelnice.kronikaHarvest').replace('{name}', itemName).replace('{n}', qty),
            t('chmelnice.kronikaHarvestEn').replace('{name}', itemName).replace('{n}', qty),
            t('chmelnice.kronikaHarvestLa').replace('{name}', itemName).replace('{n}', qty)
        );

        // The bush has proved itself: it is female and rooted (cuttings from now on), and the abbot's debt clock starts
        slot.rooted = true;
        slot.unproven = false;
        slot.male = false;
        slot.source = null;
        this._hopDebtStart();

        // Perennial: the root overwinters (mirror harvestVine)
        slot.state = 'dormant';
        Game.save();
        this.renderChmelnice();
    },

    checkChmelniceGrowth: function() {
        if (!GameState.chmelnice) return;
        const cfg = this.CHMELNICE_CFG;
        const now = Date.now();
        const month = new Date().getMonth() + 1;
        let changed = false;

        GameState.chmelnice.forEach(slot => {
            if (slot.state === 'empty') return;

            // Flowering of an unproven bush: its sex shows (about a third of ripeDays after planting)
            if (slot.unproven && (slot.state === 'planted' || slot.state === 'growing')
                && now >= slot.plantedAt + cfg.ripeDays * cfg.revealFraction * 86400000) {
                this._hopReveal(slot);
                changed = true;
                if (slot.state === 'empty') return;
            }

            // Dormant -> planted: spring (March–April)
            if (slot.state === 'dormant' && month >= 3 && month <= 4) {
                slot.state = 'planted';
                slot.plantedAt = now;
                slot.ripeAt = now + cfg.ripeDays * 86400000;
                slot.windowEnd = now + (cfg.ripeDays + cfg.windowDays) * 86400000;
                slot.pruned = false;
                changed = true;
                return;
            }
            // Planted -> growing after 7 days
            if (slot.state === 'planted' && now >= slot.plantedAt + 7 * 86400000) {
                slot.state = 'growing';
                changed = true;
            }
            // Growing -> ripe
            if (slot.state === 'growing' && now >= slot.ripeAt) {
                slot.state = 'ripe';
                changed = true;
            }
            // Ripe -> overripe when the window has passed
            if (slot.state === 'ripe' && now >= slot.windowEnd) {
                slot.state = 'overripe';
                changed = true;
            }
            // Overripe -> dormant in winter (November–February)
            if (slot.state === 'overripe' && (month >= 11 || month <= 2)) {
                slot.state = 'dormant';
                changed = true;
            }
        });

        if (changed) Game.save();
    },

    // "Where to get rhizomes": every source, the sex rule, and the state of the abbot's debt.
    _renderHopSources: function() {
        const f = GameState.flags || {};
        const st = f.hopSadDebt;
        let abbot;
        if (st === 'promised') abbot = t('chmelnice.srcAbbotPromised');
        else if (st === 'commissioned') {
            const left = Math.max(0, Math.ceil(((f.hopSadDebtDeadline || 0) - Date.now()) / 86400000));
            abbot = t('chmelnice.srcAbbotCommissioned').replace('{n}', left);
        }
        else if (st === 'delivered') abbot = t('chmelnice.srcAbbotDelivered');
        else if (st === 'failed') abbot = t('chmelnice.srcAbbotFailed');
        else if (st === 'declined') abbot = t('chmelnice.srcAbbotDeclined');
        else abbot = f.porta_active ? t('chmelnice.srcAbbotWaiting') : t('chmelnice.srcAbbotNoPorta');
        const rows = [abbot, t('chmelnice.srcMarket'), t('chmelnice.srcCut'), t('chmelnice.srcWild')];
        return `<div style="margin-bottom:16px; padding:12px 14px; background:rgba(197,160,89,0.06); border-radius:6px;">
            <div style="font-weight:bold; font-size:0.85rem; margin-bottom:6px;">${t('chmelnice.helpTitle')}</div>
            <div style="font-size:0.74rem; opacity:0.8; margin-bottom:8px;">${t('chmelnice.helpSex')}</div>
            ${rows.map(r => `<div style="font-size:0.74rem; margin-top:4px;">${r}</div>`).join('')}
        </div>`;
    },

    renderChmelnice: function() {
        const el = document.getElementById('chmelnice-container');
        if (!el) return;
        this._initChmelnice();
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const cfg = this.CHMELNICE_CFG;
        const techs = GameState.researchedTechs || [];
        const card = (inner) => `
            <div style="padding:20px 16px;">
                <div style="background:rgba(197,160,89,0.08); border:1px solid rgba(197,160,89,0.3); border-radius:10px; padding:20px; margin-bottom:16px;">
                    <div style="font-size:2rem; margin-bottom:10px;">🌿</div>
                    <h3 style="margin:0 0 8px 0; font-size:1rem;">${t('chmelnice.title')}</h3>
                    ${inner}
                </div>
            </div>`;
        const note = (txt) => `<div style="font-size:0.8rem; padding:8px 12px; background:rgba(197,160,89,0.1); border-radius:6px; border-left:3px solid var(--accent-gold);">${txt}</div>`;

        // 1) Tech not known
        if (!techs.includes(cfg.tierTechs[1])) {
            el.innerHTML = card(`
                <p style="font-size:0.85rem; opacity:0.75; margin:0 0 12px 0; font-style:italic;">${t('chmelnice.lockedDesc')}</p>
                ${note('🔒 ' + t('chmelnice.lockedNeedTech'))}`);
            return;
        }

        // 2) Tech known, Abbot has not allowed the yard yet
        const tier = this._chmelniceTier();
        if (tier === 0) {
            const pet = GameState.abbotPetition && GameState.abbotPetition.chmelnice;
            const st = pet ? pet.status : 'none';
            const action = (st === 'pending')
                ? `<span style="font-size:0.85rem; opacity:0.7;">${t('chmelnice.petitionPending')} (${PetitionManager.replyHoursLeft(pet)} h)</span>`
                : `<button class="craft-btn" onclick="Game.submitAbbotPetition('chmelnice'); GardenSystem.renderChmelnice();">${t('chmelnice.petitionBtn')}</button>`;
            el.innerHTML = card(`
                <p style="font-size:0.85rem; opacity:0.75; margin:0 0 12px 0; font-style:italic;">${t('chmelnice.needPetition')}</p>
                ${action}`);
            return;
        }

        // 3) Yard open
        const slots = cfg.tierSlots[tier];
        const tierName = t('chmelnice.tier' + tier);
        const kindCount = (kd) => GameState.inventory[kd.id] || 0;
        const plantKind = this._hopPlantKind();
        const canPlant = !!plantKind;
        const wClass = 'craft-btn';
        let html = `<div style="margin-bottom:12px; font-size:0.85rem; opacity:0.75; font-style:italic;">
            ${t('chmelnice.desc').replace('{tier}', tier).replace('{name}', tierName).replace('{slots}', slots)}
        </div>`;
        html += this._zahradaStatsBar(lang, [`🌱 ${t('chmelnice.rhizomesKinds')
            .replace('{proven}', kindCount(cfg.rhizomeKinds[0]))
            .replace('{market}', kindCount(cfg.rhizomeKinds[1]))
            .replace('{wild}', kindCount(cfg.rhizomeKinds[2]))}`]);

        // Which rhizome kind the "Plant" button uses (shown only when more than one kind is in stock)
        const stocked = cfg.rhizomeKinds.filter(kd => kindCount(kd) > 0);
        if (stocked.length > 1) {
            html += `<div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:10px; font-size:0.78rem;">
                <span style="opacity:0.7;">${t('chmelnice.plantKindLabel')}</span>
                ${stocked.map(kd => `<button class="craft-btn" onclick="GardenSystem.setHopPlantKind('${kd.kind}')" style="font-size:0.72rem; ${plantKind && plantKind.kind === kd.kind ? 'outline:2px solid var(--accent-gold);' : 'opacity:0.7;'}">${t('chmelnice.kind_' + kd.kind)} (${kindCount(kd)}) — ${t('chmelnice.risk_' + kd.kind)}</button>`).join('')}
            </div>`;
        }

        const now = Date.now();
        html += '<div class="garden-grid" style="margin-bottom:16px;">';
        for (let idx = 0; idx < slots; idx++) {
            const slot = GameState.chmelnice[idx];
            let content = '';
            let btn = '';
            const uproot = (extra) => `<button class="craft-btn" onclick="GardenSystem.uprootHop(${idx})" style="background:#8b4a3a; font-size:0.72rem; ${extra || ''}">🪴 ${t('chmelnice.uproot')}</button>`;

            if (slot.state === 'empty') {
                content = `<div class="plot-soil" style="opacity:0.3">🪴</div>
                           <div class="text-sm">${t('chmelnice.empty')}</div>`;
                btn = `<button class="${wClass}" onclick="GardenSystem.plantHop(${idx})" ${canPlant ? '' : 'disabled'}>🌿 ${t('chmelnice.plant')}</button>`;
            } else if (slot.state === 'planted' || slot.state === 'growing') {
                const elapsed = (now - slot.plantedAt) / 86400000;
                const pct = Math.min(100, Math.round(elapsed / cfg.ripeDays * 100));
                const daysLeft = Math.max(0, Math.ceil(cfg.ripeDays - elapsed));
                const recentlyWatered = (now - (slot.lastWateredAt || 0)) <= cfg.waterWindowMs;
                const revealDays = Math.max(0, Math.ceil(cfg.ripeDays * cfg.revealFraction - elapsed));
                const sexLine = slot.unproven
                    ? `<div style="font-size:0.66rem; color:#b9770e;">🔍 ${t('chmelnice.sexUnknown').replace('{n}', revealDays)}</div>` : '';
                const lockLine = (!slot.rooted && !slot.pruned)
                    ? `<div style="font-size:0.64rem; opacity:0.55;">✂️ ${t('chmelnice.pruneLocked')}</div>` : '';
                content = `<div style="font-size:1.2rem;">🌿</div>
                           <div style="height:3px;background:rgba(0,0,0,0.1);border-radius:2px;margin:3px 0;">
                             <div style="height:100%;width:${pct}%;background:var(--accent-gold);border-radius:2px;"></div>
                           </div>
                           <div style="font-size:0.68rem;opacity:0.6;">${daysLeft}d ${recentlyWatered ? '💧' : ''}</div>${sexLine}${lockLine}`;
                btn = `<button class="${wClass}" onclick="GardenSystem.pruneHop(${idx})" ${(slot.pruned || !slot.rooted) ? 'disabled' : ''}>✂️ ${t('chmelnice.prune')}${slot.pruned ? ' ✓' : ''}</button>
                       <button class="${wClass}" onclick="GardenSystem.waterHop(${idx})" ${recentlyWatered ? 'disabled' : ''} style="font-size:0.72rem; margin-top:3px;">💧 ${t('chmelnice.water')}${recentlyWatered ? ' ✓' : ''}</button>
                       ${uproot('margin-top:3px;')}`;
            } else if (slot.state === 'ripe') {
                content = `<div style="font-size:1.4rem;">🌿</div>
                           <div class="text-sm" style="color:#5a9a5a;font-weight:600;">${t('chmelnice.ready')}</div>`;
                btn = `<button class="${wClass}" onclick="GardenSystem.harvestHop(${idx})" style="background:#4a7c59;">🌿 ${t('chmelnice.harvest')}</button>
                       ${uproot('margin-top:3px;')}`;
            } else if (slot.state === 'overripe') {
                content = `<div style="font-size:1.4rem;">🍂</div>
                           <div class="text-sm" style="color:#c0392b;">${t('chmelnice.overripe')}</div>`;
                btn = uproot();
            } else if (slot.state === 'dormant') {
                content = `<div style="font-size:1.2rem;">❄️</div>
                           <div class="text-sm">${t('chmelnice.dormant')}</div>
                           ${slot.unproven ? `<div style="font-size:0.66rem; color:#b9770e;">🔍 ${t('chmelnice.sexUnknownDormant')}</div>` : ''}`;
                btn = uproot();
            }
            html += `<div class="garden-plot">${content}<div style="margin-top:auto">${btn}</div></div>`;
        }
        html += '</div>';

        html += this._renderHopSources();

        // Next-tier requirements (read-only checklist; parcels are bought in Cellarium — Land)
        if (tier < 3) {
            const next = tier + 1;
            const rows = [];
            const techId = cfg.tierTechs[next];
            const hasTech = techs.includes(techId);
            rows.push([hasTech, t('chmelnice.reqTech').replace('{name}', (typeof tName === 'function') ? tName(techId) : techId)]);
            const parcelId = cfg.tierParcels[next];
            const owned = !!(GameState.landParcels && GameState.landParcels[parcelId] && GameState.landParcels[parcelId].status === 'owned');
            const parcel = (typeof LandParcelsDB !== 'undefined') ? LandParcelsDB[parcelId] : null;
            const parcelName = parcel ? (lang === 'en' ? (parcel.name_en || parcel.name) : parcel.name) : parcelId;
            rows.push([owned, t('chmelnice.reqLand').replace('{name}', parcelName)]);
            html += `<div style="padding:12px 14px; background:rgba(197,160,89,0.06); border-radius:6px;">
                <div style="font-weight:bold; font-size:0.85rem; margin-bottom:6px;">${t('chmelnice.nextTier').replace('{name}', t('chmelnice.tier' + next)).replace('{slots}', cfg.tierSlots[next])}</div>
                ${rows.map(r => `<div style="font-size:0.72rem; ${r[0] ? 'opacity:0.7;' : 'color:#c0392b;'}">${r[0] ? '✓' : '✗'} ${r[1]}</div>`).join('')}
            </div>`;
        } else {
            html += `<div style="font-size:0.75rem; opacity:0.6; font-style:italic;">${t('chmelnice.maxTier')}</div>`;
        }

        el.innerHTML = html;
    },

    renderFieldTab: function() {
        const el = document.getElementById('field-container');
        if (!el) return;
        this._initFields();

        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const techs = GameState.researchedTechs || [];
        const hasField = techs.includes('tech_de_re_rustica');

        if (!hasField) {
            el.innerHTML = `
            <div style="padding:20px 16px;">
                <div style="background:rgba(197,160,89,0.08); border:1px solid rgba(197,160,89,0.3); border-radius:10px; padding:20px; margin-bottom:16px;">
                    <div style="font-size:2rem; margin-bottom:10px;">🌾</div>
                    <h3 style="margin:0 0 8px 0; font-size:1rem;">${lang==='en'?'Fields (Ager)':'Pole (Ager)'}</h3>
                    <p style="font-size:0.85rem; opacity:0.75; margin:0 0 12px 0; font-style:italic;">
                        ${lang==='en'
                            ? 'Monastic fields — plough, sow, water and harvest. Winter rye, spring wheat, barley for the brewery, oats for the horses.'
                            : 'Klášterní pole — orat, osít, zalít a sklidit. Ozimé žito, jarní pšenice, ječmen pro pivovar, oves pro koně.'}
                    </p>
                    <div style="font-size:0.8rem; padding:8px 12px; background:rgba(197,160,89,0.1); border-radius:6px; border-left:3px solid var(--accent-gold);">
                        🔒 ${lang==='en'
                            ? '<strong>Requires:</strong> Research <em>De Re Rustica</em> (Scriptorium → Tech), then build <em>Sulci</em> (Cellarium → Workshops)'
                            : '<strong>Nutné:</strong> Prostuduj <em>De Re Rustica</em> (Scriptorium → Výzkum), pak postav <em>Brázdy (Sulci)</em> (Cellarium → Dílny)'}
                    </div>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:0.82rem;">
                    <div style="padding:12px; background:rgba(0,0,0,0.03); border-radius:8px; border-left:3px solid rgba(197,160,89,0.4);">
                        <div style="font-size:1.2rem; margin-bottom:4px;">🌾</div>
                        <strong>${lang==='en'?'7 crops':'7 plodin'}</strong>
                        <div style="opacity:0.7; margin-top:3px;">${lang==='en'?'Rye, wheat, barley, oats, millet, peas, vetch, flax':'Žito, pšenice, ječmen, oves, proso, hrách, vikev, len'}</div>
                    </div>
                    <div style="padding:12px; background:rgba(0,0,0,0.03); border-radius:8px; border-left:3px solid rgba(197,160,89,0.4);">
                        <div style="font-size:1.2rem; margin-bottom:4px;">🍺</div>
                        <strong>${lang==='en'?'Brewery link':'Link na Pivovar'}</strong>
                        <div style="opacity:0.7; margin-top:3px;">${lang==='en'?'Barley+hops → ale':'Ječmen+chmel → pivo'}</div>
                    </div>
                    <div style="padding:12px; background:rgba(0,0,0,0.03); border-radius:8px; border-left:3px solid rgba(197,160,89,0.4);">
                        <div style="font-size:1.2rem; margin-bottom:4px;">🐎</div>
                        <strong>${lang==='en'?'Feed animals':'Krmivo'}</strong>
                        <div style="opacity:0.7; margin-top:3px;">${lang==='en'?'Oats for horses, grain for poultry':'Oves pro koně, zrní pro drůbež'}</div>
                    </div>
                    <div style="padding:12px; background:rgba(0,0,0,0.03); border-radius:8px; border-left:3px solid rgba(197,160,89,0.4);">
                        <div style="font-size:1.2rem; margin-bottom:4px;">🌿</div>
                        <strong>${lang==='en'?'Three-field system':'Trojpolní'}</strong>
                        <div style="opacity:0.7; margin-top:3px;">${lang==='en'?'Tech: +25% yield':'Tech: +25% výnos'}</div>
                    </div>
                </div>
            </div>`;
            return;
        }

        const hasSulci  = GameState.storage && GameState.storage.sulci  && GameState.storage.sulci.built;
        const hasHumno  = GameState.storage && GameState.storage.humno   && GameState.storage.humno.built;
        const hasRotation = techs.includes('tech_crop_rotation');
        const hasIrrigation = techs.includes('tech_field_irrigation');

        // Sucho check
        let droughtPenalty = false;
        let droughtDays = 0;
        try {
            if (typeof WeatherSystem !== 'undefined' && WeatherSystem.countDryDays) {
                droughtDays = WeatherSystem.countDryDays(3).dry;  // okno: dnes + 3 dny zpět = 4 dny
                droughtPenalty = droughtDays >= 3;                // citlivější: >=3 ze 4 suché
            }
        } catch(e) {}

        // Kapacita vody
        const water = GameState.inventory['water'] || 0;
        const waterCost = hasIrrigation ? 1 : 2;

        const now = Date.now();
        const phaseMs = this.FIELD_PHASE_MS;
        const phaseNames = lang === 'en'
            ? ['Ploughed','Sown','Growing','Ready']
            : ['Zorána','Oseta','Roste','Zralá'];
        const phaseIcons = ['🟫','🌱','🌿','🌾'];

        let html = '';

        // Sucho indikátor — jako override generického textu počasí (detailnější, s dopadem na výnos)
        const droughtMsg = droughtDays > 0
            ? (droughtPenalty
                ? (lang==='en' ? `⚠️ Drought! ${droughtDays} dry days — yield -20%` : `⚠️ Sucho! ${droughtDays} suchých dní — výnos -20%`)
                : (lang==='en' ? `☀️ ${droughtDays} dry days` : `☀️ ${droughtDays} suchých dní`))
            : null;
        // Trojpolní info — jako extra položka ve stejném baru
        const trojpolniMsg = hasRotation
            ? (lang==='en' ? '✅ Three-field system: +25% yield' : '✅ Trojpolní systém: +25% výnos')
            : null;
        html += this._zahradaStatsBar(lang, [trojpolniMsg, this._poleWorkersBadge(lang), this._brotherBadge('pole', lang), this._poleBrotherMultBadge(lang), this._poleCapacityBadge(lang)], droughtMsg);

        html += this._sheavesHtml(hasHumno);

        // Sloty
        html += '<div class="garden-grid" style="margin-bottom:16px;">';
        GameState.fields.forEach((field, idx) => {
            if (field.locked) {
                html += `<div class="garden-plot"><div class="plot-soil" style="opacity:0.2">🔒</div><div class="text-sm">${lang==='en'?'Locked':'Zamčeno'}</div></div>`;
                return;
            }

            // Úhorný slot — přijímá jen úhorné plodiny (dnes: vikev)
            const isFallow = field.type === 'fallow';
            const fallowBadge = isFallow ? `<div style="font-size:0.65rem;opacity:0.6;letter-spacing:0.05em;text-transform:uppercase;">🌱 ${lang==='en'?'Fallow slot':'Úhorný slot'}</div>` : '';

            let content = '';
            let btn = '';

            if (field.state === 'empty') {
                content = `<div class="plot-soil" style="opacity:0.3">🟫</div><div class="text-sm">${lang==='en'?'Empty':'Prázdné'}</div>`;
                const canPlough = hasSulci;
                btn = `<button class="craft-btn" onclick="GardenSystem.ploughField(${idx})" ${canPlough?'':'disabled'}>🪠 ${lang==='en'?'Plough':'Orat'}</button>`;
                if (!hasSulci) btn += `<div style="font-size:0.7rem;opacity:0.5;margin-top:3px;">${lang==='en'?'Needs: Sulci':'Nutné: Brázdy'}</div>`;
            }
            else if (field.state === 'ploughed') {
                content = `<div class="plot-soil">🟫</div><div class="text-sm">${lang==='en'?'Ploughed':'Zorána'}</div>`;
                // Výběr plodiny — úhorný slot nabízí jen úhorné plodiny
                const cropOpts = Object.entries(this.CROPS_DB)
                    .filter(([key, c]) => field.type !== 'fallow' || c.fallow)
                    .map(([key, c]) => {
                        const seedQty = GameState.inventory[c.seeds] || 0;
                        // sowing-info (31.10.2026): slots with a fixed cost show stock/cost;
                        // slots where the player picks the amount keep the plain stock
                        // (the cost follows the amount input, see updateFieldSowInfo).
                        const costLabel = this._fieldSeedRange(idx, field) ? `${seedQty}` : `${seedQty}/${this.FIELD_SEED_COST}`;
                        return `<option value="${key}">${lang==='en'?c.name_en:c.name} (${costLabel})</option>`;
                    }).join('');
                // pole-mala-policka-mrd (7.8.2026): sloty 0-1 mají navíc
                // volbu množství semen (2-10), zbytek Pole seje pevně 30 (beze změny).
                // polnosti-iii-vozovy-park-mrd (18.9.2026): zobecněno na
                // field.type==='flexible' pro druhý, dražší pružný tier (5-20).
                const isFlexible = idx < 2 || field.type === 'flexible';
                const flexRange = field.type === 'flexible' ? this.FIELD_FLEXIBLE_SEED_RANGE : { min: 2, max: 10 };
                const amtSelector = isFlexible
                    ? `<input type="number" id="field-seed-amt-${idx}" min="${flexRange.min}" max="${flexRange.max}" value="${flexRange.min}" oninput="GardenSystem.updateFieldSowInfo(${idx})" style="font-size:0.72rem;padding:2px;width:100%;margin-bottom:4px;" title="${lang==='en'?`Seeds to sow (${flexRange.min}-${flexRange.max})`:`Kolik semen zasít (${flexRange.min}-${flexRange.max})`}"/>`
                    : '';
                const sowCall = isFlexible
                    ? `GardenSystem.sowField(${idx}, document.getElementById('field-crop-sel-${idx}').value, parseInt(document.getElementById('field-seed-amt-${idx}').value))`
                    : `GardenSystem.sowField(${idx}, document.getElementById('field-crop-sel-${idx}').value)`;
                btn = `<select id="field-crop-sel-${idx}" onchange="GardenSystem.updateFieldSowInfo(${idx})" style="font-size:0.75rem;padding:2px;width:100%;margin-bottom:4px;">${cropOpts}</select>
                       ${amtSelector}
                       <div id="field-sow-info-${idx}" style="font-size:0.66rem;line-height:1.35;opacity:0.85;margin-bottom:4px;text-align:left;"></div>
                       <button class="craft-btn" id="field-sow-btn-${idx}" onclick="${sowCall}">🌱 ${lang==='en'?'Sow':'Osít'}</button>`;
                const manureCost = this._manureCost(idx, field);
                const manureHave = GameState.inventory['manure'] || 0;
                const shovel = this._shovel();
                if (field.manured) content += `<div class="text-sm">♻️ ${this._fmt(t('garden.manured'), { p: Math.round(this.MANURE_BONUS * 100) })}</div>`;
                else if (shovel || manureHave > 0) btn += `<div style="margin-top:4px;"><button class="craft-btn" onclick="GardenSystem.manureField(${idx})" ${shovel && manureHave >= manureCost ? '' : 'disabled'}>♻️ ${t('garden.manure')}</button></div>
                       <div style="font-size:0.66rem;opacity:0.85;">${shovel ? this._fmt(t('garden.manureStock'), { have: manureHave, need: manureCost }) : t('garden.manureNoShovel')}</div>`;
            }
            else if (field.state === 'growing') {
                const crop = this.CROPS_DB[field.crop];
                const cropIcon = crop ? crop.icon : '🌱';
                const phaseIdx = Math.min(field.phase, 3);
                // fields-winter-mrd (29.8.2026): field.phaseMs je per-plodina/
                // sezóna, zamčené při zasetí (sowField). Fallback pro starý sav.
                const fieldPhaseMs = field.phaseMs || phaseMs;
                const phaseEnd = field.phaseStart + fieldPhaseMs;
                const remaining = Math.max(0, phaseEnd - now);
                const hoursLeft = Math.ceil(remaining / (1000*60*60));
                const progressPct = Math.min(100, Math.round((1 - remaining/fieldPhaseMs)*100));
                const overallPct = Math.min(1, (phaseIdx + progressPct / 100) / 4);
                const iconSize = (1.0 + overallPct * 1.0).toFixed(2);

                content = `<div class="plot-soil" style="color:${phaseIdx>=2?'#4caf50':'#888'}; font-size:${iconSize}rem;">${cropIcon}</div>
                           <div class="text-sm" style="font-weight:bold;">${crop ? (lang==='en'?crop.name_en:crop.name) : '?'}</div>
                           <div class="text-sm" style="opacity:0.7;">${phaseNames[phaseIdx]}</div>
                           <div style="height:3px;background:rgba(0,0,0,0.1);border-radius:2px;margin:3px 0;">
                             <div style="height:100%;width:${progressPct}%;background:var(--accent-gold);border-radius:2px;"></div>
                           </div>
                           <div style="font-size:0.68rem;opacity:0.6;">${hoursLeft}h</div>`;

                if (!field.watered && phaseIdx < 3) {
                    btn = `<button class="craft-btn" onclick="GardenSystem.waterField(${idx})" ${water>=waterCost?'':'disabled'}>💧 ${lang==='en'?'Water':'Zalít'} (${waterCost}💧)</button>`;
                } else if (phaseIdx >= 3) {
                    btn = `<button class="craft-btn" onclick="GardenSystem.harvestField(${idx})">🌾 ${lang==='en'?'Harvest':'Sklidit'}</button>`;
                } else {
                    btn = `<button class="craft-btn" disabled>⏳ ${lang==='en'?'Growing':'Roste'}</button>`;
                }
            }

            html += `<div class="garden-plot">${fallowBadge}${content}<div style="margin-top:auto">${btn}</div></div>`;
        });
        html += '</div>';

        // Info panel
        // fields-winter-mrd (29.8.2026): "Délka fáze: 3 dny" bylo zavádějící
        // (teď se liší per plodina/sezóna) — nahrazeno sezónním tempem růstu.
        const seasonNow = (typeof Game !== 'undefined' && Game._getApiarySeason) ? Game._getApiarySeason() : 'summer';
        const seasonNames = { spring: lang==='en'?'Spring':'Jaro', summer: lang==='en'?'Summer':'Léto', autumn: lang==='en'?'Autumn':'Podzim', winter: lang==='en'?'Winter':'Zima' };
        const growthMultNow = this.FIELD_SEASON_GROWTH_MULT[seasonNow] || 1.0;
        // sowing-info (31.10.2026): the growth multiplier is a DURATION factor
        // (1.3× = slower), the old "Growth pace" label read as a speed-up. The
        // yield factor (applied at harvest, by the season of the harvest) is shown too.
        const yieldMultNow = this.FIELD_SEASON_YIELD_MULT[seasonNow] || 1.0;
        const fmtMult = m => String(m).replace('.', lang==='en' ? '.' : ',');
        html += `<div style="font-size:0.78rem; opacity:0.65; padding:8px 12px; background:rgba(0,0,0,0.04); border-radius:6px; border-left:3px solid rgba(197,160,89,0.3);">
            💧 ${lang==='en'?'Water per irrigation':'Voda na závlahu'}: ${waterCost} | 
            🌾 ${t('garden.fieldGrowthTime')}: ${seasonNames[seasonNow]} ×${fmtMult(growthMultNow)}${growthMultNow > 1 ? ' (' + t('garden.fieldSlower') + ')' : ''} | 
            📉 ${t('garden.fieldYieldAtHarvest')}: ×${fmtMult(yieldMultNow)} | 
            ${hasHumno ? '✅ ' + t('garden.humnoOn') : '🏗️ ' + t('garden.humnoOff')}
        </div>`;
        html += this._harvestToolsHtml();

        el.innerHTML = html;
        // sowing-info: the cost / season / frost lines depend on the selected crop
        GameState.fields.forEach((f, i) => {
            if (!f.locked && f.state === 'ploughed') this.updateFieldSowInfo(i);
        });
    },

    ploughField: function(idx) {
        this._initFields();
        const field = GameState.fields[idx];
        if (!field || field.locked) return;
        field.state = 'ploughed';
        // vigor-audit-mrd (7.8.2026): chybelo, mirror waterField/sowField
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        Game.save();
        this.renderFieldTab();
    },

    // Počet semen potřebných k osetí celého pole (na rozdíl od záhonu, kde stačí 1)
    FIELD_SEED_COST: 30,

    // ── Farm tools (farm-tools-report-and-mrd-2026-12-24) ────────────────────────────────
    // A tool is never required for the harvest, it only adds. All numbers are [hypothesis].
    // History: monastery inventories record dunging from the early 14th c. (Charvátová 1990); reaping with
    // the sickle and threshing with a wooden flail are shown in medieval calendars. The scythe for oats and
    // vetch around 1465, and the stone tools, are game fiction.
    MANURE_BONUS: 0.20,
    HARVEST_TOOLS: {
        sickle: { crops: ['rye', 'wheat', 'barley', 'millet', 'pohanka'], tools: [{ item: 'iron_sickle', bonus: 0.10 }, { item: 'stone_sickle', bonus: 0.05 }] },
        scythe: { crops: ['oats', 'vetch'], tools: [{ item: 'scythe', bonus: 0.15 }, { item: 'iron_scythe', bonus: 0.10 }, { item: 'stone_scythe', bonus: 0.05 }] },
    },
    // Threshing floor (Humno): every grain harvest also leaves sheaves; the flail gets this share of the
    // harvest out of them, at any time of the year.
    SHEAF_CROPS: ['rye', 'wheat', 'barley', 'oats', 'millet', 'pohanka'],
    SHEAF_SHARE: 0.15,
    THRESH_BATCH: 30,          // grain threshed by one click (one use of the flail)
    THRESH_GRAIN_PER_STRAW: 5,

    // Whole pieces of a small share: the fraction is decided by chance, so small plots do not lose it.
    _wholeShare: function(x) { return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); },

    _ownedTool: function(list) { return list.find(x => (GameState.inventory[x.item] || 0) > 0) || null; },

    _harvestTool: function(cropKey) {
        const kind = Object.values(this.HARVEST_TOOLS).find(k => k.crops.includes(cropKey));
        return kind ? this._ownedTool(kind.tools) : null;
    },

    // Manure for one plot follows its largest seed amount: 4 (small), 7 (flexible), 10 (full field).
    _manureCost: function(idx, field) {
        const range = this._fieldSeedRange(idx, field);
        return Math.ceil((range ? range.max : this.FIELD_SEED_COST) / 3);
    },

    _shovel: function() { return this._ownedTool([{ item: 'iron_shovel' }, { item: 'stone_shovel' }]); },

    manureField: function(idx) {
        this._initFields();
        const field = GameState.fields[idx];
        if (!field || field.locked || field.state !== 'ploughed' || field.manured) return;
        const cost = this._manureCost(idx, field);
        const shovel = this._shovel();
        if (!shovel || (GameState.inventory['manure'] || 0) < cost) return;
        Game.removeItem('manure', cost);
        Game.useToolCharge(shovel.item);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        field.manured = true;
        Game.save();
        this.renderFieldTab();
    },

    _flail: function() { return this._ownedTool([{ item: 'wooden_flail' }, { item: 'stone_flail' }]); },

    _sheafTotal: function() { return Object.values(GameState.sheaves || {}).reduce((s, n) => s + n, 0); },

    threshSheaves: function() {
        const flail = this._flail();
        const humno = GameState.storage && GameState.storage.humno && GameState.storage.humno.built;
        if (!humno || !flail || this._sheafTotal() <= 0) return;
        let left = this.THRESH_BATCH, total = 0;
        Object.keys(GameState.sheaves).forEach(id => {
            const n = Math.min(left, GameState.sheaves[id]);
            if (n <= 0) return;
            Game.addItem(id, n);
            left -= n; total += n;
            GameState.sheaves[id] -= n;
            if (GameState.sheaves[id] <= 0) delete GameState.sheaves[id];
        });
        const straw = this._wholeShare(total / this.THRESH_GRAIN_PER_STRAW);
        if (straw > 0) Game.addItem('straw', straw);
        Game.useToolCharge(flail.item);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(1);
        Game.save();
        this.renderFieldTab();
    },

    // Field tab: which tools help at the harvest.
    _harvestToolsHtml: function() {
        const pct = x => Math.round(x * 100);
        const lines = Object.keys(this.HARVEST_TOOLS).map(key => {
            const k = this.HARVEST_TOOLS[key];
            const tool = this._ownedTool(k.tools);
            return this._fmt(t(tool ? 'garden.harvestTool.' + key : 'garden.harvestTool.' + key + 'None'),
                tool ? { tool: iName(tool.item), p: pct(tool.bonus) } : {});
        });
        return `<div style="font-size:0.78rem; opacity:0.75; padding:8px 12px; margin-top:8px; background:rgba(0,0,0,0.04); border-radius:6px; border-left:3px solid rgba(197,160,89,0.3);">${lines.map(l => `<div>${l}</div>`).join('')}</div>`;
    },

    // Field tab, above the plots: sheaves waiting in the Humno.
    _sheavesHtml: function(hasHumno) {
        if (!hasHumno || this._sheafTotal() <= 0) return '';
        const flail = this._flail();
        const list = Object.keys(GameState.sheaves).map(id => iName(id) + ' ' + GameState.sheaves[id]).join(', ');
        return `<div class="card"><div class="item-icon">🌾</div><div><strong>${t('garden.sheavesTitle')}</strong><div class="text-sm">${this._fmt(t('garden.sheavesInfo'), { list })}</div>${flail ? '' : `<div class="text-sm" style="color:#c0392b;">${t('garden.sheavesNoFlail')}</div>`}</div><button class="craft-btn" onclick="GardenSystem.threshSheaves()" ${flail ? '' : 'disabled'}>${t('garden.thresh')}</button></div>`;
    },

    // sowing-info (31.10.2026): seed-amount range the player may choose for a slot,
    // or null for a slot with the fixed FIELD_SEED_COST. Same rules as before:
    // slots 0-1 = 2-10 (pole-mala-policka-mrd), field.type==='flexible' = 5-20
    // (polnosti-iii-vozovy-park-mrd; checked first, as before).
    _fieldSeedRange: function(idx, field) {
        if (field.type === 'flexible') return this.FIELD_FLEXIBLE_SEED_RANGE;
        if (idx < 2) return { min: 2, max: 10 };
        return null;
    },

    // Seed cost of sowing a slot. One place for sowField and the UI preview, so
    // they cannot disagree. For a slot with a range, a missing / empty / non-numeric
    // amount (cleared input) now means the range minimum — it used to fall back to
    // the fixed 30, i.e. above the slot's own maximum (A6).
    _fieldSeedCost: function(idx, field, chosenAmt) {
        const range = this._fieldSeedRange(idx, field);
        if (!range) return this.FIELD_SEED_COST;
        const n = Math.round(chosenAmt);
        return Number.isFinite(n) ? Math.max(range.min, Math.min(range.max, n)) : range.min;
    },

    // sowing-info (31.10.2026): fills the info lines under a ploughed slot's crop
    // select (seed cost vs stock, growth time, yield, frost risk) and disables the
    // Sow button while the stock is short. Display only — sowField re-checks.
    updateFieldSowInfo: function(idx) {
        const field = GameState.fields && GameState.fields[idx];
        const infoEl = document.getElementById('field-sow-info-' + idx);
        const selEl = document.getElementById('field-crop-sel-' + idx);
        if (!field || !infoEl || !selEl) return;
        const crop = this.CROPS_DB[selEl.value];
        if (!crop) { infoEl.innerHTML = ''; return; }
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const dec = n => String(n).replace('.', lang === 'en' ? '.' : ',');

        const amtEl = document.getElementById('field-seed-amt-' + idx);
        const range = this._fieldSeedRange(idx, field);
        const need = this._fieldSeedCost(idx, field, amtEl ? parseInt(amtEl.value) : undefined);
        const have = GameState.inventory[crop.seeds] || 0;
        const short = Math.max(0, need - have);

        const season = (typeof Game !== 'undefined' && Game._getApiarySeason) ? Game._getApiarySeason() : 'summer';
        const seasonName = { spring: lang==='en'?'Spring':'Jaro', summer: lang==='en'?'Summer':'Léto', autumn: lang==='en'?'Autumn':'Podzim', winter: lang==='en'?'Winter':'Zima' }[season];
        const growthMult = this.FIELD_SEASON_GROWTH_MULT[season] || 1.0;
        const days = Math.round((crop.growDays ? crop.growDays * growthMult : this.FIELD_PHASE_MS * 3 / 86400000) * 10) / 10;
        const frostPct = Math.round((this.FIELD_FREEZE_KILL_CHANCE[crop.hardy] || 0) * 100);

        const shortText = this._fmt(t('garden.fieldSeedShort'), { n: short });
        let line1 = this._fmt(t('garden.fieldSeedNeed'), { need, have });
        if (range) line1 += this._fmt(t('garden.fieldSeedRange'), { min: range.min, max: range.max });
        if (short > 0) line1 += ` · <span style="color:#c0392b;font-weight:bold;">${shortText}</span>`;
        const line2 = this._fmt(t('garden.fieldGrowInfo'), { days: dec(days), season: seasonName, mult: dec(growthMult), yield: crop.yield });
        const line3 = this._fmt(t('garden.fieldFrostInfo'), { p: frostPct });
        infoEl.innerHTML = `<div>${line1}</div><div>${line2}</div><div>${line3}</div>`;

        const btnEl = document.getElementById('field-sow-btn-' + idx);
        if (btnEl) {
            btnEl.disabled = short > 0;
            btnEl.title = short > 0 ? shortText : '';
        }
    },

    sowField: function(idx, cropKey, chosenAmt) {
        this._initFields();
        const field = GameState.fields[idx];
        const crop = this.CROPS_DB[cropKey];
        if (!field || field.locked || field.state !== 'ploughed' || !crop) return;
        if (field.type === 'fallow' && !crop.fallow) {
            if (typeof UI !== 'undefined') UI.notify(t('game.fallowCropOnly'), true);
            return;
        }
        // pole-mala-policka-mrd (7.8.2026): sloty 0-1 mají proměnlivou
        // spotřebu semen (2-10, víc semen = víc výnosu), odstraňuje 30ku
        // jako bariéru ke vstupu. Zbytek Pole beze změny na pevných 30.
        // polnosti-iii-vozovy-park-mrd (18.9.2026): field.type==='flexible'
        // (sloty 14-17) je druhý, dražší pružný tier s rozsahem 5-20.
        // sowing-info (31.10.2026): cost rules moved to _fieldSeedCost (same values;
        // an empty amount now means the slot minimum instead of 30).
        const seedCost = this._fieldSeedCost(idx, field, chosenAmt);
        // Kontrola semen
        if (!(GameState.inventory[crop.seeds] >= seedCost)) {
            const have = GameState.inventory[crop.seeds] || 0;
            if (typeof UI !== 'undefined') UI.notify('⚠️ ' + this._fmt(t('garden.notEnoughSeed'), { seed: iName(crop.seeds), have, need: seedCost }), true);
            return;
        }
        Game.removeItem(crop.seeds, seedCost);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        field.state   = 'growing';
        field.crop    = cropKey;
        field.phase   = 0;
        field.phaseStart = Date.now();
        field.watered = false;
        field.wateredPhases = 0;
        field.sownSeedCost = seedCost;
        // fields-winter-mrd (29.8.2026): doba růstu se zamkne podle plodiny
        // a sezóny V MOMENTĚ zasetí (crop.growDays × sezónní tempo, / 3 fáze).
        // Fallback FIELD_PHASE_MS pro crop bez growDays (nemělo by nastat).
        const seasonAtSow = (typeof Game !== 'undefined' && Game._getApiarySeason) ? Game._getApiarySeason() : 'summer';
        const growthMult = this.FIELD_SEASON_GROWTH_MULT[seasonAtSow] || 1.0;
        field.phaseMs = crop.growDays
            ? (crop.growDays * growthMult / 3) * 24 * 60 * 60 * 1000
            : this.FIELD_PHASE_MS;
        field.lastFrostCheckDate = null;
        Game.save();
        this.renderFieldTab();
    },

    waterField: function(idx) {
        this._initFields();
        const field = GameState.fields[idx];
        if (!field || field.state !== 'growing') return;
        const techs = GameState.researchedTechs || [];
        const waterCost = techs.includes('tech_field_irrigation') ? 1 : 2;
        if ((GameState.inventory['water'] || 0) < waterCost) {
            if (typeof UI !== 'undefined') UI.notify('Nedostatek vody!', true);
            return;
        }
        Game.removeItem('water', waterCost);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);
        field.watered = true;
        Game.save();
        this.renderFieldTab();
    },

    harvestField: function(idx) {
        this._initFields();
        const field = GameState.fields[idx];
        const crop = this.CROPS_DB[field.crop];
        if (!field || field.state !== 'growing' || field.phase < 3 || !crop) return;

        const techs = GameState.researchedTechs || [];
        const hasRotation = techs.includes('tech_crop_rotation');
        const hasHumno   = GameState.storage && GameState.storage.humno && GameState.storage.humno.built;
        const isRye = field.crop === 'rye';
        const isWheat = field.crop === 'wheat';

        // Výpočet výnosu — crop.yield je poměr osivo:výnos (1:3 apod.), násobí
        // se počtem SKUTEČNĚ zasetých semen (pole-mala-policka-mrd 7.8.2026:
        // sloty 0-1 mají proměnlivé množství 2-10, ne pevných 30 jako zbytek).
        // Fallback na FIELD_SEED_COST pro staré savy bez sownSeedCost.
        let yieldAmt = crop.yield * (field.sownSeedCost || this.FIELD_SEED_COST);
        if (hasRotation) yieldAmt = Math.round(yieldAmt * 1.25);

        // fields-winter-mrd (29.8.2026): sezónní výnos — podle sezóny V
        // MOMENTĚ SKLIZNĚ (ne zasetí). Léto beze změny, zima -30 %.
        const seasonAtHarvest = (typeof Game !== 'undefined' && Game._getApiarySeason) ? Game._getApiarySeason() : 'summer';
        const seasonYieldMult = this.FIELD_SEASON_YIELD_MULT[seasonAtHarvest] || 1.0;
        yieldAmt = Math.max(1, Math.round(yieldAmt * seasonYieldMult));

        // Sucho penalizace (žito je vůči suchu odolné — neuplatňuje se)
        // Zalévání ve všech 3 fázích cyklu kompenzuje sucho, jako by pršelo
        const fullyIrrigated = (field.wateredPhases || 0) >= 3;
        let dryDays = 0, wetDays = 0;
        try {
            if (typeof WeatherSystem !== 'undefined' && WeatherSystem.countDryDays) {
                dryDays = WeatherSystem.countDryDays(3).dry;  // okno: dnes + 3 dny zpět = 4 dny
                if (dryDays >= 3 && !isRye && !fullyIrrigated) yieldAmt = Math.max(1, Math.round(yieldAmt * 0.8));  // shoda s indikátorem
            }
            if (typeof WeatherSystem !== 'undefined' && WeatherSystem.countWetDays) {
                wetDays = WeatherSystem.countWetDays(3).wet;
            }
        } catch(e) {}

        // Manure and the harvest tool: both only add to the yield above.
        const extras = [];
        const manureGain = field.manured ? this._wholeShare(yieldAmt * this.MANURE_BONUS) : 0;
        const tool = this._harvestTool(field.crop);
        const toolGain = tool ? this._wholeShare(yieldAmt * tool.bonus) : 0;
        if (manureGain > 0) extras.push(iName('manure') + ' +' + manureGain);
        if (toolGain > 0) extras.push(iName(tool.item) + ' +' + toolGain);
        yieldAmt += manureGain + toolGain;

        // Kvalita zrna — jen pšenice a žito (systém kvality zrna, mill-implementation-plan.md)
        let outputId = crop.id;
        if (isWheat || isRye) {
            let chance1 = 70;                                  // základ 70 % 1. třída
            if (!hasHumno) chance1 -= 15;                       // bez sýpky degraduje
            if (hasRotation) chance1 += 10;                     // rotace = lepší hospodaření
            if (isWheat && dryDays >= 3 && !fullyIrrigated) chance1 -= 25;  // pšenice trpí suchem (kompenzováno zaléváním)
            if (isRye && wetDays >= 3) chance1 -= 25;            // žito trpí vlhkem (paličkovice)
            chance1 = Math.max(5, Math.min(95, chance1));
            const grade = (Math.random() * 100 < chance1) ? 1 : 2;
            outputId = crop.id + '_' + grade;
        }

        Game.addItem(outputId, yieldAmt);
        if (tool) Game.useToolCharge(tool.item);
        if (typeof VigorSystem !== 'undefined') VigorSystem.addFatigue(0.5);

        // Sheaves for the flail (Humno only)
        if (hasHumno && this.SHEAF_CROPS.includes(field.crop)) {
            const sheaf = this._wholeShare(yieldAmt * this.SHEAF_SHARE);
            if (!GameState.sheaves) GameState.sheaves = {};
            if (sheaf > 0) GameState.sheaves[outputId] = (GameState.sheaves[outputId] || 0) + sheaf;
        }

        // Sláma
        const strawAmt = hasHumno ? crop.strawYield * 2 : Math.min(1, crop.strawYield);
        if (strawAmt > 0) Game.addItem('straw', strawAmt);

        // Reset pole
        field.state   = 'empty';
        field.crop    = null;
        field.phase   = 0;
        field.phaseStart = 0;
        field.watered = false;
        field.wateredPhases = 0;
        field.manured = false;

        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const cropName = lang === 'en' ? crop.name_en : crop.name;
        const outName = (typeof ItemsDB !== 'undefined' && ItemsDB[outputId]) ? (lang === 'en' ? ItemsDB[outputId].name_en : ItemsDB[outputId].name) : cropName;
        if (typeof UI !== 'undefined') UI.notify(`🌾 ${lang==='en'?'Harvested':'Sklizeno'}: ${outName} ×${yieldAmt}${extras.length ? ' (' + extras.join(', ') + ')' : ''}`);
        Game.addKronikaEntry('important', `🌾 Sklizeno: ${outName} ×${yieldAmt}`, `🌾 Harvested: ${outName} ×${yieldAmt}`, `🌾 Messis: ${outName} ×${yieldAmt}`);
        Game.save();
        this.renderFieldTab();
    },

    // Automatická aktualizace fází pole (voláno z game tick)
    checkFieldGrowth: function() {
        if (!GameState.fields) return;
        const now = Date.now();
        const phaseMs = this.FIELD_PHASE_MS;
        const todayStr = new Date().toISOString().slice(0, 10);
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        let changed = false;
        GameState.fields.forEach(field => {
            if (field.state !== 'growing') return;

            // fields-winter-mrd (29.8.2026): freeze-kill — max 1× za den, jen
            // pokud WeatherSystem hlásí mrazový den (denní minimum ≤ -10°C).
            // Šance na zničení podle mrazuvzdornosti plodiny (hardy/medium/
            // fragile, viz FIELD_FREEZE_KILL_CHANCE). Zničené pole → 'ploughed'
            // (zorané, ale prázdné — hráč rovnou zasívá znovu).
            if (field.lastFrostCheckDate !== todayStr) {
                field.lastFrostCheckDate = todayStr;
                const cropDef = this.CROPS_DB[field.crop];
                if (cropDef && typeof WeatherSystem !== 'undefined' && WeatherSystem.isFrostDay && WeatherSystem.isFrostDay()) {
                    const killChance = this.FIELD_FREEZE_KILL_CHANCE[cropDef.hardy] || 0;
                    if (Math.random() < killChance) {
                        const cropName = lang === 'en' ? cropDef.name_en : cropDef.name;
                        field.state = 'ploughed';
                        field.crop = null;
                        field.phase = 0;
                        field.phaseStart = 0;
                        field.watered = false;
                        field.wateredPhases = 0;
                        field.phaseMs = null;
                        if (typeof UI !== 'undefined') UI.notify(`❄️ ${lang==='en'?'Frost killed the':'Mráz zničil'} ${cropName}!`, true);
                        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
                            Game.addKronikaEntry('important', `❄️ Mráz zničil úrodu: ${cropName}`, `❄️ Frost destroyed the crop: ${cropName}`, `❄️ Gelu perit seges: ${cropName}`);
                        }
                        changed = true;
                        return; // pole zničeno, přeskoč fázový posun
                    }
                }
            }

            if (field.phase >= 3) return;
            const fieldPhaseMs = field.phaseMs || phaseMs;
            const phaseEnd = field.phaseStart + fieldPhaseMs;
            if (now >= phaseEnd) {
                field.phase++;
                field.phaseStart = now;
                if (field.watered) field.wateredPhases = (field.wateredPhases || 0) + 1;
                field.watered = false; // nová fáze = nová závlaha
                changed = true;
            }
        });
        if (changed) Game.save();
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // VINOHRAD (Vinea) — render
    // ═══════════════════════════════════════════════════════════════════════════
    renderVinohrad: function() {
        const el = document.getElementById('vinohrad-container');
        if (!el) return;
        this._initVinea();

        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const techs = GameState.researchedTechs || [];
        const hasTech = techs.includes('tech_vinohrad');
        const hasVinea = GameState.storage && GameState.storage.vinea && GameState.storage.vinea.built;

        if (!hasTech) {
            el.innerHTML = `
            <div style="padding:20px 16px;">
                <div style="background:rgba(197,160,89,0.08); border:1px solid rgba(197,160,89,0.3); border-radius:10px; padding:20px; margin-bottom:16px;">
                    <div style="font-size:2rem; margin-bottom:10px;">🍇</div>
                    <h3 style="margin:0 0 8px 0; font-size:1rem;">${lang==='en'?'Vineyard (Vinea)':'Vinohrad (Vinea)'}</h3>
                    <p style="font-size:0.85rem; opacity:0.75; margin:0 0 12px 0; font-style:italic;">
                        ${lang==='en'
                            ? 'Six vine varieties — Heunisch, Klevner, Frankovka, Traminer, Modrý Janek, Baco Noir. Each with its own ripening window and wine.'
                            : 'Šest odrůd révy — Bělina, Klevner, Frankovka, Tramín, Modrý Janek, Baco Noir. Každá se svým oknem sklizně a vínem.'}
                    </p>
                    <div style="font-size:0.8rem; padding:8px 12px; background:rgba(197,160,89,0.1); border-radius:6px; border-left:3px solid var(--accent-gold);">
                        🔒 ${lang==='en'
                            ? '<strong>Requires:</strong> Study <em>Liber de Cultura Vitis</em> (Library → Master Bartholomew) or unlock with 120 ⚗️'
                            : '<strong>Nutné:</strong> Prostuduj <em>Liber de Cultura Vitis</em> (Knihovna → Starý Písař) nebo odemkni za 120 ⚗️'}
                    </div>
                </div>
            </div>`;
            return;
        }

        if (!hasVinea) {
            el.innerHTML = `
            <div style="padding:20px 16px;">
                <div style="background:rgba(197,160,89,0.08); border:1px solid rgba(197,160,89,0.3); border-radius:10px; padding:20px; margin-bottom:16px;">
                    <div style="font-size:2rem; margin-bottom:10px;">🍇</div>
                    <h3 style="margin:0 0 8px 0; font-size:1rem;">${lang==='en'?'Vineyard (Vinea)':'Vinohrad (Vinea)'}</h3>
                    <p style="font-size:0.85rem; opacity:0.75; margin:0 0 12px 0; font-style:italic;">
                        ${lang==='en'
                            ? 'The tech is known — but the vineyard has not been built yet.'
                            : 'Technologie je zvládnuta — ale samotný vinohrad ještě nebyl postaven.'}
                    </p>
                    <div style="font-size:0.8rem; padding:8px 12px; background:rgba(197,160,89,0.1); border-radius:6px; border-left:3px solid var(--accent-gold);">
                        🏗️ ${lang==='en'
                            ? '<strong>Next:</strong> Build <em>Vinohrad (Vinea)</em> in Cellarium → Buildings (Plank ×12, Rope ×6, Stone ×6)'
                            : '<strong>Další krok:</strong> Postav <em>Vinohrad (Vinea)</em> v Cellarium → Budovy (Prkno ×12, Provaz ×6, Kámen ×6)'}
                    </div>
                </div>
            </div>`;
            return;
        }

        let html = `<div style="margin-bottom:12px; font-size:0.85rem; opacity:0.75; font-style:italic;">
            ${lang==='en' ? 'Six vine plots. Plant, prune, harvest within the window.' : 'Šest záhonů révy. Zasadit, prořezat, sklidit v okně.'}
        </div>`;
        html += this._zahradaStatsBar(lang, [this._brotherBadge('vinohrad', lang)]);

        html += '<div class="garden-grid" style="margin-bottom:16px;">';
        GameState.vinea.forEach((slot, idx) => {
            const variety = slot.variety ? this.VINEA_DB[slot.variety] : null;
            let content = '';
            let btn = '';

            if (slot.state === 'empty') {
                content = `<div class="plot-soil" style="opacity:0.3">🪴</div>
                           <div class="text-sm">${lang==='en'?'Empty':'Prázdné'}</div>`;
                const opts = Object.values(this.VINEA_DB).map(v => {
                    const hasViticis = (GameState.inventory[v.viticis] || 0) > 0;
                    return `<option value="${v.id}" ${hasViticis?'':'disabled'}>${lang==='en'?v.name_en:v.name}${hasViticis?'':' 🔒'}</option>`;
                }).join('');
                btn = `<select id="vinea-sel-${idx}" style="font-size:0.72rem;padding:2px;width:100%;margin-bottom:4px;">${opts}</select>
                       <button class="craft-btn" onclick="GardenSystem.plantVine(${idx}, document.getElementById('vinea-sel-${idx}').value)">🌿 ${lang==='en'?'Plant':'Zasadit'}</button>`;
            } else if (slot.state === 'planted' || slot.state === 'growing') {
                const daysTotal = variety ? variety.ripeDays : 90;
                const elapsed = (Date.now() - slot.plantedAt) / 86400000;
                const pct = Math.min(100, Math.round(elapsed / daysTotal * 100));
                const daysLeft = Math.max(0, Math.ceil(daysTotal - elapsed));
                const recentlyWatered = (Date.now() - (slot.lastWateredAt || 0)) <= 4 * 24 * 3600000;
                content = `<div style="font-size:1.2rem;">${variety ? variety.icon : '🍇'}</div>
                           <div class="text-sm">${variety ? (lang==='en'?variety.name_en:variety.name) : ''}</div>
                           <div style="height:3px;background:rgba(0,0,0,0.1);border-radius:2px;margin:3px 0;">
                             <div style="height:100%;width:${pct}%;background:var(--accent-gold);border-radius:2px;"></div>
                           </div>
                           <div style="font-size:0.68rem;opacity:0.6;">${daysLeft}d ${recentlyWatered ? '💧' : ''}</div>`;
                btn = `<button class="craft-btn" onclick="GardenSystem.pruneVine(${idx})" ${slot.pruned?'disabled':''}>✂️ ${lang==='en'?'Prune':'Prořezat'}${slot.pruned?' ✓':''}</button>
                       <button class="craft-btn" onclick="GardenSystem.waterVine(${idx})" ${recentlyWatered?'disabled':''} style="font-size:0.72rem; margin-top:3px;">💧 ${lang==='en'?'Water':'Zalít'}${recentlyWatered?' ✓':''}</button>
                       <button class="craft-btn" onclick="GardenSystem.uprootVine(${idx})" style="background:#8b4a3a; font-size:0.72rem; margin-top:3px;">🪴 ${lang==='en'?'Uproot':'Vykořenit'}</button>`;
            } else if (slot.state === 'ripe') {
                content = `<div style="font-size:1.4rem;">🍇</div>
                           <div class="text-sm" style="color:#5a9a5a;font-weight:600;">${lang==='en'?'Ready!':'Zralá!'}</div>
                           <div style="font-size:0.68rem;opacity:0.6;">${variety ? (lang==='en'?variety.name_en:variety.name) : ''}</div>`;
                btn = `<button class="craft-btn" onclick="GardenSystem.harvestVine(${idx})" style="background:#4a7c59;">🍇 ${lang==='en'?'Harvest':'Sklidit'}</button>
                       <button class="craft-btn" onclick="GardenSystem.uprootVine(${idx})" style="background:#8b4a3a; font-size:0.72rem; margin-top:3px;">🪴 ${lang==='en'?'Uproot':'Vykořenit'}</button>`;
            } else if (slot.state === 'overripe') {
                content = `<div style="font-size:1.4rem;">🍂</div>
                           <div class="text-sm" style="color:#c0392b;">${lang==='en'?'Overripe!':'Přezrálá!'}</div>
                           <div style="font-size:0.68rem;opacity:0.6;">${variety ? (lang==='en'?variety.name_en:variety.name) : ''}</div>`;
                btn = `<button class="craft-btn" onclick="GardenSystem.uprootVine(${idx})" style="background:#8b4a3a;">🪴 ${lang==='en'?'Uproot':'Vykořenit'}</button>`;
            } else if (slot.state === 'dormant') {
                content = `<div style="font-size:1.2rem;">❄️</div>
                           <div class="text-sm">${lang==='en'?'Dormant':'Zimní klid'}</div>
                           <div style="font-size:0.72rem;opacity:0.6;">${variety ? (lang==='en'?variety.name_en:variety.name) : ''}</div>`;
                btn = `<button class="craft-btn" onclick="GardenSystem.uprootVine(${idx})" style="background:#8b4a3a; font-size:0.72rem;">🪴 ${lang==='en'?'Uproot':'Vykořenit'}</button>`;
            }

            html += `<div class="garden-plot">${content}<div style="margin-top:auto">${btn}</div></div>`;
        });
        html += '</div>';

        // ── ZPRACOVÁNÍ — Prelum / Cella fermentaria / Foudres / Uvarium ────
        const storage = GameState.storage || {};
        const placeholder = (icon, title_cs, title_en, need_cs, need_en) => `
            <div style="background:rgba(197,160,89,0.08); border:1px solid rgba(197,160,89,0.3); border-radius:10px; padding:16px; margin-bottom:10px;">
                <div style="font-size:1.6rem; margin-bottom:6px;">${icon}</div>
                <h4 style="margin:0 0 6px 0; font-size:0.92rem;">${lang==='en'?title_en:title_cs}</h4>
                <div style="font-size:0.78rem; padding:6px 10px; background:rgba(197,160,89,0.1); border-radius:6px; border-left:3px solid var(--accent-gold); font-style:italic; opacity:0.85;">
                    🏗️ ${lang==='en'?need_en:need_cs}
                </div>
            </div>`;

        html += `<div class="section-title" style="margin-top:18px;">🍷 ${lang==='en'?'Processing':'Zpracování'}</div>`;

        // PRELUM
        if (storage.prelum && storage.prelum.built) {
            const opts = Object.values(this.VINEA_DB).map(v => {
                const have = GameState.inventory['grapes_' + v.id] || 0;
                return `<option value="${v.id}" ${have>0?'':'disabled'}>${lang==='en'?v.name_en:v.name} (${have})</option>`;
            }).join('');
            html += `<div class="garden-plot" style="margin-bottom:10px;">
                <div style="font-size:1.2rem;">🍷</div>
                <div class="text-sm" style="font-weight:600;">${lang==='en'?'Prelum — Press':'Prelum — Lis'}</div>
                <select id="prelum-sel" style="font-size:0.72rem;padding:2px;width:100%;margin:4px 0;">${opts}</select>
                <button class="craft-btn" onclick="GardenSystem.pressGrapes(document.getElementById('prelum-sel').value)">🍷 ${lang==='en'?'Press':'Lisovat'}</button>
            </div>`;
        } else {
            html += placeholder('🍷', 'Prelum (Lis)', 'Prelum (Press)',
                '<strong>Další krok:</strong> Postav Prelum v Cellarium → Budovy.',
                '<strong>Next:</strong> Build Prelum in Cellarium → Buildings.');
        }

        // CELLA FERMENTARIA
        if (storage.cella_fermentaria && storage.cella_fermentaria.built) {
            const fermentable = ['klevner', 'frankovka', 'tramin'];
            const opts = fermentable.map(id => {
                const v = this.VINEA_DB[id];
                const have = GameState.inventory['mustum_' + id] || 0;
                return `<option value="${id}" ${have>0?'':'disabled'}>${lang==='en'?v.name_en:v.name} (${have})</option>`;
            }).join('');
            html += `<div class="garden-plot" style="margin-bottom:10px;">
                <div style="font-size:1.2rem;">⚗️</div>
                <div class="text-sm" style="font-weight:600;">${lang==='en'?'Cella fermentaria — Ferment':'Cella fermentaria — Fermentace'}</div>
                <select id="cella-sel" style="font-size:0.72rem;padding:2px;width:100%;margin:4px 0;">${opts}</select>
                <button class="craft-btn" onclick="GardenSystem.fermentMustum(document.getElementById('cella-sel').value)">⚗️ ${lang==='en'?'Ferment':'Fermentovat'}</button>
            </div>`;
        } else {
            html += placeholder('⚗️', 'Cella fermentaria', 'Cella fermentaria',
                '<strong>Další krok:</strong> Postav Cella fermentaria v Cellarium → Budovy.',
                '<strong>Next:</strong> Build Cella fermentaria in Cellarium → Buildings.');
        }

        // FOUDRES
        if (storage.foudres && storage.foudres.built) {
            const barrel = GameState.foudresBarrel;
            if (barrel) {
                const daysLeft = Math.max(0, Math.ceil((barrel.readyAt - Date.now()) / 86400000));
                const ready = Date.now() >= barrel.readyAt;
                html += `<div class="garden-plot" style="margin-bottom:10px;">
                    <div style="font-size:1.2rem;">🛢️</div>
                    <div class="text-sm" style="font-weight:600;">${lang==='en'?'Foudres — Barrel':'Foudres — Sud'}</div>
                    <div style="font-size:0.78rem; opacity:0.75;">Vinum ×${barrel.amount} — ${ready?(lang==='en'?'ready!':'hotovo!'):(daysLeft+'d')}</div>
                    <button class="craft-btn" onclick="GardenSystem.collectAging()" ${ready?'':'disabled'} style="background:${ready?'#4a7c59':'#888'};">🏺 ${lang==='en'?'Collect':'Vyzvednout'}</button>
                </div>`;
            } else {
                const have = GameState.inventory['vinum'] || 0;
                html += `<div class="garden-plot" style="margin-bottom:10px;">
                    <div style="font-size:1.2rem;">🛢️</div>
                    <div class="text-sm" style="font-weight:600;">${lang==='en'?'Foudres — Barrel':'Foudres — Sud'}</div>
                    <div style="font-size:0.72rem; opacity:0.6;">${lang==='en'?'Vinum available':'Vinum k dispozici'}: ${have}</div>
                    <input type="number" id="foudres-amount" min="1" max="${have}" placeholder="${lang==='en'?'amount':'množství'}" style="font-size:0.72rem;padding:3px;width:100%;margin:4px 0;">
                    <button class="craft-btn" onclick="GardenSystem.startAging(document.getElementById('foudres-amount').value)" ${have>0?'':'disabled'}>🛢️ ${lang==='en'?'Barrel (14d)':'Uložit (14d)'}</button>
                </div>`;
            }
        } else {
            html += placeholder('🛢️', 'Foudres (Sudy)', 'Foudres (Barrels)',
                '<strong>Další krok:</strong> Postav Foudres v Cellarium → Budovy.',
                '<strong>Next:</strong> Build Foudres in Cellarium → Buildings.');
        }

        // UVARIUM
        if (storage.uvarium && storage.uvarium.built) {
            const drying = GameState.uvariumDrying;
            if (drying) {
                const v = this.VINEA_DB[drying.varietyId];
                const daysLeft = Math.max(0, Math.ceil((drying.readyAt - Date.now()) / 86400000));
                const ready = Date.now() >= drying.readyAt;
                html += `<div class="garden-plot" style="margin-bottom:10px;">
                    <div style="font-size:1.2rem;">☀️</div>
                    <div class="text-sm" style="font-weight:600;">${lang==='en'?'Uvarium — Drying':'Uvarium — Sušárna'}</div>
                    <div style="font-size:0.78rem; opacity:0.75;">${v?(lang==='en'?v.name_en:v.name):''} ×${drying.amount} — ${ready?(lang==='en'?'ready!':'hotovo!'):(daysLeft+'d')}</div>
                    <button class="craft-btn" onclick="GardenSystem.collectDrying()" ${ready?'':'disabled'} style="background:${ready?'#4a7c59':'#888'};">🍇 ${lang==='en'?'Collect':'Vyzvednout'}</button>
                </div>`;
            } else {
                const opts = Object.values(this.VINEA_DB).map(v => {
                    const have = GameState.inventory['grapes_' + v.id] || 0;
                    return `<option value="${v.id}" ${have>0?'':'disabled'}>${lang==='en'?v.name_en:v.name} (${have})</option>`;
                }).join('');
                html += `<div class="garden-plot" style="margin-bottom:10px;">
                    <div style="font-size:1.2rem;">☀️</div>
                    <div class="text-sm" style="font-weight:600;">${lang==='en'?'Uvarium — Drying':'Uvarium — Sušárna'}</div>
                    <select id="uvarium-sel" style="font-size:0.72rem;padding:2px;width:100%;margin:4px 0;">${opts}</select>
                    <button class="craft-btn" onclick="GardenSystem.startDrying(document.getElementById('uvarium-sel').value)">☀️ ${lang==='en'?'Dry (5d)':'Sušit (5d)'}</button>
                </div>`;
            }
        } else {
            html += placeholder('☀️', 'Uvarium (Sušárna)', 'Uvarium (Drying House)',
                '<strong>Další krok:</strong> Postav Uvarium v Cellarium → Budovy (vyžaduje tech Uvarium).',
                '<strong>Next:</strong> Build Uvarium in Cellarium → Buildings (requires Uvarium tech).');
        }

        html += this._renderVineSaleHint(lang);

        el.innerHTML = html;
    },

    // pivo-vino-tri-kanaly-prodej-mrd v0.5 (PV-3 doplněk, 18.10.2026) — kam s
    // hotovým vínem. Zrcadlí CellariumSystem._renderPivovarSaleHint. Cechový
    // řádek jen když je Vinařský cech aktivní (jinak by hráč dostal odkaz na
    // něco, co v Cellariu - Cechy zatím nevidí). Vinař se zmiňuje jen když
    // existuje záložka Clientela (secular tier >= 3) a je odemčený.
    _renderVineSaleHint: function(lang) {
        const rankTier = (typeof RankSystem !== 'undefined' && RankSystem.getSecularRankTier) ? RankSystem.getSecularRankTier() : 1;
        const vinarUnlocked = !!(typeof ContactsDB !== 'undefined' && ContactsDB.vinar
            && (!ContactsDB.vinar.unlockTech || (GameState.researchedTechs || []).includes(ContactsDB.vinar.unlockTech)));
        const hasClientela = rankTier >= 3 && vinarUnlocked;
        const hintText = hasClientela
            ? (lang === 'en'
                ? 'Where to sell the wine: the Tavern pays best, then the Winemaker in Clientela (private deal — no guild asked), then the Market, the Shop least (Saeculum).'
                : 'Kam s vínem: nejlépe zaplatí Hospoda, o něco hůř Vinař v Clientele (soukromý obchod — cech se neptá), pak Trh a nejméně Obchod (Saeculum).')
            : (lang === 'en'
                ? 'Where to sell the wine: the Tavern pays best, the Market less, the Shop least (Saeculum).'
                : 'Kam s vínem: nejlépe zaplatí Hospoda, hůř Trh, nejméně Obchod (Saeculum).');
        // PV-7 doplněk (18.10.2026): Giacomo vykupuje 5 vlastních vín (+30 % s Cellarium Vini).
        // Zmínka jen tam, kde ho hráč reálně najde: Clientela (tier >= 3) nebo stánek na Trhu
        // (tier < 3) až po prvním setkání. Bonus čte ze stejného zdroje jako sloupec Výkup.
        let giaLine = '';
        const giaDef = (typeof ContactsDB !== 'undefined') ? ContactsDB.giacomo : null;
        const giaEverMet = !!(GameState.economy && GameState.economy.lastGiacomoVisit);
        const giaUnlocked = !!(giaDef && giaDef.sellBonus
            && (!giaDef.unlockTech || (GameState.researchedTechs || []).includes(giaDef.unlockTech)));
        if (giaUnlocked && (rankTier >= 3 || giaEverMet)) {
            const giaBonus = !!(typeof SaeculumSystem !== 'undefined' && SaeculumSystem.contactSellBonusMult
                && SaeculumSystem.contactSellBonusMult('giacomo', 'vinum') > 1);
            giaLine = lang === 'en'
                ? `Giacomo (${rankTier >= 3 ? 'Clientela' : 'Market stall'}, only while his ship is in port) also buys your own wines${giaBonus ? ' — 30% more thanks to Cellarium Vini.' : '; once Cellarium Vini is built he pays 30% more.'}`
                : `Giacomo (${rankTier >= 3 ? 'Clientela' : 'stánek na Trhu'}, jen když je jeho loď v přístavu) vykupuje i tvá vlastní vína${giaBonus ? ' — s Cellarium Vini o 30 % výš.' : '; po postavení Cellarium Vini platí o 30 % více.'}`;
        }
        let h = `<div style="background:rgba(0,0,0,0.05); border-left:3px solid var(--accent-gold); padding:10px 14px; border-radius:6px; margin-top:12px; font-size:0.78rem;">
            🍷 ${hintText}${giaLine ? `<div style="margin-top:6px;">⚓ ${giaLine}</div>` : ''}
        </div>`;
        if (!Array.isArray(GameState.activeGuilds) || !GameState.activeGuilds.includes('vintners')) return h;
        const g = (typeof GuildsDB !== 'undefined') ? GuildsDB['vintners'] : null;
        const gName = g ? (lang === 'en' ? g.name_en : g.name) : 'Vinařský cech';
        const pravoStatus = (GameState.guildPravo && GameState.guildPravo['vintners:wine'] && GameState.guildPravo['vintners:wine'].status) || 'none';
        if (pravoStatus === 'granted') {
            h += `<div style="background:rgba(76,175,80,0.1); border:1px solid #4CAF50; padding:10px 14px; border-radius:6px; margin-top:8px; font-size:0.78rem;">
                ✅ ${lang === 'en' ? `Legal sale right with ${gName} — 10% fee applies, no risk.` : `Máš právo prodeje od cechu ${gName} — platí se 10 % poplatek, bez rizika.`}
            </div>`;
        } else {
            h += `<div style="background:rgba(197,90,60,0.1); border:1px solid #b05a3c; padding:10px 14px; border-radius:6px; margin-top:8px; font-size:0.78rem;">
                ⚠️ ${CellariumSystem.guildSaleWarning('wine', gName)}
            </div>`;
        }
        return h;
    },

    // ── Sjednocený stat bar (počasí + odkaz na Přehled) — pro všech 6 podtabů ──
    // extras: pole extra <span> textů (specifické pro podtab, např. sezóna/trojpolní)
    // weatherOverride: nahradí generický text počasí detailnější zprávou (např. sucho -20% výnos)
    // ── Dormitorium "kukaň" — indikátor přiřazeného bratra v tabu ──
    _brotherBadge: function(tabId, lang) {
        const b = (GameState.dormitorium && GameState.dormitorium.brothers || [])
            .find(x => x.assignedTab === tabId);
        if (!b) return null;
        const rec = (b.rosterId && typeof DormitoriumRosterDB !== 'undefined') ? DormitoriumRosterDB[b.rosterId] : null;
        const icon = (rec && rec.icon) ? rec.icon : '📿';
        const level = (typeof Game !== 'undefined' && Game.dormitoriumBrotherLevel) ? Game.dormitoriumBrotherLevel(b, tabId) : 1;
        return `<span title="${lang==='en'?'Overseen by':'Řídí'}: ${b.name}" style="cursor:default;">${icon} ${b.name} · Lv${level}</span>`;
    },

    // konvrsi-pole-kapacita-mrd.md v0.2 (19.9.2026) §6 — infobar rozšíření
    // jen pro Pole: kolik konvršů je přiřazeno / kolik slotů je dostupných
    // (roste s Polnosti II/III, viz ConversiManager.conversiTaskSlots), a
    // jmenovitě kdo. Mirror _brotherBadge stylem (title tooltip, žádný fetch).
    _poleWorkersBadge: function(lang) {
        const assigned = (GameState.conversi || []).filter(k => k.task === 'pole');
        if (!assigned.length) return null;
        const slots = (typeof Game !== 'undefined' && Game.conversiTaskSlots) ? Game.conversiTaskSlots('pole') : 2;
        const names = assigned.map(k => k.name).join(', ');
        return `<span title="${names}">👷 ${lang==='en'?'Assigned':'Přiřazeno'}: ${assigned.length}/${slots} (${names})</span>`;
    },

    // §6 — bratrův násobič výnosu jako %, mirror dormitoriumBrotherMult.
    // Samostatné od generického _brotherBadge (ten je sdílený napříč 6 taby
    // a ukazuje jen jméno/level, ne konkrétní herní dopad).
    _poleBrotherMultBadge: function(lang) {
        const b = (GameState.dormitorium && GameState.dormitorium.brothers || [])
            .find(x => x.assignedTab === 'pole');
        if (!b || typeof ConversiManager === 'undefined') return null;
        const mult = ConversiManager.dormitoriumBrotherMult(b, 'pole');
        const pct = Math.round((mult - 1) * 100);
        if (pct <= 0) return null;
        return `<span>+${pct}% ${lang==='en'?'yield (brother)':'výnos (bratr)'}</span>`;
    },

    // §6 — denní snapshot kapacitní fronty (ConversiManager.checkConversiChores
    // zapisuje GameState.fieldWorkToday při každém pole ticku). Kolik políček
    // se dnes reálně obsloužilo vs. celková denní kapacita přiřazených konvršů.
    _poleCapacityBadge: function(lang) {
        const fw = GameState.fieldWorkToday;
        if (!fw || !fw.capacity) return null;
        return `<span>🧺 ${lang==='en'?'Today':'Dnes'}: ${fw.serviced}/${fw.capacity} ${lang==='en'?'plots':'políček'}</span>`;
    },

    _zahradaStatsBar: function(lang, extras, weatherOverride) {
        let weatherTxt = weatherOverride;
        if (!weatherTxt) {
            let dryDays = 0, wetDays = 0;
            try {
                if (typeof WeatherSystem !== 'undefined') {
                    dryDays = WeatherSystem.countDryDays ? WeatherSystem.countDryDays(3).dry : 0;
                    wetDays = WeatherSystem.countWetDays ? WeatherSystem.countWetDays(3).wet : 0;
                }
            } catch(e) {}
            if (dryDays >= 3) weatherTxt = lang==='en' ? `⚠️ Drought — ${dryDays} dry days` : `⚠️ Sucho — ${dryDays} suchých dní`;
            else if (wetDays >= 3) weatherTxt = lang==='en' ? `🌧️ Wet — ${wetDays} rainy days` : `🌧️ Vlhko — ${wetDays} deštivých dní`;
            else weatherTxt = lang==='en' ? '🌤️ Favorable weather' : '🌤️ Příznivé počasí';
        }
        const items = [`<span>${weatherTxt}</span>`];
        (extras || []).filter(Boolean).forEach(e => items.push(`<span>${e}</span>`));
        items.push(`<span style="cursor:pointer;margin-left:auto;" onclick="GardenSystem.showZahradaDetail()">📦 ${lang==='en'?'Overview':'Přehled'}</span>`);

        return `<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;font-size:0.78rem;opacity:0.8;padding:8px 12px;background:rgba(0,0,0,0.04);border-radius:6px;margin-bottom:14px;">
            ${items.join('')}
        </div>`;
    },

    // ── Přehled produkce Zahrady + Dvora — jeden komplet modal (vzor: Vitrea) ──
    showZahradaDetail: function() {
        if (typeof NotificationSystem === 'undefined') return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const inv = GameState.inventory || {};
        const row = (id) => {
            const n = inv[id] || 0;
            const nm = (typeof iName === 'function') ? iName(id) : id;
            return `<div style="display:flex; justify-content:space-between; font-size:0.78rem; margin-bottom:2px; ${n === 0 ? 'opacity:0.45;' : ''}"><span>${nm}</span><strong>${n}</strong></div>`;
        };
        const header = (icon, label) => `<div style="font-size:0.72rem; font-weight:bold; opacity:0.75; margin:8px 0 4px;">${icon} ${label}</div>`;

        let html = '';

        // Záhony — dynamicky z GARDEN_PLANTS_DB
        html += header('🌱', lang==='en'?'Beds':'Záhony');
        Object.values(this.GARDEN_PLANTS_DB).forEach(p => html += row(p.item));

        // Sad
        html += header('🌳', lang==='en'?'Orchard':'Sad');
        ['apple','pear','plum','cherry','walnut','mulberry','quince','sorb','rowan','linden_fruit','linden_blossom'].forEach(id => html += row(id));

        // Apiarium
        html += header('🐝', 'Apiarium');
        ['honey','beeswax','pollen'].forEach(id => html += row(id));

        // Piscina
        html += header('🐟', 'Piscina');
        ['fish','fry','carp','stika','pstruh','uhor','kapr_sadky_fresh','kapr_sadky_purified','stika_sadky_fresh','stika_sadky_purified'].forEach(id => html += row(id));

        // Pole — dynamicky z CROPS_DB
        html += header('🌾', lang==='en'?'Field':'Pole');
        Object.values(this.CROPS_DB).forEach(c => html += row(c.id));

        // Vinohrad — dynamicky z VINEA_DB outputs
        html += header('🍇', lang==='en'?'Vineyard':'Vinohrad');
        const vinOutputs = new Set();
        Object.values(this.VINEA_DB).forEach(v => (v.outputs || []).forEach(o => vinOutputs.add(o)));
        Array.from(vinOutputs).forEach(id => html += row(id));

        // Dvůr — zvířecí produkty
        html += header('🐔', lang==='en'?'Poultry':'Drůbež');
        ['egg','feather_hen','chicken_meat'].forEach(id => html += row(id));

        html += header('🐑', lang==='en'?'Sheep/Goats':'Ovce/Kozy');
        ['wool','mutton','raw_hide','lamb_hide','goat_milk'].forEach(id => html += row(id));

        html += header('🐷', lang==='en'?'Pigs':'Prasata');
        ['lard','cured_meat'].forEach(id => html += row(id));

        html += header('🐰', lang==='en'?'Rabbits':'Králíci');
        ['rabbit_meat','rabbit_pelt'].forEach(id => html += row(id));

        html += header('🕊️', lang==='en'?'Dovecote':'Holubník');
        ['pigeon_dung'].forEach(id => html += row(id));

        html += header('🌾', lang==='en'?'Feed & Manure':'Krmivo a hnůj');
        ['hay','grain','manure'].forEach(id => html += row(id));

        NotificationSystem.modal({
            icon: '🌿',
            title: lang==='en' ? 'Monastery produce' : 'Klášterní produkce',
            text: html,
            choices: [{ label: (lang==='en'?'Close':'Zavřít') }]
        });
    },

};

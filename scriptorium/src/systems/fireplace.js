// ═══════════════════════════════════════════════════════════════════════════
// FIREPLACE SYSTEM — Teplo domova
// Krb sám (ignite/dead/lit) je odemčen od začátku — beze změny.
// FireplaceSystem rozšiřuje správu o palivo (fuel panel), gated tech_meteorologica.
// Subtab: Pracovna → FOCULUS (home-foculus-content)
// ═══════════════════════════════════════════════════════════════════════════

// ───────────────────────────────────────────────────────────────────────────
// FireAnimationSystem — animovaný krb (sprite sheet hearth_animated.png)
// 5 fuel úrovní × 14 framů plápolání = 70 framů, každý 351×374
// ───────────────────────────────────────────────────────────────────────────
const FireAnimationSystem = {
    SHEET: '/img/hearth_animated.png',
    FRAME_W: 351,
    FRAME_H: 374,
    FRAMES_PER_LEVEL: 14,
    LEVELS: 5,
    FPS: 9,

    _timer: null,
    _curLevel: -1,
    _frame: 0,

    // pct (0..1) → index úrovně 0..4 (0 = plný, 4 = jiskra)
    _levelFromPct: function(pct) {
        if (pct > 0.80) return 0;
        if (pct > 0.60) return 1;
        if (pct > 0.40) return 2;
        if (pct > 0.20) return 3;
        return 4;
    },

    // elId = div element; active = krb hoří; fuelMs/maxMs = palivo
    render: function(elId, fuelMs, maxMs, active) {
        const el = document.getElementById(elId);
        if (!el) return;

        if (!active || fuelMs <= 0) {
            // krb nehoří → statický dead obrázek
            this._stop();
            el.style.backgroundImage = "url('/img/hearth_base_dead.png')";
            el.style.backgroundSize = '100% 100%';
            el.style.backgroundPosition = '0 0';
            return;
        }

        const pct = Math.max(0, Math.min(1, fuelMs / maxMs));
        const level = this._levelFromPct(pct);

        el.style.backgroundImage = `url('${this.SHEET}')`;
        el.style.backgroundRepeat = 'no-repeat';
        // sheet je LEVELS*FRAMES_PER_LEVEL framů široký; element ukazuje 1 frame
        const totalFrames = this.LEVELS * this.FRAMES_PER_LEVEL;
        el.style.backgroundSize = (totalFrames * 100) + '% 100%';

        if (level !== this._curLevel) {
            this._curLevel = level;
            this._frame = 0;
        }
        this._startLoop(el, level);
    },

    _startLoop: function(el, level) {
        if (this._timer) return; // už běží — level se aktualizuje v render()
        const totalFrames = this.LEVELS * this.FRAMES_PER_LEVEL;
        const tick = () => {
            const frameIndex = this._curLevel * this.FRAMES_PER_LEVEL + (this._frame % this.FRAMES_PER_LEVEL);
            // background-position v procentech: frame i z totalFrames
            const pctX = (frameIndex / (totalFrames - 1)) * 100;
            el.style.backgroundPosition = pctX + '% 0%';
            this._frame++;
            this._timer = setTimeout(tick, 1000 / this.FPS);
        };
        tick();
    },

    _stop: function() {
        if (this._timer) { clearTimeout(this._timer); this._timer = null; }
        this._curLevel = -1;
        this._frame = 0;
    }
};

const FireplaceSystem = {
    MAX_FUEL_MS: 24 * 60 * 60 * 1000, // Maximální kapacita krbu: 24 hodin

    // Kolik času přidá dané palivo
    FUEL_VALUES: {
        'stick': 1 * 60 * 60 * 1000,   // Větev: +1 hodina
        'log': 4 * 60 * 60 * 1000,     // Poleno: +4 hodiny
        'charcoal': 8 * 60 * 60 * 1000, // Dřevěné uhlí: +8 hodin
        'wood': 2 * 60 * 60 * 1000     // Dřevo (svazek): +2 hodiny
    },

    // focarius-mrd (29.8.2026) — pořadí, ve kterém Focarius (konvrší úkol)
    // spotřebovává palivo při auto-doplňování: nejdřív to nejméně univerzální
    // (větev = jen palivo), naposled to, co se hodí i jinam (dřevo → Athanor).
    FOCARIUS_FUEL_ORDER: ['stick', 'charcoal', 'log', 'wood'],

    // ── Čajový rituál (Foculus) ──────────────────────────────────────────
    TEA_BREW_MS: 43 * 1000, // 43 s reálného času
    // Priorita bylin → výsledný čaj (mata nemá recept, vynechána)
    TEA_HERBS: [
        { herb: 'chamomile',     tea: 'herbal_tea' },
        { herb: 'thyme',         tea: 'herbal_tea' },
        { herb: 'linden_blossom', tea: 'linden_tea' }
    ],
    _teaInterval: null,

    // ── Kávovinový rituál (Foculus) — žaludovka/cikorka, odděleně od čaje ──
    COFFEE_BREW_MS: 43 * 1000, // 43 s reálného času — stejně jako čaj
    // Priorita pražených surovin → výsledná kávovina
    COFFEE_HERBS: [
        { herb: 'acorn_roasted',   tea: 'acorn_brew' },
        { herb: 'chicory_roasted', tea: 'chicory_drink' }
    ],
    _coffeeInterval: null,

    // ── Fireside rumours — banderole (foculus-gossip-ui-mrd, 6.12.2026) ──
    // Own container #foculus-gossip, markup built once. The 1 s tick re-renders the
    // dashboard via innerHTML, but never touches this block, so there is no flicker
    // and no layout shift. Ambient only: no numbers, no mechanics.
    GOSSIP_INTERVAL_MS: 25000,
    GOSSIP_SWAP_MS: 350,
    GOSSIP_RECENT_KEEP: 5,
    GOSSIP_WINDOW: 20, // newest N chronicle entries are eligible
    GOSSIP_MILL_SHARE: 0.4, // chance per rotation that GossipMill is asked first (null → Chronicon entries)
    _gossip: { entry: null, recent: [], timer: null, paused: false, expanded: false, swapping: false, lang: null },
    _gossipHooked: false,

    hasMeteorologica: function() {
        return !!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_meteorologica'));
    },

    _ensureState: function() {
        if (!GameState.fire) {
            GameState.fire = {
                active: GameState.flags.fireplaceLit || false,
                fuelMs: GameState.flags.fireplaceLit ? (6 * 60 * 60 * 1000) : 0, // Pro staré savy: dostanou 6h do začátku
                lastUpdate: Date.now(),
                lastSweep: 0
            };
        }
        if (GameState.fire.lastSweep === undefined) GameState.fire.lastSweep = 0;
    },

    addFuel: function(itemId) {
        this._ensureState();
        if (!GameState.fire.active) return;

        const fuelAmount = this.FUEL_VALUES[itemId];
        if (!fuelAmount) return;

        if ((GameState.inventory[itemId] || 0) < 1) {
            const itemName = (typeof iName === 'function') ? iName(itemId) : itemId;
            UI.notify(t('fireplace.notEnough').replace('{item}', itemName), true);
            return;
        }

        if (GameState.fire.fuelMs + fuelAmount > this.MAX_FUEL_MS) {
            UI.notify(t('fireplace.full'), true);
            return;
        }

        Game.removeItem(itemId, 1);
        GameState.fire.fuelMs += fuelAmount;
        GameState.fire.lastFuelType = itemId; // fireplace-tier2-mrd (9.8.2026) — "čím je zatopeno"
        Game.save();
        this.render();

        UI.notify(t('fireplace.fuelAdded'));
    },

    tick: function() {
        this._ensureState();
        if (!GameState.fire.active) return;

        const now = Date.now();
        const delta = now - GameState.fire.lastUpdate; // Započítá i čas, kdy byl hráč offline!
        GameState.fire.lastUpdate = now;

        GameState.fire.fuelMs -= delta;

        if (GameState.fire.fuelMs <= 0) {
            this.dieOut();
            return;
        }

        // focarius-mrd (29.8.2026) — konvrš na úkolu 'focarius' přiživí Krb
        // sám, když palivo klesne pod 10 %. Doplňuje jen do 90 % (rezerva na
        // gauge) a ve skladu nechává 10 % z každého paliva nedotčené.
        if (GameState.fire.fuelMs < this.MAX_FUEL_MS * 0.10) {
            const hasFocarius = (GameState.conversi || []).some(k => k.task === 'focarius');
            if (hasFocarius) this._focariusRefuel();
        }

        this.render();
    },

    _focariusRefuel: function() {
        const target = this.MAX_FUEL_MS * 0.90;
        for (let i = 0; i < this.FOCARIUS_FUEL_ORDER.length && GameState.fire.fuelMs < target; i++) {
            const itemId = this.FOCARIUS_FUEL_ORDER[i];
            const fuelAmount = this.FUEL_VALUES[itemId];
            if (!fuelAmount) continue;
            let stock = GameState.inventory[itemId] || 0;
            let usable = stock - Math.floor(stock * 0.10); // 10% rezerva skladu
            while (usable > 0 && GameState.fire.fuelMs < target && GameState.fire.fuelMs + fuelAmount <= this.MAX_FUEL_MS) {
                Game.removeItem(itemId, 1);
                GameState.fire.fuelMs += fuelAmount;
                GameState.fire.lastFuelType = itemId;
                usable--;
            }
        }
        Game.save();
    },

    dieOut: function() {
        GameState.fire.active = false;
        GameState.fire.fuelMs = 0;
        GameState.flags.fireplaceLit = false;
        GameState.flags.candleLit = false;
        GameState.flags.torchLit = false;
        GameState.torchStart = 0;
        GameState.torchItemId = null;

        if ((GameState.inventory['tinderbox'] || 0) <= 0) {
            GameState.inventory['tinderbox'] = 1;
        }

        if (typeof NotificationSystem !== 'undefined') {
            NotificationSystem.panel(t('fireplace.diedOut'), 'warning');
        }

        Game.save();
        if (typeof Game.checkEnvironment === 'function') Game.checkEnvironment();
        this.render();
    },

    // Slovní vyjádření času do vyhasnutí (palivo běží v reálném čase).
    // MAX palivo = 24h → výsledek je vždy "dnes" nebo "zítra" + denní doba.
    // Přibližná teplota — mirror stejných prahů jako barva fuel baru (50%/20%)
    _tempLabel: function(fuelMs) {
        const pct = (fuelMs / this.MAX_FUEL_MS) * 100;
        if (pct > 50) return t('fireplace.tempHigh');
        if (pct > 20) return t('fireplace.tempMedium');
        return t('fireplace.tempLow');
    },

    // Kompletní status pro kartu Oheň — teplota + čím zatopeno + kdy vyhasne
    _fullStatusText: function(fuelMs) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const parts = [this._tempLabel(fuelMs)];
        const lastFuel = GameState.fire && GameState.fire.lastFuelType;
        if (lastFuel && typeof iName === 'function') {
            parts.push((lang === 'en' ? 'last: ' : 'naposledy: ') + iName(lastFuel));
        }
        parts.push(this._wordedBurnout(fuelMs));
        return parts.join(' · ');
    },

    _wordedBurnout: function(fuelMs) {
        if (fuelMs <= 0) return t('fireplace.burnNow');
        if (fuelMs < 30 * 60 * 1000) return t('fireplace.burnSoon');

        const now = new Date();
        const burnAt = new Date(now.getTime() + fuelMs);

        const h = burnAt.getHours();
        let partKey;
        if (h >= 5 && h < 11) partKey = 'fireplace.partMorning';
        else if (h >= 11 && h < 17) partKey = 'fireplace.partAfternoon';
        else if (h >= 17 && h < 22) partKey = 'fireplace.partEvening';
        else partKey = 'fireplace.partNight';

        const sameDay = burnAt.getDate() === now.getDate()
            && burnAt.getMonth() === now.getMonth()
            && burnAt.getFullYear() === now.getFullYear();

        const tmpl = sameDay ? 'fireplace.burnToday' : 'fireplace.burnTomorrow';
        return t(tmpl).replace('{part}', t(partKey));
    },

    // Visual classification of existing root cards, without touching shared systems.
    _foculusCard: function(markup, kind, headingIcon = '') {
        if (!markup) return '';
        let h = markup.replace(/<div(?=\s)/, '<div class="foculus-card fc-' + kind + '"');
        if (headingIcon) {
            h = h.replace(/(<h4[^>]*>)([^<]*)(<\/h4>)/, (all, start, title, end) =>
                start + (title.startsWith(headingIcon + ' ') ? title.slice(headingIcon.length + 1) : title) + end);
        }
        return h;
    },

    // Native details are a view-only wrapper around the original functional cards.
    // The title is moved out of the card, not duplicated. Each panel keeps its key
    // and identity during live refreshes, so player open/closed state stays intact.
    _foculusFold: function(markup, kind, meta = '') {
        if (!markup) return '';
        const heading = markup.match(/<h4[^>]*>([\s\S]*?)<\/h4>/);
        let title = heading ? heading[1] : '';
        if (!title && kind === 'sweep') {
            const button = markup.match(/<button[^>]*>([\s\S]*?)<\/button>/);
            title = button ? button[1].replace(/^🧹\s*(?:🧹\s*)?/, '') : t('fireplace.sweepReady');
        }
        if (!title && kind === 'health') title = 'Valetudo';
        // Existing brewing/ready information remains discoverable while a menu is closed.
        // Reuse the renderer's live string rather than implementing a second timer.
        if (kind === 'tea' || kind === 'coffee') {
            const state = GameState.fire?.[kind]?.state;
            if (state === 'brewing') {
                const remaining = markup.match(/<div[^>]*font-size:0\.85rem[^>]*>([^<]+)<\/div>/);
                if (remaining) meta = remaining[1];
            } else if (state === 'ready') {
                meta = t('fireplace.' + kind + 'Drink');
            }
        }
        const content = heading ? markup.replace(heading[0], '') : markup;
        const escape = value => String(value ?? '').replace(/[&<>"']/g, ch =>
            ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
        return `<details class="foculus-fold fc-${kind}" data-fc-panel="${kind}">
            <summary class="fc-fold-summary"><span class="fc-fold-label">
                <span class="fc-fold-title">${title}</span>
                ${meta !== '' ? `<span class="fc-fold-meta">${escape(meta)}</span>` : ''}
            </span></summary>
            <div class="fc-panel-content">${content}</div>
        </details>`;
    },

    // Východní křídlo — čte existující systémy (render-only).
    // Returns [east wing, hearthside]: the calendar and the environment have their own host.
    _renderDashboard: function() {
        const ds = (typeof DecaySystem !== 'undefined') ? DecaySystem : null;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const card = `background:rgba(0,0,0,0.05);padding:16px;border-radius:10px;border-left:3px solid var(--accent-gold);margin-bottom:12px;`;
        const row = `display:flex;justify-content:space-between;margin-bottom:6px;`;
        // Samostatné panely mají stabilní klíče pro průběžnou aktualizaci.
        let h = '';

        // ── Sekce Vigor (sytost/únava/vigor + Nona + Meditace + jíst/pít) ──
        if (typeof VigorSystem !== 'undefined' && VigorSystem.renderFullDisplay) {
            h += this._foculusFold(this._foculusCard(VigorSystem.renderFullDisplay(), 'vigor', '⚡'), 'vigor',
                typeof VigorSystem.getVigorPct === 'function' ? VigorSystem.getVigorPct() + '%' : '');
        }

        // ── Sekce Valetudo (rychlý přehled aktivních neduhů, jen když nějaké jsou) ──
        const activeHealth = (GameState.health && GameState.health.active) || {};
        const healthIds = Object.keys(activeHealth);
        if (healthIds.length > 0 && typeof HealthConditionsDB !== 'undefined') {
            const icons = healthIds.map(id => (HealthConditionsDB[id] ? HealthConditionsDB[id].icon : '')).join(' ');
            h += this._foculusFold(`<div class="foculus-card fc-health" style="${card}"><div style="${row}; margin-bottom:0;">
                <span>${icons} ${lang==='en' ? `${healthIds.length} active ailment(s)` : `${healthIds.length} aktivní neduh(y)`}</span>
                <span style="opacity:0.6; font-size:0.85rem;">→ Persona</span>
            </div></div>`, 'health', healthIds.length);
        }

        // ── Sekce Stav (zápisky / groše / rank / techy / poslední kronika) ──
        let stav = `<div class="foculus-card fc-status" style="${card}"><h4 style="margin:0 0 10px 0;color:var(--ink-primary);">${t('fireplace.dashStav')}</h4>`;
        const notes = (GameState.inventory && GameState.inventory['research']) || 0;
        stav += `<div style="${row}"><span>📜 ${t('fireplace.dashNotes')}</span><strong>${notes}</strong></div>`;
        const grose = (typeof CellariumSystem !== 'undefined' && CellariumSystem.getGrose) ? CellariumSystem.getGrose() : ((GameState.treasury && GameState.treasury.grose) || 0);
        stav += `<div style="${row}"><span>🪙 ${t('fireplace.dashCoins')}</span><strong>${grose}</strong></div>`;
        if (typeof RankSystem !== 'undefined' && RankSystem.getCurrentSecularRank) {
            const rk = RankSystem.getCurrentSecularRank();
            stav += `<div style="${row}"><span>🎖️ ${t('fireplace.dashRank')}</span><strong>${rk.icon || ''} ${RankSystem.getRankNameShort(rk.id)}</strong></div>`;
        }
        const techDone = (GameState.researchedTechs || []).length;
        const techTotal = (typeof TechTree !== 'undefined') ? offeredTechCount() : 96;
        stav += `<div style="${row}"><span>🔬 ${t('fireplace.dashTech')}</span><strong>${techDone} / ${techTotal}</strong></div>`;
        const kron = (GameState.kronika && GameState.kronika.length) ? GameState.kronika[GameState.kronika.length - 1] : '';
        if (kron) {
            const kronTxt = (typeof kron === 'string') ? kron : (kron.text || kron.msg || '');
            if (kronTxt) stav += `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(197,160,89,0.2);font-size:0.78rem;opacity:0.75;"><span style="opacity:0.55;">📖 ${t('fireplace.dashKronika')}:</span> ${kronTxt}</div>`;
        }
        stav += `</div>`;
        h += this._foculusFold(stav, 'status', '📜 ' + notes + ' · ' + grose + ' g');

        // ── Sekce Čas & Kalendář (čas / datum / luna / hora + bonus) ──
        let cal = `<div class="foculus-card fc-calendar" style="${card}"><h4 style="margin:0 0 10px 0;color:var(--ink-primary);">${t('fireplace.dashTime')}</h4>`;
        if (typeof TimeSys !== 'undefined' && TimeSys.getPhase) {
            cal += `<div style="${row}"><span>🕐 ${t('fireplace.dashTimeLabel')}</span><strong>${TimeSys.getPhase()}</strong></div>`;
        }
        const now = new Date();
        if (typeof CalendarSystem !== 'undefined' && CalendarSystem.MONTHS_CS) {
            const mArr = lang === 'en' ? CalendarSystem.MONTHS_EN : CalendarSystem.MONTHS_CS;
            cal += `<div style="${row}"><span>📅 ${t('fireplace.dashDate')}</span><strong>${now.getDate()}. ${mArr[now.getMonth()]}</strong></div>`;
            if (CalendarSystem.getLunarForDay) {
                const moon = CalendarSystem.getLunarForDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
                if (moon) cal += `<div style="${row}"><span>🌙 ${t('fireplace.dashMoon')}</span><strong>${moon}</strong></div>`;
            }
        }
        if (GameState.researchedTechs && GameState.researchedTechs.includes('tech_canonical_hours')
            && typeof CanonicalHours !== 'undefined' && CanonicalHours.currentHour) {
            const ch = CanonicalHours.currentHour;
            let bonus = '';
            if (ch.buffValue && ch.buffValue > 1) bonus = ` <span style="color:var(--accent-gold);">+${Math.round((ch.buffValue - 1) * 100)}% ${ch.buff || ''}</span>`;
            cal += `<div style="${row}"><span>⛪ ${t('fireplace.dashHora')}</span><strong>${ch.icon || ''} ${ch.name || ''}${bonus}</strong></div>`;
        }
        cal += `</div>`;
        let side = this._foculusFold(cal, 'calendar', typeof TimeSys !== 'undefined' && TimeSys.getPhase ? TimeSys.getPhase() : '');

        // ── Sekce Prostředí (počasí + forecast + kočka + myši) ──
        let env = `<div class="foculus-card fc-environment" style="${card}"><h4 style="margin:0 0 10px 0;color:var(--ink-primary);">${t('fireplace.dashEnviron')}</h4>`;

        // Počasí teď
        let wtxt = t('fireplace.dashWeatherNA');
        if (typeof WeatherSystem !== 'undefined' && WeatherSystem.cache && WeatherSystem.cache.current) {
            const c = WeatherSystem.cache.current;
            wtxt = `${WeatherSystem.getWeatherEmoji(c.weather_code)} ${Math.round(c.temperature_2m)}°`;
        }
        env += `<div style="${row}"><span>🌡️ ${t('fireplace.dashWeather')}</span><strong>${wtxt}</strong></div>`;

        // Předpověď (dnes + další dny)
        if (typeof WeatherSystem !== 'undefined' && WeatherSystem.cache && WeatherSystem.cache.daily && WeatherSystem.getDailyIndex) {
            const d = WeatherSystem.cache.daily;
            const DAYS = lang === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];
            let rows = '';
            for (let off = 0; off <= 4; off++) {
                const idx = WeatherSystem.getDailyIndex(off);
                if (!d.time || idx < 0 || idx >= d.time.length || d.temperature_2m_max[idx] == null) continue;
                const dt = new Date(d.time[idx] + 'T12:00:00');
                const label = off === 0 ? (lang === 'en' ? 'Today' : 'Dnes')
                    : off === 1 ? (lang === 'en' ? 'Tomorrow' : 'Zítra')
                    : DAYS[dt.getDay()];
                const emoji = WeatherSystem.getWeatherEmoji(d.weather_code[idx]);
                const tmax = Math.round(d.temperature_2m_max[idx]);
                const tmin = Math.round(d.temperature_2m_min[idx]);
                const ps = (d.precipitation_sum && d.precipitation_sum[idx] > 0.1) ? ` 💧${d.precipitation_sum[idx].toFixed(1)}` : '';
                rows += `<div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-top:3px;"><span style="opacity:0.8;">${label}</span><span>${emoji} ${tmax}°/${tmin}°${ps}</span></div>`;
            }
            if (rows) {
                env += `<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(197,160,89,0.2);font-size:0.7rem;opacity:0.55;text-transform:uppercase;letter-spacing:0.05em;">${t('fireplace.dashForecast')}</div>`;
                env += rows;
            }
        }

        // Kočka (gate tech_cura_felium)
        if (GameState.researchedTechs && GameState.researchedTechs.includes('tech_cura_felium')) {
            const cat = GameState.cat || {};
            const title = (typeof ScriptoriumCat !== 'undefined' && ScriptoriumCat.getTitle) ? ScriptoriumCat.getTitle() : '';
            const state = (cat.satiety !== undefined && cat.satiety < 30) ? t('dvur.catHunting') : t('dvur.catFed');
            env += `<div style="${row}margin-top:8px;"><span>🐈‍⬛ ${ScriptoriumCat._catName()} <span style="opacity:0.6;">(${title})</span></span><span style="opacity:0.85;">${state}</span></div>`;
        }

        // Myši
        const miceTxt = ds ? ds.miceFuzzyShort()
            : (typeof ScriptoriumCat !== 'undefined' && ScriptoriumCat.miceFuzzy ? ScriptoriumCat.miceFuzzy() : '');
        if (miceTxt) env += `<div style="display:flex;justify-content:space-between;"><span>🐭</span><span style="opacity:0.85;">${miceTxt}</span></div>`;

        // Mouchy (monastery-decay-mrd)
        const fliesTxt = ds && ds.fliesFuzzyShort ? ds.fliesFuzzyShort() : '';
        if (fliesTxt) env += `<div style="display:flex;justify-content:space-between;"><span>🪰</span><span style="opacity:0.85;">${fliesTxt}</span></div>`;

        env += `</div>`;
        side += this._foculusFold(env, 'environment', wtxt);

        // Fireside rumours are no longer part of the dashboard — see _renderGossip()
        // (own container, rendered outside the 1 s innerHTML rebuild).
        return [h, side];
    },

    // Desktop (three bays, --fc-wide in foculus-room.css): under the hearth. Narrower: the east
    // wing, below the status. The host itself moves, so open panels stay open.
    _placeHearthside: function() {
        const side = document.getElementById('foculus-hearthside');
        const hall = side && side.closest('.foculus-hall');
        if (!hall || !hall.offsetWidth) return;
        if (!this._hallWatch) {
            this._hallWatch = new ResizeObserver(() => this._placeHearthside());
            this._hallWatch.observe(hall);
        }
        const wide = getComputedStyle(hall).getPropertyValue('--fc-wide').trim() === '1';
        const home = hall.querySelector(wide ? '.foculus-center' : '.foculus-east');
        if (side.parentElement !== home) home.appendChild(side);
    },

    // ═══ Fireside rumours (banderole) ═══════════════════════════════════════
    // Eligible entries: newest GOSSIP_WINDOW records of the Chronicon region
    // chronicle (same source as before). Null when there is nothing to show
    // (no snapshot, empty chronicle, fire out).
    _gossipEntries: function() {
        if (!GameState.fire || GameState.fire.fuelMs <= 0) return null;
        const snap = (typeof ChroniconSystem !== 'undefined') ? ChroniconSystem._snap : null;
        const chronicle = snap && Array.isArray(snap.chronicle) ? snap.chronicle : null;
        // Fire lit but no chronicle yet → [] (GossipMill may still have something to tell).
        if (!chronicle || !chronicle.length) return [];
        return chronicle.slice(-this.GOSSIP_WINDOW);
    },

    _gossipId: function(entry) {
        if (entry._mill) return entry.id;
        if (typeof ChroniconSystem !== 'undefined' && ChroniconSystem._entryId) return ChroniconSystem._entryId(entry);
        return entry.text_cs || entry.text || '';
    },

    _gossipText: function(entry) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        return (lang === 'en' ? (entry.text_en || entry.text) : (entry.text_cs || entry.text)) || '';
    },

    // GossipMill rumour (original, hearsay-delayed) or null.
    _millEntry: function(force) {
        if (typeof GossipMill === 'undefined') return null;
        if (!force && Math.random() >= this.GOSSIP_MILL_SHARE) return null;
        const m = GossipMill.next();
        return m ? { id: m.id, text_cs: m.text_cs, text_en: m.text_en, _mill: true } : null;
    },

    // Random entry that was not shown among the last GOSSIP_RECENT_KEEP picks.
    // GossipMill goes first (share GOSSIP_MILL_SHARE, always when there are no Chronicon
    // entries); returns null only when neither source has anything.
    _pickGossip: function(entries) {
        const g = this._gossip;
        const mill = this._millEntry(!entries.length);
        if (mill) return mill;
        if (!entries.length) return null;
        let pool = entries.filter(e => g.recent.indexOf(this._gossipId(e)) === -1);
        if (!pool.length) {
            const curId = g.entry ? this._gossipId(g.entry) : null;
            pool = entries.filter(e => this._gossipId(e) !== curId);
        }
        if (!pool.length) pool = entries;
        return pool[Math.floor(Math.random() * pool.length)];
    },

    _gossipBox: function() {
        const host = document.getElementById('foculus-gossip');
        return host ? host.querySelector('.gossip') : null;
    },

    _gossipMarkup: function() {
        return `<div class="gossip" data-embers="3">
            <span class="gossip-ember"></span><span class="gossip-ember"></span><span class="gossip-ember"></span>
            <div class="gossip-sway">
                <div class="gossip-paper" role="note" tabindex="0"
                    onclick="FireplaceSystem.nextGossip()"
                    onkeydown="FireplaceSystem._gossipKey(event)"
                    onpointerenter="FireplaceSystem._gossipHover(event, true)"
                    onpointerleave="FireplaceSystem._gossipHover(event, false)">
                    <div class="gossip-head">
                        <span class="gossip-title"></span>
                        <span class="gossip-hint"></span>
                        <button type="button" class="gossip-more" onclick="FireplaceSystem.toggleGossipMore(event)"></button>
                    </div>
                    <div class="gossip-body"><div class="gossip-text"></div></div>
                    <div class="gossip-timer"><i></i></div>
                </div>
                <div class="gossip-tail"></div>
            </div>
        </div>`;
    },

    _gossipApplyLabels: function(box) {
        const g = this._gossip;
        box.querySelector('.gossip-title').textContent = '🔥 ' + t('fireplace.gossipHeader');
        box.querySelector('.gossip-hint').textContent = t('fireplace.gossipHint');
        box.querySelector('.gossip-more').textContent = t(g.expanded ? 'fireplace.gossipLess' : 'fireplace.gossipMore');
    },

    // Shows "more" only when the text is actually clamped (4 lines).
    _gossipMeasure: function() {
        const box = this._gossipBox();
        if (!box || this._gossip.expanded) return;
        const el = box.querySelector('.gossip-text');
        box.classList.toggle('clamped', (el.scrollHeight - el.clientHeight) > 2);
    },

    // Writes innerHTML only when the markup actually changed. tick() calls render()
    // every second; rebuilding identical DOM drops hover, focus and text selection and
    // can swallow a click that straddles the rebuild. Any real state change still
    // produces different markup, so the DOM is rewritten exactly as before in that case.
    _setHtml: function(el, html) {
        if (el._lastHtml === html) return;
        el._lastHtml = html;
        // Only these three Foculus containers use this renderer. Reconcile native
        // details by stable key instead of replacing their state on every tick.
        const template = document.createElement('template');
        template.innerHTML = html;
        const old = new Map(Array.from(el.children).map(node => [node.dataset.fcPanel, node]));
        const next = Array.from(template.content.children);
        const wanted = new Set();
        for (let i = 0; i < next.length; i++) {
            const incoming = next[i];
            const key = incoming.dataset.fcPanel;
            const node = old.get(key) || incoming;
            if (node !== incoming) {
                for (const selector of ['.fc-fold-label', '.fc-panel-content']) {
                    const a = node.querySelector(selector);
                    const b = incoming.querySelector(selector);
                    if (a && b && a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML;
                }
            }
            wanted.add(node);
            if (el.children[i] !== node) el.insertBefore(node, el.children[i] || null);
        }
        for (const node of Array.from(el.children)) {
            if (!wanted.has(node)) node.remove();
        }
    },

    // Called from render(). Builds the markup once, then only syncs state:
    // ember count, language, visibility. Never rebuilds the text on its own.
    _renderGossip: function() {
        const host = document.getElementById('foculus-gossip');
        if (!host) return;
        const g = this._gossip;
        const entries = this._gossipEntries();
        if (!entries) {
            clearTimeout(g.timer); g.timer = null;
            host.style.display = 'none';
            return;
        }
        if (!entries.length && !g.entry && typeof GossipMill === 'undefined') {
            host.style.display = 'none';
            return;
        }
        if (!host.firstElementChild) {
            host.innerHTML = this._gossipMarkup();
            g.lang = null;
        }
        host.style.display = 'block';
        const box = host.firstElementChild;

        if (!this._gossipHooked) {
            this._gossipHooked = true;
            document.addEventListener('visibilitychange', () => FireplaceSystem._gossipRestartTimer());
            window.addEventListener('resize', () => FireplaceSystem._gossipMeasure());
        }

        // fuel level → ember count (cosmetic)
        const pct = (GameState.fire.fuelMs / this.MAX_FUEL_MS) * 100;
        const embers = String(pct > 60 ? 3 : (pct > 25 ? 2 : 1));
        if (box.dataset.embers !== embers) box.dataset.embers = embers;

        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const langChanged = g.lang !== lang;
        if (langChanged) {
            g.lang = lang;
            this._gossipApplyLabels(box);
            if (g.entry) box.querySelector('.gossip-text').textContent = this._gossipText(g.entry);
        }

        if (!g.entry) {
            const first = this._pickGossip(entries);
            if (first) this._gossipShow(first, false);
            else host.style.display = 'none';
        } else if (!g.timer && !g.paused && !g.expanded && !document.hidden) {
            this._gossipRestartTimer();
        }
        this._gossipMeasure();
    },

    // Swaps the text. animate=true → fade out/in (opacity+transform only).
    _gossipShow: function(entry, animate) {
        const g = this._gossip;
        const box = this._gossipBox();
        if (!box) return;
        const textEl = box.querySelector('.gossip-text');
        const apply = () => {
            g.entry = entry;
            g.expanded = false;
            box.classList.remove('expanded');
            g.recent.push(this._gossipId(entry));
            while (g.recent.length > this.GOSSIP_RECENT_KEEP) g.recent.shift();
            textEl.textContent = this._gossipText(entry);
            this._gossipApplyLabels(box);
            requestAnimationFrame(() => this._gossipMeasure());
        };
        const reduced = document.body.classList.contains('design-pokorna')
            || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (!animate || reduced || !g.entry) {
            apply();
            this._gossipRestartTimer();
            return;
        }
        if (g.swapping) return;
        g.swapping = true;
        textEl.classList.add('out');
        setTimeout(() => {
            apply();
            textEl.classList.remove('out');
            textEl.classList.add('in');
            requestAnimationFrame(() => requestAnimationFrame(() => {
                textEl.classList.remove('in');
                g.swapping = false;
            }));
            this._gossipRestartTimer();
        }, this.GOSSIP_SWAP_MS);
    },

    // (Re)starts the countdown to the next rumour. Paused while hovered (mouse),
    // expanded, or the tab is hidden.
    _gossipRestartTimer: function() {
        const g = this._gossip;
        clearTimeout(g.timer);
        g.timer = null;
        const box = this._gossipBox();
        if (!box) return;
        const bar = box.querySelector('.gossip-timer i');
        bar.style.transition = 'none';
        bar.style.transform = 'scaleX(1)';
        const paused = g.paused || g.expanded || document.hidden;
        box.classList.toggle('paused', paused);
        if (paused) return;
        const ms = this.GOSSIP_INTERVAL_MS;
        requestAnimationFrame(() => requestAnimationFrame(() => {
            bar.style.transition = `transform ${ms}ms linear`;
            bar.style.transform = 'scaleX(0)';
        }));
        g.timer = setTimeout(() => {
            g.timer = null;
            const b = this._gossipBox();
            const entries = this._gossipEntries();
            // Subtab hidden or fire out → skip; render() re-arms the timer when visible again.
            if (!b || !entries || b.offsetParent === null) return;
            const next = this._pickGossip(entries);
            if (next) this._gossipShow(next, true);
        }, ms);
    },

    nextGossip: function() {
        const entries = this._gossipEntries();
        if (!entries) return;
        const next = this._pickGossip(entries);
        if (next) this._gossipShow(next, true);
    },

    toggleGossipMore: function(ev) {
        if (ev) ev.stopPropagation();
        const g = this._gossip;
        const box = this._gossipBox();
        if (!box) return;
        g.expanded = !g.expanded;
        box.classList.toggle('expanded', g.expanded);
        this._gossipApplyLabels(box);
        this._gossipRestartTimer();
    },

    _gossipKey: function(ev) {
        if (ev.target !== ev.currentTarget) return; // let the "more" button handle its own keys
        if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            this.nextGossip();
        }
    },

    // Mouse hover pauses rotation. Touch is ignored on purpose — a touch tap
    // would otherwise leave the rumour paused forever (no pointerleave).
    _gossipHover: function(ev, on) {
        if (ev && ev.pointerType && ev.pointerType !== 'mouse') return;
        this._gossip.paused = on;
        this._gossipRestartTimer();
    },

    // ── Čajový rituál: stavový automat idle → brewing(43s) → ready → idle ──
    _ensureTeaState: function() {
        if (!GameState.fire) this._ensureState();
        if (!GameState.fire.tea) GameState.fire.tea = { state: 'idle', start: 0, teaId: '' };
    },

    _teaHerb: function() {
        for (const e of this.TEA_HERBS) {
            if ((GameState.inventory[e.herb] || 0) > 0) return e;
        }
        return null;
    },

    // Dokončí vaření, pokud uplynul čas. Vrací true při dokončení.
    _checkTeaDone: function() {
        if (!GameState.fire || !GameState.fire.tea) return false;
        const tea = GameState.fire.tea;
        if (tea.state === 'brewing' && (Date.now() - tea.start) >= this.TEA_BREW_MS) {
            tea.state = 'ready';            // flip PŘED addItem — addItem re-rendruje a re-entrantně volá _checkTeaDone
            Game.addItem(tea.teaId || 'herbal_tea', 1);
            Game.save();
            return true;
        }
        return false;
    },

    _ensureTeaInterval: function() {
        if (this._teaInterval) return;
        if (!GameState.fire || !GameState.fire.tea || GameState.fire.tea.state !== 'brewing') return;
        this._teaInterval = setInterval(() => {
            if (!GameState.fire || !GameState.fire.tea || GameState.fire.tea.state !== 'brewing') {
                clearInterval(this._teaInterval); this._teaInterval = null; return;
            }
            const done = this._checkTeaDone();
            this.render();
            if (done) { clearInterval(this._teaInterval); this._teaInterval = null; }
        }, 1000);
    },

    brewTea: function() {
        this._ensureState(); this._ensureTeaState();
        const tea = GameState.fire.tea;
        if (tea.state !== 'idle') return;
        if ((GameState.inventory['tea_kettle'] || 0) <= 0) { UI.notify(t('fireplace.teaNeedKettle'), true); return; }
        if (!GameState.fire.active) { UI.notify(t('fireplace.teaNeedFire'), true); return; }
        const herb = this._teaHerb();
        if (!herb) { UI.notify(t('fireplace.teaNeedHerb'), true); return; }
        if ((GameState.inventory['water'] || 0) <= 0) { UI.notify(t('fireplace.teaNeedWater'), true); return; }

        Game.removeItem(herb.herb, 1);
        Game.removeItem('water', 1);
        GameState.fire.tea = { state: 'brewing', start: Date.now(), teaId: herb.tea };
        Game.save();
        this.render();
        this._ensureTeaInterval();
    },

    drinkTea: function() {
        this._ensureTeaState();
        const tea = GameState.fire.tea;
        if (tea.state !== 'ready') return;
        const teaId = tea.teaId || 'herbal_tea';
        GameState.fire.tea = { state: 'idle', start: 0, teaId: '' };
        if ((GameState.inventory[teaId] || 0) > 0 && typeof Game.eat === 'function') {
            Game.eat(teaId); // aplikuje efekt + odebere 1 + renderAll
        } else {
            Game.save();
        }
        this.render();
    },

    // ── Dýmka (Foculus) — pack/smoke, 3 náhodné efekty, rauš max 8 min ──────
    DYMKA_MS: 8 * 60 * 1000,

    PIPE_HERETICAL_THOUGHTS: [
        { cs: "Co když je nekvašená hostie urážkou Božího stvoření? Bůh by z ní udělal spíš teplý bochník s husím sádlem a medem.", en: "What if unleavened bread insults God's creation? He'd have made a warm loaf with goose fat and honey instead." },
        { cs: "Není náš půst vlastně pohrdáním Božím štědrým darem? Není obžerství jen intenzivní formou chvály?", en: "Isn't our fasting a scorn of God's generous gift? Isn't gluttony just an intense form of praise?" },
        { cs: "Zvonili na nešpory před chvílí, nebo před staletím? Co když věčnost je tady a teď?", en: "Did the vespers bell ring moments ago, or centuries ago? What if eternity is right here, right now?" },
        { cs: "Jak může papež mít klíče od nebe, když nebe je zjevně jen stav mysli?", en: "How can the pope hold the keys to heaven, when heaven is clearly just a state of mind?" },
        { cs: "Andělé v nebi vůbec nemluví latinsky. Dorozumívají se jen čistými barvami.", en: "The angels in heaven don't speak Latin at all. They speak only in pure colour." },
        { cs: "Ten spodní tón bratra Gregora — to nezpívá on, to rezonuje samotná klenba.", en: "That low tone from Brother Gregor — it isn't him singing, it's the vault itself resonating." },
        { cs: "Bůh není stvořitel. Bůh JE to stvoření. Je všude — i v hlíně za nehty.", en: "God is not the creator. God IS the creation. He is everywhere — even in the dirt under my nails." },
        { cs: "Ta moucha nemá žádný hřích, nepotřebuje křest. Proč by měl být člověk od narození zatracen?", en: "That fly has no sin, needs no baptism. Why should man be damned from birth?" },
        { cs: "Ti chrliči v křížové chodbě se na mě dívají. Vědí, co jsem udělal.", en: "Those gargoyles in the cloister are watching me. They know what I did." },
        { cs: "Co když celý náš řád slouží Ďáblovi, aniž bychom to věděli?", en: "What if our whole order serves the Devil without knowing it?" },
        { cs: "Bůh musel stvořit pštrosa a opice — má zjevně smysl pro humor. Smát se v kostele je možná ta nejupřímnější modlitba.", en: "God must have made the ostrich and the ape — He clearly has a sense of humour. Laughing in church may be the most honest prayer." },
    ],

    PIPE_PARANOIA_FLASHES: [
        { cs: "Opat na tebe zírá skrze klíčovou dírku.", en: "The Abbot is watching you through the keyhole." },
        { cs: "Pergamen na tebe dýchá.", en: "The parchment is breathing at you." },
        { cs: "Něco se pohnulo ve stínu za regálem.", en: "Something moved in the shadow behind the shelf." },
        { cs: "Svíce mrkla — nebo jsi mrkl ty?", en: "The candle blinked — or did you?" },
        { cs: "Bratr Augustin tě sleduje z chodby. Nebo tam ani není.", en: "Brother Augustin is watching from the hallway. Or he isn't there at all." },
        { cs: "Zdálo se ti, že zvon odbil, ale ještě není čas.", en: "You could swear the bell just rang, but it isn't time yet." },
        { cs: "Kočka na tebe mluví lidskou řečí. Řekla: „Mám hlad.“", en: "The cat speaks to you in human words. She said: \"I'm hungry.\"" },
        { cs: "Zvířata na dvoře se chovají podezřele, koukají na tebe podezíravě.", en: "The animals in the yard are acting suspicious, eyeing you warily." },
        { cs: "Zahrádka roste před očima.", en: "The garden is growing right before your eyes." },
        { cs: "Kočka na tebe mluví lidskou řečí. Řekla: „Co čumíš, koukej mi dát něco k jídlu.“", en: "The cat speaks to you in human words. She said: \"What are you staring at, go get me something to eat.\"" },
        { cs: "Kočka na tebe mluví lidskou řečí. Řekla: „Proč mě nehladíš?“", en: "The cat speaks to you in human words. She said: \"Why aren't you petting me?\"" },
        { cs: "Při procházce sadem jsi měl tíživý pocit, že tě někdo sleduje.", en: "Walking through the orchard, you felt a heavy sense that someone was watching you." },
        { cs: "No teda, zakouřit si toto po pár pivech tak nevím.", en: "Well, smoking this after a few beers... you're not so sure about that." },
        { cs: "Zapomněl jsi, cos právě dělal. Možná jsi nedělal nic. Možná to bylo geniální.", en: "You forgot what you were just doing. Maybe you weren't doing anything. Maybe it was brilliant." },
        { cs: "Titivillus sedí vedle tebe a mlčky sleduje, jak dýcháš.", en: "Titivillus is sitting beside you, silently watching you breathe." },
        { cs: "Ruce se ti zdají obrovské. Kdy jsi je naposledy pořádně viděl?", en: "Your hands seem enormous. When did you last really look at them?" },
        { cs: "Latinské slovo, které píšeš celý život, najednou vypadá jako vymyšlené.", en: "The Latin word you've written your whole life suddenly looks made up." },
        { cs: "Zvon odbil poledne. Nebo večerku. Nebo obojí najednou.", en: "The bell rang for noon. Or compline. Or both at once." },
        { cs: "Hlad přišel znenadání a s mocí trojnásobnou. Kde je ten chleba?", en: "Hunger struck suddenly, threefold. Where's that bread?" },
        { cs: "Kámen ve zdi má tvář. Zírá na tebe už tři sta let.", en: "The stone in the wall has a face. It's been staring at you for three hundred years." },
        { cs: "Napadlo tě, jestli mají ryby v rybníce svého opata.", en: "You wonder if the fish in the pond have their own abbot." },
        { cs: "Bosá noha na dlažbě cítí každý kamínek zvlášť, jako by ti něco šeptal.", en: "Your bare foot on the flagstones feels every pebble separately, as if each one were whispering." },
        { cs: "Bratr Augustin řekl něco před hodinou. Pořád se tomu směješ.", en: "Brother Augustin said something an hour ago. You're still laughing about it." },
        { cs: "Kdyby ryba měla nohy, byla by žába. Zajímalo by tě, kdo o tom rozhodl.", en: "If a fish had legs, it would be a frog. You wonder who decided that." },
        { cs: "Zdálo se ti, že Giacomo stojí ve dveřích a jen se usmívá. Nic neprodává. Jen se usmívá.", en: "Giacomo seemed to be standing in the doorway, just smiling. Selling nothing. Just smiling." },
        { cs: "Svíčka hoří tak krásně. Jak dlouho už se na ni díváš?", en: "The candle burns so beautifully. How long have you been staring at it?" },
    ],

    _dymkaSlowMult: function() {
        const active = GameState.flags && GameState.flags.dymkaEffectUntil && Date.now() < GameState.flags.dymkaEffectUntil;
        return active ? 0.5 : 1;
    },

    _ensurePipeState: function() {
        this._ensureState();
        if (!GameState.fire.pipe) GameState.fire.pipe = { state: 'idle' };
    },

    packPipe: function() {
        this._ensurePipeState();
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const pipe = GameState.fire.pipe;
        if (pipe.state !== 'idle') return;
        const hasPipe = (GameState.inventory['pipe_large'] || 0) > 0 || (GameState.inventory['pipe_small'] || 0) > 0;
        if (!hasPipe) { UI.notify(lang === 'en' ? 'You need a pipe.' : 'Potřebuješ dýmku.', true); return; }
        if (!GameState.fire.active) { UI.notify(lang === 'en' ? 'The hearth must be lit.' : 'Krb musí hořet.', true); return; }
        if ((GameState.inventory['dried_cannabis'] || 0) <= 0) { UI.notify(lang === 'en' ? 'Need dried hemp.' : 'Potřebuješ sušené konopí.', true); return; }
        Game.removeItem('dried_cannabis', 1);
        pipe.state = 'packed';
        Game.save();
        this.render();
    },

    // dymka-modal-fix (7.8.2026): klik na dýmku v Zásobách/Truhle — stejné
    // akce jako karta v Ohništi, jen jako modal (mirror Game.showNetolickyModal).
    showPipeModal: function() {
        this._ensurePipeState();
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const en = lang === 'en';
        const pipe = GameState.fire.pipe;
        const effectActive = GameState.flags && GameState.flags.dymkaEffectUntil && Date.now() < GameState.flags.dymkaEffectUntil;

        let text, choices;
        if (effectActive) {
            const remainMin = Math.max(0, Math.ceil((GameState.flags.dymkaEffectUntil - Date.now()) / 60000));
            text = en
                ? `<em>Smoke still lingers. Time feels like it is dragging...</em><br><br>${remainMin} min left.`
                : `<em>Kouř ještě neopadl. Zdá se ti, že čas plyne pomaleji...</em><br><br>zbývá ${remainMin} min.`;
            choices = [{ label: en ? 'Close' : 'Zavřít', type: 'default', effect: function() {} }];
        } else if (pipe.state === 'packed') {
            text = en ? 'The pipe is packed and ready.' : 'Dýmka je napěchovaná a připravená.';
            choices = [
                { label: '💨 ' + (en ? 'Smoke' : 'Vykouřit'), type: 'primary', effect: function() { FireplaceSystem.smokePipe(); } },
                { label: en ? 'Close' : 'Zavřít', type: 'default', effect: function() {} }
            ];
        } else {
            const hasDried = (GameState.inventory['dried_cannabis'] || 0) > 0;
            const fireOk = !!GameState.fire.active;
            const can = hasDried && fireOk;
            let hint = '';
            if (!fireOk) hint = en ? 'The hearth must be lit.' : 'Krb musí hořet.';
            else if (!hasDried) hint = en ? 'Need dried hemp.' : 'Potřeba sušené konopí.';
            text = en
                ? `An empty pipe, waiting to be packed.${hint ? '<br><br><small>' + hint + '</small>' : ''}`
                : `Prázdná dýmka, čeká na napěchování.${hint ? '<br><br><small>' + hint + '</small>' : ''}`;
            choices = can
                ? [
                    { label: '🌿 ' + (en ? 'Pack pipe' : 'Napěchovat dýmku'), type: 'primary', effect: function() { FireplaceSystem.packPipe(); } },
                    { label: en ? 'Close' : 'Zavřít', type: 'default', effect: function() {} }
                  ]
                : [{ label: en ? 'Close' : 'Zavřít', type: 'default', effect: function() {} }];
        }

        NotificationSystem.modal({ icon: '🪈', title: en ? 'Pipe' : 'Dýmka', text: text, choices: choices });
    },

    smokePipe: function() {
        this._ensurePipeState();
        const pipe = GameState.fire.pipe;
        if (pipe.state !== 'packed') return;
        pipe.state = 'idle';

        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const roll = Math.floor(Math.random() * 3);
        if (!GameState.flags) GameState.flags = {};
        GameState.flags.dymkaEffectUntil = Date.now() + this.DYMKA_MS;
        HouseVoices.deed('pipe');

        // Kosmetická vrstva (nezávislá na tom, který ze 3 efektů padl) —
        // zpomalení: toast + Zprávy z kláštera hned; paranoia: 1 náhodná
        // linka v polovině okna.
        UI.notifyPanel(lang === 'en'
            ? '⏳ Time feels like it is dragging...'
            : '⏳ Zdá se ti, že čas plyne pomaleji...', 'system');
        setTimeout(() => {
            if (!(GameState.flags && GameState.flags.dymkaEffectUntil && Date.now() < GameState.flags.dymkaEffectUntil)) return;
            const flash = this.PIPE_PARANOIA_FLASHES[Math.floor(Math.random() * this.PIPE_PARANOIA_FLASHES.length)];
            UI.notifyPanel('👁️ ' + (lang === 'en' ? flash.en : flash.cs), 'system');
        }, Math.round(this.DYMKA_MS * (0.25 + Math.random() * 0.25)));

        if (roll === 0) {
            // Flow state — Vigor/craft bonus (viz core/game.js craft_speed hook), jednorázový hlad
            GameState.flags.dymkaEffectType = 'flow';
            GameState.satiety = Math.max(0, (GameState.satiety || 0) - 15);
            UI.notifyPanel(lang === 'en'
                ? '🌀 Flow state — the words come easy, but the munchies hit hard.'
                : '🌀 Stav toku — psaní jde snadno, ale hlad udeřil tvrdě.', 'system');
        } else if (roll === 1) {
            // Pain relief — okamžité vyléčení, pokud je co
            GameState.flags.dymkaEffectType = 'pain';
            const targets = ['writers_cramp', 'cold', 'rheumatism'];
            let cured = null;
            for (const id of targets) {
                if (typeof HealthSystem !== 'undefined' && HealthSystem.isActive(id)) {
                    HealthSystem.removeCondition(id, true);
                    cured = id;
                    break;
                }
            }
            UI.notifyPanel(cured
                ? (lang === 'en' ? '💨 The ache melts away.' : '💨 Bolest odplouvá pryč.')
                : (lang === 'en' ? '💨 A calm settles over you — nothing to heal today.' : '💨 Zahalí tě klid — dnes není co léčit.'), 'system');
        } else {
            // Kacířské vize — cena Zbožnost, žádná surovina, jen myšlenka
            GameState.flags.dymkaEffectType = 'vision';
            if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addZboznost) PersonaSystem.addZboznost(-8);
            const thought = this.PIPE_HERETICAL_THOUGHTS[Math.floor(Math.random() * this.PIPE_HERETICAL_THOUGHTS.length)];
            UI.notifyPanel('🌀 ' + (lang === 'en' ? thought.en : thought.cs), 'system');
        }

        // dymka-templum-mrd (9.8.2026) — opat si všimne, JEN když je fyzicky
        // přítomen v klášteře (AbbotSystem.LOCATIONS), 40% šance. Okamžitá
        // reakce (ne čekat na periodický tick — "nemůže čekat týden, má
        // přece holubník"), penalizace Zbožnost i abbotFavor napřímo,
        // 3. varování NEBO propad pod podlahu = okamžité pozastavení Templum.
        const _abbotHere = (GameState.abbotLocation || 'present') === 'present';
        if (_abbotHere && Math.random() < 0.4 && typeof TemplumSystem !== 'undefined' && !TemplumSystem.isSuspended()) {
            if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addZboznost) PersonaSystem.addZboznost(-12);
            if (!GameState.secrets) GameState.secrets = {};
            GameState.secrets.abbotFavor = (GameState.secrets.abbotFavor || 0) - 5;
            if (!GameState.templumWarnings) GameState.templumWarnings = 0;
            GameState.templumWarnings += 1;

            const zboznNow = (GameState.persona && GameState.persona.zboznost) || 0;
            const warnCount = GameState.templumWarnings;
            const hitFloor = zboznNow < TemplumSystem.SUSPENSION_ZBOZNOST_FLOOR;
            const hitLimit = warnCount >= TemplumSystem.SUSPENSION_WARNING_LIMIT;

            if (hitFloor || hitLimit) {
                GameState.templumSuspended = true;
                if (GameState.templum) GameState.templum.uninterruptedWeeks = 0;
                this._sendAbbotSmokeWarning(warnCount, true, lang);
            } else {
                this._sendAbbotSmokeWarning(warnCount, false, lang);
            }
        }

        Game.save();
        this.render();
    },

    // dymka-templum-mrd (9.8.2026), revize "žádný holub" — opat je FYZICKY
    // přítomen, takže žádná pigeon-fikce: dopis jde přímo do Porty,
    // podepsaný živým jménem opata (AbbotSystem.CURRENT.name — přežije
    // budoucí výměnu opata, viz abbot-lineage-mrd). Pokud hráč ještě nemá
    // Portu odemčenou (GameState.flags.porta_active), spadne to zpátky na
    // obyčejnou notifikaci — jinak by dopis zmizel v datech beze stopy,
    // Porta tab před odemčením v navigaci vůbec neexistuje.
    _sendAbbotSmokeWarning: function(warnCount, isSuspension, lang) {
        const abbotName = (typeof AbbotSystem !== 'undefined' && AbbotSystem.CURRENT && AbbotSystem.CURRENT.name)
            || (lang === 'en' ? 'The Abbot' : 'Opat');

        const TEXTS = {
            1: {
                cs: `Bratře, přistihl jsem tě s dýmkou v hodinách, kdy má vonět jen kadidlo. Netrestám — jen připomínám: dým ať zůstane u ohniště, ne u tvé práce. — ${abbotName}`,
                en: `Brother, I caught you with your pipe at an hour that should smell of incense alone. I do not punish — only remind: let the smoke stay by the hearth, not by your work. — ${abbotName}`
            },
            2: {
                cs: `Podruhé, bratře. Dým z tvé dýmky mě už zdaleka nemine — a moje trpělivost houstne stejně pomalu. Příště se neomezím na slovo. — ${abbotName}`,
                en: `A second time, brother. The smoke of your pipe no longer escapes me from afar — and my patience thickens just as slowly as it does. Next time, words will not be enough. — ${abbotName}`
            },
            suspension: {
                cs: `Řekl jsem to už dvakrát. Dnes jsem to viděl na vlastní oči potřetí — kostel je ti do odvolání uzavřen. Vrať se, až tvé pokání bude vidět, ne jen slyšet. — ${abbotName}`,
                en: `I said it twice already. Today I saw it with my own eyes a third time — the church is closed to you until further notice. Return when your penance can be seen, not merely heard. — ${abbotName}`
            }
        };
        const key = isSuspension ? 'suspension' : (warnCount >= 2 ? 2 : 1);
        const body = TEXTS[key];
        const titleCs = isSuspension ? 'Kostel uzavřen' : `Varování ${warnCount}/${TemplumSystem.SUSPENSION_WARNING_LIMIT}`;
        const titleEn = isSuspension ? 'Church Closed' : `Warning ${warnCount}/${TemplumSystem.SUSPENSION_WARNING_LIMIT}`;

        const portaReady = GameState.flags && GameState.flags.porta_active && typeof PortaSystem !== 'undefined';
        if (portaReady) {
            PortaSystem._ensureState();
            const letterId = 'abbot_smoke_' + (isSuspension ? 'susp' : warnCount) + '_' + Date.now();
            GameState.letters.dynamic.push({
                id: letterId,
                sender_cs: 'Opat ' + abbotName, sender_en: 'Abbot ' + abbotName,
                seal: 'abbot',
                title_cs: titleCs, title_en: titleEn,
                text_cs: body.cs, text_en: body.en,
                choices: [{
                    label_cs: '📜 Vzít na vědomí', label_en: '📜 Take note',
                    effect: function() {},
                    notify_cs: '', notify_en: ''
                }]
            });
            GameState.letters.firstSeen[letterId] = Date.now();
            NotificationSystem.panel(lang === 'en'
                ? '✉️ A note has arrived from the Abbot.'
                : '✉️ Dorazil vzkaz od opata.', 'porta');
        } else {
            NotificationSystem.panel(lang === 'en' ? '✉️ ' + body.en : '✉️ ' + body.cs, 'warning');
        }
    },

    _renderPipe: function() {
        const hasAnyPipe = (GameState.inventory['pipe_large'] || 0) > 0 || (GameState.inventory['pipe_small'] || 0) > 0;
        if (!hasAnyPipe) return '';
        this._ensurePipeState();
        const pipe = GameState.fire.pipe;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const card = `background:rgba(0,0,0,0.05);padding:14px;border-radius:10px;border-left:3px solid var(--accent-gold);margin-bottom:12px;`;
        let h = `<div style="${card}"><h4 style="margin:0 0 10px 0;color:var(--ink-primary);">🪈 ${lang === 'en' ? 'Pipe' : 'Dýmka'}</h4>`;

        const btn = (label, onclick, disabled) =>
            `<button onclick="${onclick}" ${disabled ? 'disabled' : ''} style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--accent-gold);background:${disabled ? 'rgba(197,160,89,0.07)' : 'rgba(197,160,89,0.15)'};color:var(--accent-gold);cursor:${disabled ? 'default' : 'pointer'};font-size:0.85rem;opacity:${disabled ? '0.5' : '1'};">${label}</button>`;

        const effectActive = GameState.flags && GameState.flags.dymkaEffectUntil && Date.now() < GameState.flags.dymkaEffectUntil;
        if (effectActive) {
            const remainMin = Math.max(0, Math.ceil((GameState.flags.dymkaEffectUntil - Date.now()) / 60000));
            h += `<div style="text-align:center;font-size:1.8rem;">💨</div>`;
            h += `<div style="text-align:center;font-size:0.85rem;color:var(--accent-gold);margin-top:4px;">${lang === 'en' ? remainMin + ' min left' : 'zbývá ' + remainMin + ' min'}</div>`;
            h += `<div style="text-align:center;font-size:0.72rem;opacity:0.6;margin-top:4px;font-style:italic;">${lang === 'en' ? 'It seems to you... time is dragging.' : 'Zdá se ti... že čas plyne pomaleji.'}</div>`;
        } else if (pipe.state === 'packed') {
            h += btn('💨 ' + (lang === 'en' ? 'Smoke' : 'Vykouřit'), 'FireplaceSystem.smokePipe()', false);
        } else {
            const hasDried = (GameState.inventory['dried_cannabis'] || 0) > 0;
            const fireOk = !!GameState.fire.active;
            const can = hasDried && fireOk;
            h += btn('🌿 ' + (lang === 'en' ? 'Pack pipe' : 'Napěchovat dýmku'), 'FireplaceSystem.packPipe()', !can);
            let hint = '';
            if (!fireOk) hint = lang === 'en' ? 'Hearth must be lit' : 'Krb musí hořet';
            else if (!hasDried) hint = lang === 'en' ? 'Need dried hemp' : 'Potřeba sušené konopí';
            if (hint) h += `<div style="font-size:0.72rem;opacity:0.55;margin-top:6px;text-align:center;">${hint}</div>`;
        }
        h += `</div>`;
        return h;
    },

    // ── Kávovinový rituál: stavový automat idle → brewing(43s) → ready → idle ──
    _ensureCoffeeState: function() {
        if (!GameState.fire) this._ensureState();
        if (!GameState.fire.coffee) GameState.fire.coffee = { state: 'idle', start: 0, teaId: '' };
    },

    _coffeeHerb: function() {
        for (const e of this.COFFEE_HERBS) {
            if ((GameState.inventory[e.herb] || 0) > 0) return e;
        }
        return null;
    },

    // Dokončí vaření, pokud uplynul čas. Vrací true při dokončení.
    _checkCoffeeDone: function() {
        if (!GameState.fire || !GameState.fire.coffee) return false;
        const coffee = GameState.fire.coffee;
        if (coffee.state === 'brewing' && (Date.now() - coffee.start) >= this.COFFEE_BREW_MS) {
            coffee.state = 'ready';          // flip PŘED addItem — addItem re-rendruje a re-entrantně volá _checkCoffeeDone
            Game.addItem(coffee.teaId || 'acorn_brew', 1);
            Game.save();
            return true;
        }
        return false;
    },

    _ensureCoffeeInterval: function() {
        if (this._coffeeInterval) return;
        if (!GameState.fire || !GameState.fire.coffee || GameState.fire.coffee.state !== 'brewing') return;
        this._coffeeInterval = setInterval(() => {
            if (!GameState.fire || !GameState.fire.coffee || GameState.fire.coffee.state !== 'brewing') {
                clearInterval(this._coffeeInterval); this._coffeeInterval = null; return;
            }
            const done = this._checkCoffeeDone();
            this.render();
            if (done) { clearInterval(this._coffeeInterval); this._coffeeInterval = null; }
        }, 1000);
    },

    brewCoffee: function() {
        this._ensureState(); this._ensureCoffeeState();
        const coffee = GameState.fire.coffee;
        if (coffee.state !== 'idle') return;
        if ((GameState.inventory['tea_kettle'] || 0) <= 0) { UI.notify(t('fireplace.coffeeNeedKettle'), true); return; }
        if (!GameState.fire.active) { UI.notify(t('fireplace.coffeeNeedFire'), true); return; }
        const herb = this._coffeeHerb();
        if (!herb) { UI.notify(t('fireplace.coffeeNeedHerb'), true); return; }
        if ((GameState.inventory['water'] || 0) <= 0) { UI.notify(t('fireplace.coffeeNeedWater'), true); return; }

        Game.removeItem(herb.herb, 1);
        Game.removeItem('water', 1);
        GameState.fire.coffee = { state: 'brewing', start: Date.now(), teaId: herb.tea };
        Game.save();
        this.render();
        this._ensureCoffeeInterval();
    },

    drinkCoffee: function() {
        this._ensureCoffeeState();
        const coffee = GameState.fire.coffee;
        if (coffee.state !== 'ready') return;
        const teaId = coffee.teaId || 'acorn_brew';
        GameState.fire.coffee = { state: 'idle', start: 0, teaId: '' };
        if ((GameState.inventory[teaId] || 0) > 0 && typeof Game.eat === 'function') {
            Game.eat(teaId); // aplikuje efekt + odebere 1 + renderAll
        } else {
            Game.save();
        }
        this.render();
    },

    _renderTea: function() {
        this._ensureTeaState();
        const tea = GameState.fire.tea;
        const card = `background:rgba(0,0,0,0.05);padding:14px;border-radius:10px;border-left:3px solid var(--accent-gold);margin-bottom:12px;`;
        let h = `<div style="${card}"><h4 style="margin:0 0 10px 0;color:var(--ink-primary);">🍵 ${t('fireplace.teaTitle')}</h4>`;

        if ((GameState.inventory['tea_kettle'] || 0) <= 0) {
            h += `<div style="font-size:0.8rem;opacity:0.6;">🫖 ${t('fireplace.teaNeedKettle')}</div></div>`;
            return h;
        }

        const btn = (label, onclick, disabled) =>
            `<button onclick="${onclick}" ${disabled ? 'disabled' : ''} style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--accent-gold);background:${disabled ? 'rgba(197,160,89,0.07)' : 'rgba(197,160,89,0.15)'};color:var(--accent-gold);cursor:${disabled ? 'default' : 'pointer'};font-size:0.85rem;opacity:${disabled ? '0.5' : '1'};">${label}</button>`;

        if (tea.state === 'brewing') {
            const elapsed = (Date.now() - tea.start) * this._dymkaSlowMult();
            const remain = Math.max(0, Math.ceil((this.TEA_BREW_MS - elapsed) / 1000));
            h += `<div style="text-align:center;font-size:1.8rem;">♨️</div>`;
            h += `<div style="text-align:center;font-size:0.85rem;color:var(--accent-gold);margin-top:4px;">${t('fireplace.teaBrewing').replace('{s}', remain)}</div>`;
        } else if (tea.state === 'ready') {
            h += btn('🍵 ' + t('fireplace.teaDrink'), 'FireplaceSystem.drinkTea()', false);
        } else {
            const fireOk = !!GameState.fire.active;
            const herb = this._teaHerb();
            const water = (GameState.inventory['water'] || 0) > 0;
            let hint = '';
            if (!fireOk) hint = t('fireplace.teaNeedFire');
            else if (!herb) hint = t('fireplace.teaNeedHerb');
            else if (!water) hint = t('fireplace.teaNeedWater');
            const can = fireOk && herb && water;
            h += btn('🫖 ' + t('fireplace.teaBrew'), 'FireplaceSystem.brewTea()', !can);
            if (hint) h += `<div style="font-size:0.72rem;opacity:0.55;margin-top:6px;text-align:center;">${hint}</div>`;
        }

        h += `</div>`;
        return h;
    },

    _renderCoffee: function() {
        this._ensureCoffeeState();
        const coffee = GameState.fire.coffee;
        const card = `background:rgba(0,0,0,0.05);padding:14px;border-radius:10px;border-left:3px solid var(--accent-gold);margin-bottom:12px;`;
        let h = `<div style="${card}"><h4 style="margin:0 0 10px 0;color:var(--ink-primary);">☕ ${t('fireplace.coffeeTitle')}</h4>`;

        if ((GameState.inventory['tea_kettle'] || 0) <= 0) {
            h += `<div style="font-size:0.8rem;opacity:0.6;">🫖 ${t('fireplace.coffeeNeedKettle')}</div></div>`;
            return h;
        }

        const btn = (label, onclick, disabled) =>
            `<button onclick="${onclick}" ${disabled ? 'disabled' : ''} style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--accent-gold);background:${disabled ? 'rgba(197,160,89,0.07)' : 'rgba(197,160,89,0.15)'};color:var(--accent-gold);cursor:${disabled ? 'default' : 'pointer'};font-size:0.85rem;opacity:${disabled ? '0.5' : '1'};">${label}</button>`;

        if (coffee.state === 'brewing') {
            const elapsed = (Date.now() - coffee.start) * this._dymkaSlowMult();
            const remain = Math.max(0, Math.ceil((this.COFFEE_BREW_MS - elapsed) / 1000));
            h += `<div style="text-align:center;font-size:1.8rem;">♨️</div>`;
            h += `<div style="text-align:center;font-size:0.85rem;color:var(--accent-gold);margin-top:4px;">${t('fireplace.coffeeBrewing').replace('{s}', remain)}</div>`;
        } else if (coffee.state === 'ready') {
            h += btn('☕ ' + t('fireplace.coffeeDrink'), 'FireplaceSystem.drinkCoffee()', false);
        } else {
            const fireOk = !!GameState.fire.active;
            const herb = this._coffeeHerb();
            const water = (GameState.inventory['water'] || 0) > 0;
            let hint = '';
            if (!fireOk) hint = t('fireplace.coffeeNeedFire');
            else if (!herb) hint = t('fireplace.coffeeNeedHerb');
            else if (!water) hint = t('fireplace.coffeeNeedWater');
            const can = fireOk && herb && water;
            h += btn('🫖 ' + t('fireplace.coffeeBrew'), 'FireplaceSystem.brewCoffee()', !can);
            if (hint) h += `<div style="font-size:0.72rem;opacity:0.55;margin-top:6px;text-align:center;">${hint}</div>`;
        }

        h += `</div>`;
        return h;
    },

    // ── Sweep / Vymést — 1×/24h po prvním zapálení ──────────────────────────
    SWEEP_MS: 24 * 60 * 60 * 1000,
    SWEEP_ASH: 4,

    sweepAsh: function() {
        this._ensureState();
        const fire = GameState.fire;
        const now = Date.now();
        if (!fire.lastSweep && !fire.active && fire.fuelMs === 0) {
            UI.notify(t('fireplace.sweepNeedFire'), true); return;
        }
        if ((now - (fire.lastSweep || 0)) < this.SWEEP_MS) {
            UI.notify(t('fireplace.sweepCooldown'), true); return;
        }
        fire.lastSweep = now;
        Game.addItem('ash', this.SWEEP_ASH);
        Game.addItem('carbon_black', 4);
        Game.save();
        this.render();
        UI.notify(t('fireplace.sweepDone').replace('{n}', this.SWEEP_ASH));
    },

    _renderSweep: function() {
        this._ensureState();
        const fire = GameState.fire;
        const now = Date.now();
        const sinceLastSweep = now - (fire.lastSweep || 0);
        const ready = sinceLastSweep >= this.SWEEP_MS;
        const card = `background:rgba(0,0,0,0.05);padding:14px;border-radius:10px;border-left:3px solid var(--accent-gold);margin-bottom:12px;`;
        let h = `<div style="${card}">`;
        if (ready) {
            h += `<button onclick="FireplaceSystem.sweepAsh()" style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--accent-gold);background:rgba(197,160,89,0.15);color:var(--accent-gold);cursor:pointer;font-size:0.85rem;">🧹 ${t('fireplace.sweepReady')}</button>`;
        } else {
            const remainH = Math.ceil((this.SWEEP_MS - sinceLastSweep) / 3600000);
            h += `<button disabled style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--accent-gold);background:rgba(197,160,89,0.07);color:var(--accent-gold);cursor:default;font-size:0.85rem;opacity:0.5;">🧹 ${t('fireplace.sweepWait').replace('{h}', remainH)}</button>`;
        }
        h += `</div>`;
        return h;
    },

    // Volá se z Game.checkEnvironment() — synchronizuje stav po ignite/dieOut
    render: function() {
        this._ensureState();

        const panel = document.getElementById('fireplace-fuel-panel');
        if (!panel) return; // Foculus subtab není v DOM (jiný subtab aktivní) — nic k vykreslení

        const lockedView = document.getElementById('foculus-locked');
        const unlockedView = document.getElementById('foculus-unlocked');

        const isFireActive = !!(GameState.fire && GameState.fire.active) || !!(GameState.flags && GameState.flags.fireplaceLit);
        const hasTech = this.hasMeteorologica();

        if (!isFireActive && !hasTech) {
            if (lockedView) lockedView.style.display = 'block';
            if (unlockedView) unlockedView.style.display = 'none';
            return;
        }

        if (lockedView) lockedView.style.display = 'none';
        if (unlockedView) unlockedView.style.display = 'block';

        const visualFoculus = document.getElementById('fireplace-visual-foculus');
        if (visualFoculus) {
            FireAnimationSystem.render('fireplace-visual-foculus', GameState.fire.fuelMs, this.MAX_FUEL_MS, GameState.fire.active);
        }

        if (typeof ScriptoriumCat !== 'undefined' && ScriptoriumCat.renderFoculusVisit) {
            ScriptoriumCat.renderFoculusVisit();
        }

        // Universal room skin; the fixed mantel candle is independent of portable lights.
        FoculusScene.render();

        const btnStick = document.getElementById('btn-fuel-stick');
        const btnLog = document.getElementById('btn-fuel-log');
        const bar = document.getElementById('fireplace-fuel-bar');
        const timeText = document.getElementById('fireplace-time-left');
        const statusText = document.getElementById('fireplace-status-text');

        if (!bar || !timeText) return;

        if (GameState.fire.active) {
            panel.style.display = 'block';
            if (statusText) statusText.textContent = t('fireplace.lit');

            let pct = (GameState.fire.fuelMs / this.MAX_FUEL_MS) * 100;
            if (pct > 100) pct = 100;
            if (pct < 0) pct = 0;
            bar.style.width = pct + '%';

            if (pct > 50) bar.style.backgroundColor = '#4ade80';
            else if (pct > 20) bar.style.backgroundColor = '#ffbd40';
            else bar.style.backgroundColor = '#ef4444';

            timeText.textContent = this._wordedBurnout(GameState.fire.fuelMs);
            timeText.title = `${Math.floor(GameState.fire.fuelMs / 3600000)}h ${Math.floor((GameState.fire.fuelMs % 3600000) / 60000)}m`;

            // fireplace-tier2-layout-mrd (10.8.2026): teplota + čím naposledy
            // zatopeno, do sloupcového layoutu vedle animace.
            const tempFuelLine = document.getElementById('fireplace-temp-fuel-line');
            if (tempFuelLine) {
                const lang = (GameState.settings && GameState.settings.language) || 'cs';
                const lastFuel = GameState.fire.lastFuelType;
                let line = this._tempLabel(GameState.fire.fuelMs);
                if (lastFuel && typeof iName === 'function') {
                    line += ' · ' + (lang === 'en' ? 'last: ' : 'naposledy: ') + iName(lastFuel);
                }
                tempFuelLine.textContent = line;
            }

            // fireplace-tier2-mrd (9.8.2026): stejný status i na kartě
            // Oheň/dlaždici v Pracovně (#fireplace-desc), ne jen tady v
            // Foculu — mirror, ať se to hýbe live s každým tickem.
            const fpDescLive = document.getElementById('fireplace-desc');
            if (fpDescLive) fpDescLive.innerText = this._fullStatusText(GameState.fire.fuelMs);

            const hasStick = (GameState.inventory['stick'] || 0) > 0;
            const hasLog = (GameState.inventory['log'] || 0) > 0;
            const hasCharcoal = (GameState.inventory['charcoal'] || 0) > 0;
            const hasWood = (GameState.inventory['wood'] || 0) > 0;
            const canFitStick = (GameState.fire.fuelMs + this.FUEL_VALUES['stick']) <= this.MAX_FUEL_MS;
            const canFitLog = (GameState.fire.fuelMs + this.FUEL_VALUES['log']) <= this.MAX_FUEL_MS;
            const canFitCharcoal = (GameState.fire.fuelMs + this.FUEL_VALUES['charcoal']) <= this.MAX_FUEL_MS;
            const canFitWood = (GameState.fire.fuelMs + this.FUEL_VALUES['wood']) <= this.MAX_FUEL_MS;

            if (btnStick) {
                btnStick.disabled = !hasStick || !canFitStick;
                btnStick.style.opacity = (!hasStick || !canFitStick) ? '0.5' : '1';
                const sQty = GameState.inventory['stick'] || 0;
                btnStick.textContent = `+\u00A0${iName('stick')} (${sQty})`;
            }
            if (btnLog) {
                btnLog.disabled = !hasLog || !canFitLog;
                btnLog.style.opacity = (!hasLog || !canFitLog) ? '0.5' : '1';
                const lQty = GameState.inventory['log'] || 0;
                btnLog.textContent = `+\u00A0${iName('log')} (${lQty})`;
            }
            const btnCharcoal = document.getElementById('btn-fuel-charcoal');
            if (btnCharcoal) {
                btnCharcoal.disabled = !hasCharcoal || !canFitCharcoal;
                btnCharcoal.style.opacity = (!hasCharcoal || !canFitCharcoal) ? '0.5' : '1';
                const cQty = GameState.inventory['charcoal'] || 0;
                btnCharcoal.textContent = `+\u00A0${iName('charcoal')} (${cQty})`;
            }
            const btnWood = document.getElementById('btn-fuel-wood');
            if (btnWood) {
                btnWood.disabled = !hasWood || !canFitWood;
                btnWood.style.opacity = (!hasWood || !canFitWood) ? '0.5' : '1';
                const wQty = GameState.inventory['wood'] || 0;
                btnWood.textContent = `+\u00A0${iName('wood')} (${wQty})`;
            }
        } else {
            panel.style.display = 'block';
            if (statusText) statusText.textContent = t('fireplace.diedOutShort');
            bar.style.width = '0%';
            timeText.textContent = '';
            if (btnStick) { btnStick.disabled = true; btnStick.style.opacity = '0.5'; btnStick.textContent = `+ ${iName('stick')}`; }
            if (btnLog) { btnLog.disabled = true; btnLog.style.opacity = '0.5'; btnLog.textContent = `+ ${iName('log')}`; }
        }

        const techNotice = document.getElementById('foculus-tech-locked');
        const dash = document.getElementById('foculus-dashboard');
        const hearthside = document.getElementById('foculus-hearthside');
        const teaEl = document.getElementById('foculus-tea');
        const incenseFold = document.getElementById('foculus-incense-fold');

        if (hasTech) {
            if (techNotice) techNotice.style.display = 'none';
            if (dash) {
                const [wing, side] = this._renderDashboard();
                this._setHtml(dash, wing);
                this._setHtml(hearthside, side);
                dash.style.display = hearthside.style.display = ''; // presentation is scoped to the CSS
                this._placeHearthside();
            }
            if (teaEl) {
                this._ensureTeaState();
                this._checkTeaDone();
                this._ensureCoffeeState();
                this._checkCoffeeDone();
                this._setHtml(teaEl, this._foculusFold(this._foculusCard(this._renderTea(), 'tea', '🍵'), 'tea')
                    + this._foculusFold(this._foculusCard(this._renderCoffee(), 'coffee', '☕'), 'coffee')
                    + this._foculusFold(this._foculusCard(this._renderSweep(), 'sweep'), 'sweep')
                    + this._foculusFold(this._foculusCard(typeof DryingSystem !== 'undefined' ? DryingSystem.renderFoculus() : '', 'drying', '🌿'), 'drying')
                    + this._foculusFold(this._foculusCard(this._renderPipe(), 'pipe', '🪈'), 'pipe'));
                teaEl.style.display = 'block';
                this._ensureTeaInterval();
                this._ensureCoffeeInterval();
            }
            if (incenseFold) incenseFold.hidden = typeof IncenseSystem === 'undefined';
            if (typeof IncenseSystem !== 'undefined') IncenseSystem.render();
            const incenseMeta = document.getElementById('foculus-incense-meta');
            if (incenseMeta) {
                const remain = Math.ceil(Number(GameState.incense?.timerRemaining) || 0);
                const label = remain > 0 ? remain + ' s' : '';
                if (incenseMeta.textContent !== label) incenseMeta.textContent = label;
                incenseMeta.hidden = remain <= 0;
            }
            this._renderGossip();
        } else {
            if (techNotice) techNotice.style.display = 'block';
            if (dash) dash.style.display = hearthside.style.display = 'none';
            if (teaEl) teaEl.style.display = 'none';
            const gossipHost = document.getElementById('foculus-gossip');
            if (gossipHost) gossipHost.style.display = 'none';
            if (incenseFold) incenseFold.hidden = true;
            const incenseEl = document.getElementById('incense-panel');
            if (incenseEl) incenseEl.style.display = 'none';
        }
    }
};
// ── FoculusScene v1.3 ──────────────────────────────────────────────────────
// Scene renders existing state; the only new action explicitly consumes a
// candle in a separate fixed mantel slot. Timestamp-based burn uses no
// background game timer. Visual refresh stops when the scene is not visible.
const FoculusScene = {
    _timer: null,
    CANDLE_IDS: ['candle', 'candle_tallow', 'candle_wax'],

    _clamp: function(n, lo, hi) { return Math.min(hi, Math.max(lo, Number(n) || 0)); },
    _en: function() { return GameState.settings?.language === 'en'; },
    _text: function(cs, en) { return this._en() ? en : cs; },
    _el: function(id) { return document.getElementById(id); },

    _phase: function(hour) {
        // Match TimeSys cosmetic day periods (local time, not mechanical gameHour).
        return hour >= 5 && hour < 7 ? 'dawn' : hour >= 7 && hour < 18 ? 'day'
            : hour >= 18 && hour < 22 ? 'evening' : 'night';
    },
    _weather: function(code) {
        // The game's existing Open-Meteo cache is the sole source of truth.
        // Never invent sunny weather when the cache is absent.
        if (code === null || code === undefined || !Number.isFinite(Number(code))) return 'unknown';
        code = Number(code);
        if ([95, 96, 99].includes(code)) return 'storm';
        if ([45, 48].includes(code)) return 'fog';
        if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
        if ([51, 53, 55, 56, 57].includes(code)) return 'drizzle';
        if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
        if ([1, 2, 3].includes(code)) return 'cloud';
        return code === 0 ? 'clear' : 'unknown';
    },

    // Mirror ScavengeManager's displayed condition, not a second burn engine.
    // TimeSys controls whether a light is actually extinguished.
    _light: function(now) {
        const flags = GameState.flags || {};
        const kind = flags.candleLit ? 'candle' : flags.torchLit ? 'torch' : null;
        if (!kind) return null;
        const id = kind === 'candle' ? (GameState.candleItemId || 'candle') : (GameState.torchItemId || 'primitive_torch');
        const item = typeof ItemsDB !== 'undefined' ? ItemsDB[id] : null;
        const fallback = kind === 'candle' ? ((typeof CONFIG !== 'undefined' && CONFIG.CANDLE_DURATION) || 86400000) : 3600000;
        const duration = kind === 'candle' && !GameState.candleItemId ? fallback
            : item && item.lightHours > 0 ? item.lightHours * 3600000 : fallback;
        const start = kind === 'candle' ? GameState.candleStart : GameState.torchStart;
        const pct = 1 - this._clamp((now - (Number(start) || 0)) / duration, 0, 1);
        const tier = pct > .66 ? 'fresh' : pct > .25 ? 'steady' : 'low';
        const key = kind === 'candle' ? 'light.candleDescs.' + tier : 'light.torchDescs.' + id + '.' + tier;
        const translated = typeof t === 'function' ? t(key) : '';
        const name = item ? (this._en() ? item.name_en || item.name : item.name)
            : this._text(kind === 'candle' ? 'Svíčka' : 'Louč', kind === 'candle' ? 'Candle' : 'Torch');
        const desc = item ? (this._en() ? item.desc_en || item.desc : item.desc) : '';
        const tierLabel = tier === 'fresh' ? this._text('Čerstvě zapálená', 'Freshly lit')
            : tier === 'steady' ? this._text('Stálý plamen', 'Steady flame') : this._text('Dohořívá', 'Burning low');
        return { kind, id, name, desc, duration, pct, tier, tierLabel,
            detail: translated && translated !== key ? translated : tierLabel };
    },
    _candleDef: function(id) {
        if (!this.CANDLE_IDS.includes(id) || typeof ItemsDB === 'undefined') return null;
        const item = ItemsDB[id];
        const hours = Number(item?.lightHours);
        if (!item || !Number.isFinite(hours) || hours <= 0) return null;
        return { id, name: this._en() ? item.name_en || item.name : item.name,
            desc: this._en() ? item.desc_en || item.desc : item.desc,
            durationMs: hours * 3600000, qty: Math.max(0, Math.floor(Number(GameState.inventory?.[id]) || 0)) };
    },
    _availableCandles: function() {
        return this.CANDLE_IDS.map(id => this._candleDef(id)).filter(c => c && c.qty >= 1);
    },
    // A logical empty slot after expiry; no mutation or repeated saves per tick.
    _mantelCandle: function(now) {
        const saved = GameState.foculusMantelCandle;
        if (!saved) return null;
        const def = this._candleDef(saved.itemId);
        const start = Number(saved.startedAt), end = Number(saved.expiresAt);
        if (!def || !Number.isFinite(start) || !Number.isFinite(end) || end <= start || now >= end) return null;
        const durationMs = end - start;
        const remainingMs = this._clamp(end - now, 0, durationMs);
        return { ...def, durationMs, remainingMs, pct: remainingMs / durationMs };
    },
    _remaining: function(ms) {
        const mins = Math.max(0, Math.ceil(ms / 60000));
        const hours = Math.floor(mins / 60);
        return hours ? hours + ' h' + (mins % 60 ? ' ' + (mins % 60) + ' min' : '') : mins + ' min';
    },
    _escape: function(value) {
        return String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    },
    // Native inventory removal calls Game.save() and refreshes the UI itself.
    // Stage the slot before that call so the deduction and new state are saved together.
    lightMantel: function(id) {
        const stage = this._el('foculus-stage');
        if (!this._visible(stage)) return false;
        const now = Date.now();
        if (this._mantelCandle(now)) {
            UI.notify(this._text('Svíce na římse již hoří.', 'The mantel candle is already burning.'), true);
            return false;
        }
        const def = this._candleDef(id);
        if (!def || def.qty < 1) {
            UI.notify(this._text('Tuto svíčku už nemáš v zásobách.', 'You no longer have this candle in stock.'), true);
            return false;
        }
        const previous = GameState.foculusMantelCandle;
        // Count actual candle ignition in the existing player record, just like portable candles.
        const stats = GameState.achievements?.stats;
        const previousCount = stats?.candlesLit;
        GameState.foculusMantelCandle = { itemId: id, startedAt: now, expiresAt: now + def.durationMs };
        if (stats) stats.candlesLit = (Number(previousCount) || 0) + 1;
        if (!Game.removeItem(id, 1)) {
            GameState.foculusMantelCandle = previous;
            if (stats) {
                if (previousCount === undefined) delete stats.candlesLit;
                else stats.candlesLit = previousCount;
            }
            UI.notify(this._text('Svíčku se nepodařilo použít.', 'The candle could not be used.'), true);
            return false;
        }
        UI.notify(this._text('Svíce na krbové římse zapálena: ', 'Mantel candle lit: ') + def.name);
        this.render();
        return true;
    },
    // Use the game's existing floating modal. A burning slot cannot be overwritten.
    inspectMantel: function() {
        if (typeof NotificationSystem === 'undefined') return;
        const active = this._mantelCandle(Date.now());
        const title = this._text('Svícen na krbové římse','Mantel candlestick');
        const close = { label: this._text('Zavřít','Close'), type:'default', effect:function(){} };
        if (active) {
            const pct = Math.round(active.pct * 100);
            NotificationSystem.modal({
                icon:'🕯️', title,
                text:'<strong>' + this._escape(active.name) + '</strong><br><em>' + this._escape(active.desc) + '</em><br><br>'
                    + this._text('Zbývá hořet','Time left') + ': <strong>' + this._remaining(active.remainingMs) + '</strong><br>'
                    + this._text('Kondice plamene','Flame condition') + ': ' + pct + '%'
                    + '<div style="height:8px;margin:6px 0 10px;border:1px solid var(--ink-secondary,#8e7554);border-radius:4px;overflow:hidden;background:#5c514b30"><div style="height:100%;width:' + pct + '%;background:#c29d4b"></div></div>'
                    + this._text('Svíce hoří nezávisle na přenosném svítidle.','The candle burns independently of your portable light.'),
                choices:[close]
            });
            return;
        }
        const available = this._availableCandles();
        NotificationSystem.modal({
            icon:'🕯️', title,
            text: available.length
                ? this._text('Vyber svíčku a zapal ji na římse. Spotřebuješ jeden kus; dohoří sama podle druhu.',
                    'Choose a candle to light on the mantel. One item is consumed; it burns out according to its type.')
                : this._text('V zásobách nemáš žádnou svíčku.','You have no candles in stock.'),
            choices: available.map(def => ({
                label: this._text('Zapálit ', 'Light ') + this._escape(def.name) + ' · ' + (def.durationMs / 3600000) + ' h (' + def.qty + '×)',
                type:'primary', effect:() => this.lightMantel(def.id)
            })).concat([close])
        });
    },
    // Purely visual ventilation preferences: no change to inventory, vigor,
    // fire fuel, weather, pests, game save format, or heating mechanics.
    WINDOW_PREF_KEY: 'scriptorium:foculus:windows:v1',
    _windowPrefs: null,
    _windowSeason: function(date) {
        const month = date.getMonth();
        const season = month < 2 || month === 11 ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn';
        return { season, key: (date.getFullYear() - (month < 2 ? 1 : 0)) + ':' + season };
    },
    _windowPreferences: function(seasonKey) {
        if (this._windowPrefs === null) {
            let raw = null;
            try { raw = JSON.parse(localStorage.getItem(this.WINDOW_PREF_KEY) || 'null'); } catch (_) {}
            this._windowPrefs = raw && typeof raw === 'object' && raw.key === seasonKey
                ? {key:seasonKey, left:typeof raw.left === 'boolean' ? raw.left : null, right:typeof raw.right === 'boolean' ? raw.right : null}
                : {key:seasonKey,left:null,right:null};
        }
        if (this._windowPrefs.key !== seasonKey) this._windowPrefs = {key:seasonKey,left:null,right:null};
        return this._windowPrefs;
    },
    _saveWindowPreferences: function(prefs) {
        this._windowPrefs = prefs;
        try { localStorage.setItem(this.WINDOW_PREF_KEY, JSON.stringify(prefs)); } catch (_) {}
    },
    _windowState: function(now, weather, current) {
        const season = this._windowSeason(new Date(now));
        const prefs = this._windowPreferences(season.key);
        const temp = Number.isFinite(current?.temperature_2m) ? current.temperature_2m : null;
        const wind = Number.isFinite(current?.wind_speed_10m) ? current.wind_speed_10m : null;
        const wet = ['rain','drizzle','storm','snow','fog'].includes(weather);
        // Winter always defaults closed. Wet/cold/windy conditions close auto
        // casements in other seasons; a manual choice overrides each wing.
        const autoOpen = season.season !== 'winter' && !wet && weather !== 'unknown'
            && (wind === null || wind < 35)
            && (temp === null ? season.season === 'summer' : temp >= (season.season === 'summer' ? 12 : 15));
        return {
            season:season.season, key:season.key, temp, wind, weather,
            left:prefs.left === null ? autoOpen : prefs.left,
            right:prefs.right === null ? autoOpen : prefs.right,
            manualLeft:prefs.left !== null, manualRight:prefs.right !== null,
            frost:temp !== null && temp <= 0
        };
    },
    _windowCondition: function(weather, code) {
        const labels = {
            clear:['Jasno','Clear'], cloud:['Oblačno','Cloudy'], fog:['Mlha','Fog'],
            drizzle:['Mrholení','Drizzle'], rain:['Déšť','Rain'], snow:['Sněžení','Snow'],
            storm:['Bouřka','Thunderstorm'], unknown:['Počasí není dostupné','Weather unavailable']
        };
        if (weather === 'cloud' && Number(code) === 1) return this._text('Převážně jasno','Mainly clear');
        if (weather === 'cloud' && Number(code) === 2) return this._text('Polojasno','Partly cloudy');
        if (weather === 'cloud' && Number(code) === 3) return this._text('Zataženo','Overcast');
        if (weather === 'rain' && [65,67,82].includes(Number(code))) return this._text('Silný déšť','Heavy rain');
        if (weather === 'snow' && [75,86].includes(Number(code))) return this._text('Husté sněžení','Heavy snow');
        const label = labels[weather] || labels.unknown;
        return this._text(label[0],label[1]);
    },
    _windowWeatherText: function(w, code) {
        const bits = [this._windowCondition(w.weather,code)];
        if (w.temp !== null) bits.push(Math.round(w.temp) + ' °C');
        if (w.wind !== null) bits.push(this._text('Vítr','Wind') + ' ' + Math.round(w.wind) + ' km/h');
        return bits.join(' · ');
    },
    _windowStatus: function(w) {
        return (Number(w.left)+Number(w.right)) + '/2 ' + this._text('otevřeno','open');
    },
    _paintWindow: function(stage, model) {
        const w = model.window;
        if (!w) return;
        stage.dataset.wingLeft = w.left ? 'open' : 'closed';
        stage.dataset.wingRight = w.right ? 'open' : 'closed';
        stage.dataset.frost = String(w.frost);
        stage.dataset.windowInsect = String((w.left || w.right) && model.flies > 0
            && w.season === 'summer' && (w.temp === null || w.temp >= 15) && ['clear','cloud'].includes(w.weather));
        const weatherText = this._windowWeatherText(w,model.code);
        const label = this._text('Okno','Window') + ' · ' + this._windowStatus(w);
        const tooltip = this._el('foculus-window-tooltip');
        if (tooltip) this._setText(tooltip,weatherText + ' · ' + this._windowStatus(w));
        const cap = this._el('foculus-window-caption');
        if (cap) {
            this._setText(cap,label);
            cap.title = weatherText;
            cap.setAttribute('aria-label',label + ', ' + weatherText);
        }
        const hit = this._el('foculus-window-hit');
        if (hit) hit.setAttribute('aria-label',label + ', ' + this._text('pohled ven a ovládání křídel','outdoor conditions and casement controls'));
        const side = this._el('foculus-side-window-hit');
        if (side) {
            side.title = weatherText;
            side.setAttribute('aria-label',this._text('Boční okno: ','Side window: ') + weatherText);
        }
        const sideTip = this._el('foculus-side-window-tooltip');
        if (sideTip) this._setText(sideTip,weatherText);
    },
    toggleWindowWing: function(wing) {
        if (!['left','right'].includes(wing)) return false;
        const stage = this._el('foculus-stage');
        if (!this._visible(stage)) return false;
        const w = this._snapshot(Date.now()).window;
        const prefs = {...this._windowPreferences(w.key),[wing]:!w[wing]};
        this._saveWindowPreferences(prefs);
        this.render();
        return true;
    },
    autoWindows: function() {
        const stage = this._el('foculus-stage');
        if (!this._visible(stage)) return false;
        const w = this._snapshot(Date.now()).window;
        this._saveWindowPreferences({key:w.key,left:null,right:null});
        this.render();
        return true;
    },
    // Existing notification modal: on tap the game exposes a larger, live
    // visual preview and individual casement controls. Side window is fixed.
    inspectWindow: function(which) {
        if (typeof NotificationSystem === 'undefined') return;
        const model = this._snapshot(Date.now());
        const w = model.window;
        const weather = this._escape(this._windowWeatherText(w,model.code));
        const close = {label:this._text('Zavřít','Close'),type:'default',effect:function(){}};
        if (which === 'side') {
            NotificationSystem.modal({
                title:this._text('Boční okno','Side window'),
                text:'<strong>' + weather + '</strong><br>' + this._text('Stejné počasí jako u krbu. Toto vysoké okno je pevně zasklené.','The same weather as at the hearth. This tall window is fixed glazing.'),
                choices:[close]
            });
            return;
        }
        const status = (open,manual) => (open ? this._text('otevřené','open') : this._text('zavřené','closed'))
            + (manual ? ' · ' + this._text('ručně','manual') : ' · ' + this._text('auto','auto'));
        const intense = [65,67,75,82,86,96,99].includes(Number(model.code)) ? 'heavy' : 'normal';
        const visual = '<div class="fc-window-detail" aria-hidden="true" data-phase="' + model.phase +
            '" data-weather="' + w.weather + '" data-weather-intensity="' + intense +
            '" data-wing-left="' + (w.left?'open':'closed') + '" data-wing-right="' + (w.right?'open':'closed') +
            '" data-frost="' + w.frost + '"><div class="foculus-window"><span class="foculus-window-frame"></span>' +
            '<span class="foculus-window-pane foculus-window-pane-left"></span><span class="foculus-window-pane foculus-window-pane-right"></span>' +
            '<span class="foculus-window-sash foculus-window-sash-left"></span><span class="foculus-window-sash foculus-window-sash-right"></span></div></div>';
        const title = this._text('Gotické dvojokno','Gothic double window');
        NotificationSystem.modal({
            title,
            text:'<div class="fc-window-inspect">' + visual + '<div><p class="fc-window-detail-label">' + weather + '</p>'
                + '<p>' + this._text('Levé křídlo','Left casement') + ': ' + status(w.left,w.manualLeft) + '</p>'
                + '<p>' + this._text('Pravé křídlo','Right casement') + ': ' + status(w.right,w.manualRight) + '</p>'
                + '<p><small>' + this._text('Automatika reaguje na sezónu a počasí.','Automatic mode follows season and weather.') + '</small></p></div></div>',
            choices:[
                {label:this._text(w.left?'Zavřít levé křídlo':'Otevřít levé křídlo',w.left?'Close left casement':'Open left casement'),type:'primary',effect:()=>{this.toggleWindowWing('left');this.inspectWindow();}},
                {label:this._text(w.right?'Zavřít pravé křídlo':'Otevřít pravé křídlo',w.right?'Close right casement':'Open right casement'),type:'primary',effect:()=>{this.toggleWindowWing('right');this.inspectWindow();}},
                {label:this._text('Automatika','Automatic'),type:'default',effect:()=>{this.autoWindows();this.inspectWindow();}},
                close
            ]
        });
    },
    _snapshot: function(now) {
        const date = new Date(now);
        const hour = date.getHours() + date.getMinutes() / 60;
        const phase = this._phase(hour);
        const current = typeof WeatherSystem !== 'undefined' ? WeatherSystem.cache?.current : null;
        const code = current?.weather_code ?? null;
        const weather = this._weather(code);
        const fire = GameState.fire || {};
        const fuel = fire.active ? this._clamp(fire.fuelMs / FireplaceSystem.MAX_FUEL_MS, 0, 1) : 0;
        const count = this._clamp(GameState.mice?.count, 0, 100000);
        // Existing fuzzy bands, representative rather than literal headcount.
        let mice = count <= 1 ? 0 : count <= 6 ? 1 : count <= 15 ? 2 : 4;
        if (phase === 'day' || phase === 'dawn') mice = Math.max(0, mice - 1);
        const flyMult = typeof DecaySystem !== 'undefined' && DecaySystem.fliesMult ? DecaySystem.fliesMult() : 1;
        let flies = flyMult <= 1.05 ? 0 : flyMult <= 1.4 ? 1 : flyMult <= 1.7 ? 2 : 4;
        if (phase === 'night') flies = Math.max(0, flies - 1);
        return { phase, weather, code, window:this._windowState(now,weather,current), fuel, mice, cat:this._catInRoom(), flies, light: this._light(now), mantel:this._mantelCandle(now), candleStock:this._availableCandles().reduce((sum,c)=>sum+c.qty,0) };
    },
    _visible: function(stage) {
        return !!stage && stage.isConnected && stage.offsetParent !== null && !document.hidden;
    },
    _setText: function(el, value) {
        if (el && el.textContent !== value) el.textContent = value;
    },
    _showCount: function(id, count) {
        const host = this._el(id);
        if (host) Array.from(host.children).forEach((el, i) => { el.hidden = i >= count; });
    },
    // The hearth cat as the player sees her, including the walk out of the room.
    _catInRoom: function() {
        const cat = this._el('cat-by-fire');
        return !!cat && cat.style.display !== 'none';
    },
    // View only: GameState.mice is never touched. Mice run off when the cat arrives;
    // when she is already in the room as the tab opens, they are simply not there.
    _catSeen: null,
    _paintMice: function(model) {
        const arrived = model.cat && this._catSeen === false;
        this._catSeen = model.cat;
        if (!model.cat) this._showCount('foculus-mice', model.mice);
        else if (arrived) this._scatterMice();
        else if (!this._scattering) this._showCount('foculus-mice', 0);
    },
    _scattering: false,
    _scatterMice: function() {
        const host = this._el('foculus-mice');
        const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const runs = calm || !host.animate ? [] : Array.from(host.children).filter(el => !el.hidden).map(el => {
            const now = getComputedStyle(el);
            const opacity = Number(now.opacity);
            if (opacity < .1) return null;
            const width = host.parentElement.clientWidth;
            const from = parseFloat(now.left) / width * 100;
            const left = from < 50;
            // The sprite faces right; .right mice are mirrored in their ::before.
            const turn = 'scaleX(' + (left === el.classList.contains('right') ? 1 : -1) + ')';
            return el.animate([
                { left: from + '%', opacity: opacity, transform: turn },
                { left: (left ? -8 : 104) + '%', opacity: 1, transform: turn }
            ], { duration: 350 + Math.abs(from - (left ? 0 : 100)) * 22, easing: 'ease-in', fill: 'forwards' });
        }).filter(Boolean);
        this._scattering = true;
        Promise.all(runs.map(run => run.finished)).catch(() => {}).then(() => {
            this._scattering = false;
            if (this._catSeen !== false) this._showCount('foculus-mice', 0);
            runs.forEach(run => run.cancel());
        });
    },
    // Portrait scene only (CSS): the view starts at the window, the arrow lifts it to the vault.
    toggleVault: function(show) {
        const hall = this._el('foculus-unlocked');
        const btn = this._el('foculus-vault-toggle');
        if (!hall || !btn) return;
        const up = typeof show === 'boolean' ? show : hall.dataset.view !== 'vault';
        hall.dataset.view = up ? 'vault' : 'hearth';
        btn.setAttribute('aria-expanded', String(up));
        btn.title = t(up ? 'fireplace.vaultHide' : 'fireplace.vaultShow');
        btn.setAttribute('aria-label', btn.title);
    },
    _pestCaption: function(el, show, label, detail) {
        if (!el) return;
        el.hidden = !show;
        this._setText(el, label);
        el.title = detail || label;
        el.setAttribute('aria-label', label + (detail ? ': ' + detail : ''));
    },
    _paint: function(stage, model) {
        stage.dataset.phase = model.phase;
        stage.dataset.weather = model.weather;
        stage.dataset.weatherIntensity = [65, 67, 75, 82, 86, 96, 99].includes(Number(model.code))
            ? 'heavy' : 'normal';
        this._paintWindow(stage,model);
        const v = (key, value) => stage.style.setProperty(key, String(value));
        v('--fire-glow', model.fuel ? (.075 + model.fuel * .40).toFixed(3) : 0);
        const light = model.light;
        const cap = this._el('foculus-light-caption');
        // Real, separately anchored buttons: the engine still carries one portable light.
        for (const kind of ['torch','candle']) {
            const lamp = this._el('foculus-portable-' + kind);
            const shown = light?.kind === kind;
            if (!lamp) continue;
            lamp.hidden = !shown;
            if (shown) {
                lamp.title = light.name + ' · ' + light.tierLabel;
                lamp.setAttribute('aria-label', light.name + ', ' + light.tierLabel + ', ' + this._text('zobrazit vlastnosti', 'inspect'));
            }
        }
        if (cap) {
            cap.hidden = !light;
            if (light) this._setText(cap, (light.kind === 'candle' ? '🕯 ' : '🔥 ') + light.name + ' · ' + Math.round(light.pct * 100) + '%');
        }
        const strength = light ? (.18 + .82 * light.pct) : 0;
        // Never extinguish a still-lit source with display code. At nominal 0%
        // it remains a tiny live ember until TimeSys actually clears its flag.
        v('--light-life', light ? (.18 + .82 * light.pct).toFixed(3) : 1);
        v('--flame-power', light ? (.40 + .60 * light.pct).toFixed(3) : 1);
        v('--flame-speed', light && light.pct < .25 ? '.68s' : '.46s');
        v('--torch-glow', light?.kind === 'torch' ? (strength * .40).toFixed(3) : 0);
        v('--candle-glow', light?.kind === 'candle' ? (strength * .27).toFixed(3) : 0);
        // The fixed candle's flame, local light and capacity are completely independent.
        const mantel = model.mantel;
        const stand = this._el('foculus-mantel-candle');
        const standCap = this._el('foculus-mantel-caption');
        const standName = mantel
            ? mantel.name + ' · ' + this._remaining(mantel.remainingMs)
            : model.candleStock > 0 ? this._text('Zapálit svíci','Light candle') + ' (' + model.candleStock + '×)'
            : this._text('Svícen','Candlestick');
        if (stand) {
            stand.dataset.burning = String(!!mantel);
            stand.dataset.available = String(model.candleStock > 0);
            stand.dataset.item = mantel?.id || '';
            stand.title = standName;
            stand.setAttribute('aria-label', this._text('Svícen na krbové římse: ','Mantel candlestick: ') + standName);
            const flame = stand.querySelector('.foculus-mantel-flame');
            if (flame) flame.hidden = !mantel;
        }
        if (standCap) {
            standCap.dataset.burning = String(!!mantel);
            this._setText(standCap, '🕯 ' + standName);
        }
        const quality = mantel?.id === 'candle_wax' ? 1 : mantel?.id === 'candle_tallow' ? .85 : .69;
        v('--mantel-glow', mantel ? ((.09 + .24 * mantel.pct) * quality).toFixed(3) : 0);
        v('--mantel-flame-power', mantel ? ((.45 + .55 * mantel.pct) * quality).toFixed(3) : 0);
        v('--mantel-flame-speed', mantel && mantel.pct < .25 ? '.72s' : mantel?.id === 'candle' ? '.34s' : '.49s');
        this._paintMice(model);
        this._showCount('foculus-flies', model.flies);
        const hasMice = Number(GameState.mice?.count) > 1;
        let miceDetail = '';
        let flyDetail = '';
        if (typeof DecaySystem !== 'undefined') {
            if (DecaySystem.miceFuzzyShort) miceDetail = DecaySystem.miceFuzzyShort();
            if (DecaySystem.fliesFuzzyShort) flyDetail = DecaySystem.fliesFuzzyShort();
        }
        if (model.cat) miceDetail = t('fireplace.miceHiding') + (miceDetail ? ' · ' + miceDetail : '');
        this._pestCaption(this._el('foculus-mice-caption'), hasMice, this._text('🐭 Myši','🐭 Mice'), miceDetail);
        this._pestCaption(this._el('foculus-flies-caption'), model.flies > 0, this._text('🪰 Mouchy','🪰 Flies'), flyDetail);
        let phaseText = typeof TimeSys !== 'undefined' && TimeSys.getPhase ? TimeSys.getPhase()
            : this._text('Foculus','Foculus');
        if (model.code != null && typeof WeatherSystem !== 'undefined' && WeatherSystem.getWeatherEmoji) phaseText += ' · ' + WeatherSystem.getWeatherEmoji(model.code);
        this._setText(this._el('foculus-time-caption'), phaseText);
    },
    _stop: function() {
        if (this._timer !== null) clearInterval(this._timer);
        this._timer = null;
        this._catSeen = null;
    },
    render: function() {
        const stage = this._el('foculus-stage');
        // When the page is merely backgrounded, no effect updates run.
        if (!this._visible(stage)) { this._stop(); return; }
        if (this._timer === null) this.toggleVault(false);
        this._paint(stage, this._snapshot(Date.now()));
        if (this._timer === null) {
            this._timer = setInterval(() => {
                const current = this._el('foculus-stage');
                if (!this._visible(current)) { this._stop(); return; }
                this._paint(current, this._snapshot(Date.now()));
            }, 2000);
        }
    },
    inspectLight: function(kind) {
        const light = this._light(Date.now());
        if (!light || (kind && light.kind !== kind) || typeof NotificationSystem === 'undefined') return;
        const pct = Math.round(light.pct * 100);
        const esc = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
        NotificationSystem.modal({
            icon: light.kind === 'candle' ? '🕯️' : '🔥',
            title: esc(light.name),
            text: '<em>' + esc(light.detail) + '</em><br><br>'
                + this._text('Stav plamene','Flame condition') + ': <strong>' + esc(light.tierLabel) + '</strong><br>'
                + this._text('Kondice svítidla (odhad)','Light condition (estimate)') + ': <strong>' + pct + '%</strong>'
                + '<div style="height:8px;margin:6px 0 10px;border:1px solid var(--ink-secondary,#8e7554);border-radius:4px;overflow:hidden;background:#5c514b30"><div style="height:100%;width:' + pct + '%;background:' + (pct > 66 ? '#c29d4b' : pct > 25 ? '#b77b35' : '#a44633') + '"></div></div>'
                + this._text('Jmenovitá doba svitu','Nominal burn duration') + ': <strong>' + (light.duration / 3600000) + ' h</strong><br><br>'
                + esc(light.desc),
            choices: [{ label: this._text('Zavřít','Close'), type:'default', effect:function(){} }]
        });
    },
    inspectPests: function(kind) {
        if (typeof NotificationSystem === 'undefined' || typeof DecaySystem === 'undefined') return;
        const mice = kind === 'mice';
        let detail = mice ? DecaySystem.miceFuzzyShort() : DecaySystem.fliesFuzzyShort();
        if (mice && this._catInRoom()) detail = t('fireplace.miceHiding') + (detail ? ' · ' + detail : '');
        const safe = String(detail || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        NotificationSystem.modal({
            icon: mice ? '🐭' : '🪰', title: mice ? this._text('Myši','Mice') : this._text('Mouchy','Flies'),
            text: safe,
            choices: [{label:this._text('Zavřít','Close'),type:'default',effect:function(){}}]
        });
    }
};



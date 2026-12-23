// ─────────────────────────────────────────────────────────────
// CemeterySystem — Cemetery (Hřbitov) and Cloister Garth (Rajský dvůr)
// rendering: the Templum → Cemetery panel and the procedural SVG map
// scenes (graves, chapel, gate, fountain, day/night/weather sky).
// Extracted from core/managers/TemplumManager.js (scene block) and
// systems/TemplumSystem.js (_renderCemeteryPanel). Pure move; the only
// edits are the 4 call sites that used TemplumManager.* / its typeof
// guards and 2 this._timeAgo -> TemplumSystem._timeAgo in the panel.
// Not moved: TemplumManager.showGraveDetail / _farniDetailFor (grave
// detail modal, depends on parish data), tab gating and the map
// toggles (TemplumSystem). TemplumSystem._renderCemeteryPanel is a
// one-line delegate here.
// ─────────────────────────────────────────────────────────────

const CemeterySystem = {

    // Parish graves list: collapsed by default (state in GameState.ui.cemeteryListExpanded),
    // two columns, paged by PARISH_LIST_PAGE (even, so both columns fill).
    PARISH_LIST_PAGE: 16,
    _parishListLimit: 16,

    _rerenderTemplum: function () {
        const el = document.getElementById('home-templum-content');
        if (el && typeof TemplumSystem !== 'undefined') el.innerHTML = TemplumSystem.renderTemplumTab();
    },

    toggleParishList: function () {
        if (!GameState.ui) GameState.ui = {};
        GameState.ui.cemeteryListExpanded = !GameState.ui.cemeteryListExpanded;
        this._parishListLimit = this.PARISH_LIST_PAGE;
        this._rerenderTemplum();
    },

    showOlderParishGraves: function () {
        this._parishListLimit += this.PARISH_LIST_PAGE;
        this._rerenderTemplum();
    },

    // graves = newest first
    _renderParishGraveRows: function (graves, lang) {
        const limit = Math.max(this.PARISH_LIST_PAGE, this._parishListLimit);
        const haveStone = (GameState.inventory['nahrobek'] || 0) >= 1;
        let h = `<div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); column-gap:14px;">`;
        h += graves.slice(0, limit).map(g => {
            const mark = g.nahrobek ? '🪦' : '⬜';
            const btn = g.nahrobek ? '' : `<button class="craft-btn" style="padding:1px 6px; min-height:28px; font-size:0.62rem; margin:2px 0 0 20px;" ${haveStone ? '' : 'disabled'} onclick="event.stopPropagation(); Game.buildNahrobek(${g.ts})">${t('cemetery.setStone')}</button>`;
            return `<div onclick="Game.showGraveDetail(${g.ts}, 'cemetery')" style="cursor:pointer; font-size:0.72rem; opacity:0.7; margin-top:6px; min-width:0;">
                      <div>${mark} ${g.surname} · ${TemplumSystem._timeAgo(g.ts, lang)}</div>${btn}
                    </div>`;
        }).join('');
        h += `</div>`;
        const more = graves.length - limit;
        if (more > 0) {
            h += `<div onclick="CemeterySystem.showOlderParishGraves()" style="cursor:pointer; margin-top:10px; font-size:0.72rem; font-weight:bold; color:#5a7a5a;">▼ ${t('cemetery.showOlder').replace('{n}', more)}</div>`;
        }
        return h;
    },

    _renderCemeteryPanel: function(lang) {
        if (!GameState.cemetery) GameState.cemetery = { condition: 100, graves: [] };
        if (typeof NecrologySystem !== 'undefined') NecrologySystem.ensureGeneration();
        if (typeof NecrologySystem !== 'undefined') NecrologySystem.ensureGarthOrder();
        const cem = GameState.cemetery;
        const cond = cem.condition != null ? cem.condition : 100;
        const condColor = cond >= 70 ? '#5a9a5a' : cond >= 40 ? 'var(--accent-gold)' : '#c0392b';
        const condLabel = cond >= 70 ? (lang==='en'?'tended':'udržovaný') : cond >= 40 ? (lang==='en'?'neglected':'zanedbaný') : (lang==='en'?'overgrown':'zarostlý');

        let h = '';
        if (cond < 40) {
            h += `<div style="padding:8px 12px; margin-bottom:10px; background:rgba(192,57,43,0.1); border-left:4px solid #c0392b; border-radius:6px; font-size:0.78rem; font-weight:bold;">
                    ⚠️ ${lang==='en' ? 'The villagers notice the overgrown graves — Village relations are quietly slipping.' : 'Vesničané si všímají zarostlých hrobů — vztah s Vsí tiše klesá.'}
                  </div>`;
        }
        h += `<div style="padding:12px 15px; margin-bottom:16px; background:rgba(197,160,89,0.05); border:1px solid rgba(197,160,89,0.25); border-radius:8px;">
            <div style="font-weight:bold; font-size:0.9rem; margin-bottom:6px;">⚰️ ${lang==='en'?'Cemetery condition':'Stav hřbitova'} — <span style="color:${condColor};">${condLabel}</span></div>
            <div style="height:6px; background:rgba(0,0,0,0.1); border-radius:3px; overflow:hidden; margin-bottom:6px;">
                <div style="height:100%; width:${cond}%; background:${condColor}; border-radius:3px;"></div>
            </div>
            <div style="font-size:0.7rem; opacity:0.65;">${Math.round(cond)} %${cem.lastCleaner ? ' · ' + (lang==='en'?'last tended by ':'naposled udržoval ') + cem.lastCleaner : ''}</div>
            <div style="font-size:0.62rem; opacity:0.55; font-style:italic; margin-top:5px;">${lang==='en'?'daily · a lay brother or the Sacristan keeps it clear':'denně · udržuje konvrš přiřazený na Hřbitov, nebo Kostelník'}</div>
          </div>`;

        const mapExpanded = !!(GameState.ui && GameState.ui.cemeteryMapExpanded);
        const mapSvg = this.renderCemeteryScene(cem, lang, mapExpanded);
        const env = this._getCemeteryEnv();
        
        let timeBadge = lang === 'en' ? '☀️ Day' : '☀️ Den';
        if (env.isNight) timeBadge = lang === 'en' ? '🌙 Night' : '🌙 Noc';
        else if (env.timeSlot === 'morning') timeBadge = lang === 'en' ? '🌅 Morning' : '🌅 Ráno';
        else if (env.timeSlot === 'evening') timeBadge = lang === 'en' ? '🌆 Evening' : '🌆 Podvečer';

        let weatherBadge = lang === 'en' ? 'Clear' : 'Jasno';
        if (env.isSnow) weatherBadge = lang === 'en' ? 'Snow' : 'Sněžení';
        else if (env.condition === 'rain') weatherBadge = lang === 'en' ? 'Rain' : 'Déšť';
        else if (env.isFog) weatherBadge = lang === 'en' ? 'Fog' : 'Mlha';
        else if (env.isCloudy) weatherBadge = lang === 'en' ? 'Cloudy' : 'Zataženo';

        // The illuminated renderer uses the same solar/WMO atmosphere for both panoramas.
        // Leave the original badge and original weather rules untouched in other themes.
        const illuminatedAtmo = mapSvg.includes('data-cv1-map-atmo=') && this._illuminatedAtmo;
        const atmosphereBadge = illuminatedAtmo
            ? illuminatedAtmo.label(illuminatedAtmo.compute(env), lang)
            : timeBadge + ' · ' + weatherBadge;

        const gravesCount = (cem.graves || []).length;

        h += `<div style="margin-bottom:16px; border:1px solid rgba(197,160,89,0.3); border-radius:10px; overflow:hidden; background:rgba(0,0,0,0.25); box-shadow:0 4px 12px rgba(0,0,0,0.15); transition:all 0.25s ease;">
                <div style="position:relative;">
                    ${mapSvg}
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 12px; background:rgba(22,17,13,0.9); border-top:1px solid rgba(197,160,89,0.25); font-size:0.75rem; color:#e2d8c3;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span${illuminatedAtmo ? ' data-cv1-badge="' + (lang === 'en' ? 'en' : 'cs') + '"' : ''}>${atmosphereBadge}</span>
                        <span style="opacity:0.4;">|</span>
                        <span style="color:${condColor}; font-weight:bold;">${condLabel} (${Math.round(cond)}%)</span>
                    </div>
                    <div onclick="TemplumSystem.toggleCemeteryMap()" style="cursor:pointer; color:var(--accent-gold); font-weight:bold; font-size:0.72rem;">
                        ${mapExpanded 
                            ? (lang==='en' ? '▲ Collapse map' : '▲ Sbalit hřbitov') 
                            : (lang==='en' ? '▼ Show full map (' + gravesCount + ')' : '▼ Zobrazit celý hřbitov (' + gravesCount + ' hrobů)')}
                    </div>
                </div>
            </div>`;

        const graves = (cem.graves || []).slice().reverse();
        const listOpen = !!(GameState.ui && GameState.ui.cemeteryListExpanded);
        const unstoned = graves.filter(g => !g.nahrobek).length;
        const toggleAttrs = graves.length
            ? ` role="button" tabindex="0" aria-expanded="${listOpen}" onclick="CemeterySystem.toggleParishList()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();CemeterySystem.toggleParishList();}"`
            : '';
        h += `<div style="padding:12px 15px; background:rgba(255,255,255,0.4); border:1px solid rgba(197,160,89,0.25); border-radius:8px;">
            <div${toggleAttrs} style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-weight:bold; font-size:0.9rem;${graves.length ? ' cursor:pointer;' : ''}${listOpen || !graves.length ? ' margin-bottom:6px;' : ''}">
                <span>🪦 ${t('cemetery.gravesTitle')} (${graves.length})${unstoned ? ` <span style="font-weight:normal; font-size:0.7rem; opacity:0.65;">· ${t('cemetery.withoutStone').replace('{n}', unstoned)}</span>` : ''}</span>
                ${graves.length ? `<span style="font-size:0.7rem; color:#5a7a5a; white-space:nowrap;">${listOpen ? '▲ ' + t('cemetery.listHide') : '▼ ' + t('cemetery.listShow')}</span>` : ''}
            </div>`;
        if (!graves.length) {
            h += `<div style="font-size:0.75rem; opacity:0.6;">${lang==='en'?'No one rests here yet.':'Zatím tu nikdo neodpočívá.'}</div>`;
        } else if (listOpen) {
            h += this._renderParishGraveRows(graves, lang);
        }
        h += `</div>`;

        // Rajský dvůr — vnitřní pohřebiště komunity (bratři/konvrši), odděleno
        // od farního Hřbitova (ten je jen pro farní rodiny přes parishEventTick).
        const cloister = ((GameState.rajskyDvur && GameState.rajskyDvur.graves) || []).slice().reverse();
        const cloisterExpanded = !!(GameState.ui && GameState.ui.cloisterMapExpanded);
        const cloisterSvg = this.renderCloisterScene(GameState.rajskyDvur, lang, cloisterExpanded);
        const cloisterSlots = this.CLOISTER_MAP_SLOTS;
        h += `<div style="margin-top:16px; border:1px solid rgba(122,150,122,0.35); border-radius:10px; overflow:hidden; background:rgba(0,0,0,0.2); box-shadow:0 4px 12px rgba(0,0,0,0.15); transition:all 0.25s ease;">
                <div style="position:relative;">
                    ${cloisterSvg}
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 12px; background:rgba(18,24,18,0.9); border-top:1px solid rgba(122,150,122,0.25); font-size:0.72rem; color:#dce8dc;">
                    <span>🕊️ ${lang==='en'?'Cloister Garth':'Rajský dvůr'}</span>
                    <span onclick="TemplumSystem.toggleCloisterMap()" style="cursor:pointer; color:#8bb98b; font-weight:bold; font-size:0.7rem;">
                        ${cloisterExpanded
                            ? (lang==='en' ? '▲ Collapse' : '▲ Sbalit dvůr')
                            : (lang==='en' ? '▼ Show full garth (' + cloisterSlots + ')' : '▼ Zobrazit celý dvůr (' + cloisterSlots + ')')}
                    </span>
                </div>
              </div>`;
        h += `<div style="padding:14px 16px; margin-top:10px; background:rgba(122,150,122,0.08); border:1px solid rgba(122,150,122,0.35); border-radius:8px;">
                <div style="font-weight:bold; font-size:0.9rem; margin-bottom:4px; color:#5a7a5a;">🕊️ ${lang==='en'?'Cloister Garth':'Rajský dvůr'} (${cloister.length})</div>
                <div style="font-size:0.68rem; opacity:0.6; font-style:italic; margin-bottom:8px;">${lang==='en' ? 'Where the brothers who have gone before us rest, within these walls.' : 'Kde odpočívají bratři, kteří odešli před námi, uvnitř těchto zdí.'}</div>`;
        if (!cloister.length) {
            h += `<div style="font-size:0.75rem; opacity:0.55;">${lang==='en'?'No brother has yet gone to his rest.':'Žádný bratr zatím neodešel na věčný odpočinek.'}</div>`;
        } else {
            h += NecrologySystem.renderGarthList(cloister, lang);
        }
        h += `</div>`;
        return h;
    },

    // ── HŘBITOV V1: mapová vizualizace (MRD hřbitov-vizuál-v1, 21.8.2026) ──
    CEMETERY_MAP_SLOTS: 17,
    CEMETERY_RECENT_DAYS: 30,
    CEMETERY_CHAPEL_RATIO: 0.5,

    // Souřadnice 17 slotů v organických medieval řadách pro rozbalené zobrazení
    CEMETERY_MAP_COORDS_EXPANDED: [
        // Levá strana (organické medieval rozložení)
        { x: 72,  y: 110, tilt: -6 }, { x: 158, y: 118, tilt: 4 },  { x: 242, y: 112, tilt: -9 },
        { x: 88,  y: 152, tilt: 7 },  { x: 172, y: 144, tilt: -5 }, { x: 232, y: 158, tilt: 8 },
        { x: 68,  y: 198, tilt: -11 },{ x: 152, y: 190, tilt: 6 },  { x: 244, y: 202, tilt: -4 },
        
        // Pravá strana (organické medieval rozložení)
        { x: 418, y: 112, tilt: 5 },  { x: 504, y: 116, tilt: -7 }, { x: 588, y: 108, tilt: 8 },
        { x: 428, y: 156, tilt: -8 }, { x: 512, y: 146, tilt: 6 },  { x: 582, y: 160, tilt: -10 },
        { x: 412, y: 194, tilt: 9 },  { x: 498, y: 204, tilt: -5 }
    ],

    // Souřadnice 6 slotů pro náhledové (sbalené) zobrazení - organické rozložení
    CEMETERY_MAP_COORDS_COLLAPSED: [
        { x: 75,  y: 86,  tilt: -5 }, 
        { x: 162, y: 92,  tilt: 6 }, 
        { x: 238, y: 84,  tilt: -8 },
        { x: 422, y: 90,  tilt: 7 }, 
        { x: 508, y: 83,  tilt: -4 }, 
        { x: 582, y: 93,  tilt: 8 }
    ],

    _getCemeteryEnv: function () {
        let timeSlot = 'day';
        // Prefer TimeSys (Europe/Prague) so the sky palette agrees with the sun/moon
        // path below (hourFrac); HeaderImageSystem.getTimeSlot() uses the device clock.
        if (!(typeof TimeSys !== 'undefined' && TimeSys.gameHour) && typeof HeaderImageSystem !== 'undefined' && HeaderImageSystem.getTimeSlot) {
            timeSlot = HeaderImageSystem.getTimeSlot();
        } else {
            const h = (typeof TimeSys !== 'undefined' && TimeSys.gameHour) ? TimeSys.gameHour() : new Date().getHours();
            if (h >= 5 && h <= 9) timeSlot = 'morning';
            else if (h >= 10 && h <= 17) timeSlot = 'day';
            else if (h >= 18 && h <= 20) timeSlot = 'evening';
            else timeSlot = 'night';
        }

        // Desetinna herni hodina (Europe/Prague, TimeSys — dle kanonickeho pravidla
        // hodin) pro plynulou drahu slunce/mesice po obloze (bugfix 30.8.2026 —
        // driv 4 pevne pozice dle hruby timeSlot kosiku, v poledne sedelo slunce
        // u prave zdi misto uprostred).
        let hourFrac;
        if (typeof TimeSys !== 'undefined' && TimeSys.gameHour) {
            hourFrac = TimeSys.gameHour(true);
        } else {
            const now = new Date();
            hourFrac = now.getHours() + now.getMinutes() / 60;
        }

        let weatherCode = null;
        if (typeof WeatherSystem !== 'undefined' && WeatherSystem.cache && WeatherSystem.cache.current) {
            weatherCode = WeatherSystem.cache.current.weather_code;
        } else {
            try {
                const cached = localStorage.getItem('weather_cache');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (parsed && parsed.data && parsed.data.current) {
                        weatherCode = parsed.data.current.weather_code;
                    }
                }
            } catch (e) { }
        }

        let condition = 'clear';
        if (typeof HeaderImageSystem !== 'undefined' && HeaderImageSystem.getWeatherCondition) {
            condition = HeaderImageSystem.getWeatherCondition(weatherCode);
        } else if (weatherCode !== null && weatherCode >= 51 && weatherCode <= 99) {
            condition = 'rain';
        }

        const isNight = timeSlot === 'night' || timeSlot === 'night-late';
        const isSnow = (weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86;
        const isCloudy = weatherCode === 2 || weatherCode === 3;
        const isFog = weatherCode >= 45 && weatherCode <= 48;

        return { timeSlot, hourFrac, weatherCode, condition, isNight, isSnow, isCloudy, isFog };
    },

    _getCemGraveSvg: function (cx, cy, built, isRecent, isNight, overallNeglected, cond, ts, slotTilt, idx) {
        let h = '';
        const index = idx != null ? idx : 0;
        const timestamp = ts != null ? ts : 0;
        
        // Individual grave neglect logic (authentic medieval variation)
        const isGraveNeglected = overallNeglected || (index % 3 === 1) || (cond < 75 && index % 2 === 0);
        const tiltAngle = slotTilt != null ? slotTilt : (((timestamp + index) % 17) - 8);

        // Ground base variation (6 distinct medieval styles) — derived from the grave's own
        // timestamp only (NOT array index), so the style stays stable as new graves are added
        // and older graves shift position in the displayed list (bugfix 30.8.2026).
        const groundStyle = Math.abs(timestamp) % 6;
        // Marker variation (6 distinct cross/headstone styles) — same stability fix, different
        // divisor to decorrelate from groundStyle.
        const markerStyle = Math.abs(Math.floor(timestamp / 7)) % 6;

        // Base ground shadow (soft ellipse on grass)
        h += `<ellipse cx="${cx + 1}" cy="${cy + 7}" rx="18" ry="6" fill="${isNight ? '#050a06' : '#121a0d'}" opacity="0.45"/>`;

        // --- GROUND BASE STYLES ---
        if (groundStyle === 0) {
            // Style 0: Stone Frame & Curb (Kamenná obruba)
            const stoneBorder = isGraveNeglected ? '#302a22' : '#4a4238';
            const earthFill = isGraveNeglected ? '#261f17' : '#3d3023';
            h += `<rect x="${cx - 15}" y="${cy + 2}" width="30" height="9" fill="${stoneBorder}" rx="1"/>`;
            h += `<rect x="${cx - 13}" y="${cy + 3.5}" width="26" height="6" fill="${earthFill}" rx="0.5"/>`;
            // Subtle stone corner joints
            h += `<line x1="${cx - 13}" y1="${cy + 2}" x2="${cx - 13}" y2="${cy + 11}" stroke="#1f1a14" stroke-width="0.8"/>`;
            h += `<line x1="${cx + 13}" y1="${cy + 2}" x2="${cx + 13}" y2="${cy + 11}" stroke="#1f1a14" stroke-width="0.8"/>`;
        } else if (groundStyle === 1) {
            // Style 1: Natural Earth Mound with Moss Patch (Přírodní hliněný rov s mechem)
            const moundColor = isGraveNeglected ? '#382c1e' : '#4a3826';
            const moundShadow = isGraveNeglected ? '#211810' : '#2d1f14';
            h += `<ellipse cx="${cx}" cy="${cy + 6}" rx="17" ry="5" fill="${moundShadow}"/>`;
            h += `<ellipse cx="${cx}" cy="${cy + 4.5}" rx="15" ry="4" fill="${moundColor}"/>`;
            // Subtle moss or earth highlight on mound
            if (isGraveNeglected) {
                h += `<ellipse cx="${cx - 5}" cy="${cy + 4}" rx="4" ry="1.5" fill="#3b4d24" opacity="0.7"/>`;
            } else {
                h += `<ellipse cx="${cx + 4}" cy="${cy + 4}" rx="5" ry="1.8" fill="#59432d" opacity="0.6"/>`;
            }
        } else if (groundStyle === 2) {
            // Style 2: Flat Stone Cover Slab (Kamenná krycí deska)
            const slabColor = isGraveNeglected ? '#3d3730' : '#524a40';
            const slabSide = isGraveNeglected ? '#24201b' : '#332e28';
            h += `<polygon points="${cx - 15},${cy + 3} ${cx + 13},${cy + 3} ${cx + 16},${cy + 8} ${cx - 12},${cy + 8}" fill="${slabColor}" stroke="#1e1a16" stroke-width="0.8"/>`;
            h += `<polygon points="${cx - 12},${cy + 8} ${cx + 16},${cy + 8} ${cx + 16},${cy + 9.5} ${cx - 12},${cy + 9.5}" fill="${slabSide}"/>`;
            // Engraved cross outline on ground slab
            h += `<line x1="${cx - 4}" y1="${cy + 5.5}" x2="${cx + 6}" y2="${cy + 5.5}" stroke="#24201b" stroke-width="0.8"/>`;
            h += `<line x1="${cx + 1}" y1="${cy + 4}" x2="${cx + 1}" y2="${cy + 7}" stroke="#24201b" stroke-width="0.8"/>`;
        } else if (groundStyle === 3) {
            // Style 3: Weathered Wooden Board Frame (Dřevěná ohrádka)
            const woodColor = isGraveNeglected ? '#2b1e13' : '#45301e';
            const woodStroke = isGraveNeglected ? '#1a110a' : '#291b10';
            h += `<rect x="${cx - 14}" y="${cy + 2.5}" width="28" height="8" fill="${woodColor}" stroke="${woodStroke}" stroke-width="1.2" rx="0.5"/>`;
            h += `<rect x="${cx - 12}" y="${cy + 4}" width="24" height="5" fill="#38291a"/>`;
            // Wooden corner stakes
            h += `<rect x="${cx - 14}" y="${cy + 1.5}" width="2.5" height="10" fill="#24170d"/>`;
            h += `<rect x="${cx + 11.5}" y="${cy + 1.5}" width="2.5" height="10" fill="#24170d"/>`;
        } else if (groundStyle === 4) {
            // Style 4: Old Sunken / Overgrown Plot (Zarostlý splynutý rov)
            h += `<ellipse cx="${cx}" cy="${cy + 5.5}" rx="14" ry="3.5" fill="#2d3f1d" opacity="0.6"/>`;
            h += `<ellipse cx="${cx - 2}" cy="${cy + 5}" rx="10" ry="2.5" fill="#36291c" opacity="0.5"/>`;
            // Wild grass blades
            h += `<path d="M ${cx - 8} ${cy + 6} Q ${cx - 6} ${cy + 1} ${cx - 4} ${cy + 5}" stroke="#3b5224" stroke-width="1.2" fill="none"/>`;
            h += `<path d="M ${cx + 5} ${cy + 6} Q ${cx + 7} ${cy + 1} ${cx + 9} ${cy + 5}" stroke="#3b5224" stroke-width="1.2" fill="none"/>`;
        } else {
            // Style 5: Gravel & Fieldstone Border (Štěrkové pole s polními kameny)
            h += `<ellipse cx="${cx}" cy="${cy + 5.5}" rx="15" ry="4.5" fill="#3b342c"/>`;
            // Fieldstone pebbles along edge
            h += `<circle cx="${cx - 13}" cy="${cy + 5}" r="2" fill="#595147"/>`;
            h += `<circle cx="${cx - 8}" cy="${cy + 8}" r="1.8" fill="#474037"/>`;
            h += `<circle cx="${cx + 2}" cy="${cy + 8.5}" r="1.6" fill="#524a41"/>`;
            h += `<circle cx="${cx + 10}" cy="${cy + 7}" r="2.2" fill="#403931"/>`;
            h += `<circle cx="${cx + 13}" cy="${cy + 4}" r="1.7" fill="#5e554a"/>`;
        }

        // Tended / Neglected detail overlays (natural medieval greenery, no bright artificial circles)
        if (isGraveNeglected) {
            // Wild weed / moss tufts on neglected graves
            h += `<path d="M ${cx - 9} ${cy + 6} Q ${cx - 7} ${cy - 1} ${cx - 5} ${cy + 5}" stroke="#2e3f1b" stroke-width="1.2" fill="none"/>`;
            h += `<path d="M ${cx + 6} ${cy + 6} Q ${cx + 8} ${cy} ${cx + 10} ${cy + 5}" stroke="#2e3f1b" stroke-width="1.2" fill="none"/>`;
        } else if (cond >= 70 && index % 3 === 0) {
            // Tended quiet wildflower sprig (subtle, natural)
            h += `<path d="M ${cx + 8} ${cy + 6} Q ${cx + 11} ${cy + 2} ${cx + 12} ${cy + 5}" stroke="#3d5225" stroke-width="1" fill="none"/>`;
            h += `<circle cx="${cx + 12}" cy="${cy + 2}" r="1.2" fill="#fef08a"/>`;
        }

        // --- MARKER / CROSS TRANSFORM ---
        const markerTransform = `transform="rotate(${tiltAngle} ${cx} ${cy + 5})"`;
        h += `<g ${markerTransform}>`;

        // Marker Base Ground Shadow
        h += `<ellipse cx="${cx + 1}" cy="${cy + 5.5}" rx="8" ry="3" fill="#000000" opacity="0.35"/>`;

        if (built) {
            // Stone Headstone Variations
            const stoneFill = isGraveNeglected ? '#464038' : 'url(#cemStoneGrad)';
            const stoneStroke = isGraveNeglected ? '#2b2620' : '#453d34';
            
            if (markerStyle === 0 || markerStyle === 1) {
                // Style A: Classic Gothic Arched Stone Slab
                h += `<path d="M ${cx - 8} ${cy + 5} L ${cx - 8} ${cy - 11} A 8 8 0 0 1 ${cx + 8} ${cy - 11} L ${cx + 8} ${cy + 5} Z" fill="${stoneFill}" stroke="${stoneStroke}" stroke-width="1"/>`;
                if (!isGraveNeglected) {
                    h += `<path d="M ${cx - 7} ${cy + 4} L ${cx - 7} ${cy - 10} A 7 7 0 0 1 ${cx + 6} ${cy - 10}" stroke="#c5b9a8" stroke-width="0.8" fill="none" opacity="0.5"/>`;
                }
                // Engraved Cross Relief
                h += `<path d="M ${cx} ${cy - 13} L ${cx} ${cy} M ${cx - 4.5} ${cy - 8.5} L ${cx + 4.5} ${cy - 8.5}" stroke="#29241f" stroke-width="1.4" stroke-linecap="round"/>`;
            } else if (markerStyle === 2 || markerStyle === 3) {
                // Style B: Peaked / Gabled Stele Stone
                h += `<path d="M ${cx - 8} ${cy + 5} L ${cx - 8} ${cy - 8} L ${cx} ${cy - 16} L ${cx + 8} ${cy - 8} L ${cx + 8} ${cy + 5} Z" fill="${stoneFill}" stroke="${stoneStroke}" stroke-width="1"/>`;
                h += `<path d="M ${cx - 7} ${cy - 7.5} L ${cx} ${cy - 14.5} L ${cx + 7} ${cy - 7.5}" stroke="#363028" stroke-width="0.8" fill="none"/>`;
                h += `<text x="${cx}" y="${cy - 2}" font-family="serif" font-size="5" font-weight="bold" fill="#29241f" text-anchor="middle">R.I.P.</text>`;
            } else {
                // Style C: Raised Stone Pedestal / Slab
                h += `<polygon points="${cx - 11},${cy + 3} ${cx + 10},${cy + 3} ${cx + 13},${cy + 6} ${cx - 8},${cy + 6}" fill="${stoneFill}" stroke="${stoneStroke}" stroke-width="1"/>`;
                h += `<polygon points="${cx - 11},${cy + 3} ${cx + 10},${cy + 3} ${cx + 10},${cy + 0.5} ${cx - 11},${cy + 0.5}" fill="#5a5248" stroke="${stoneStroke}" stroke-width="0.8"/>`;
                h += `<line x1="${cx - 4}" y1="${cy + 1.8}" x2="${cx + 4}" y2="${cy + 1.8}" stroke="#29241f" stroke-width="1"/>`;
            }

            if (isGraveNeglected) {
                // Creeping ivy on headstone
                h += `<path d="M ${cx - 8} ${cy + 3} Q ${cx - 4} ${cy - 4} ${cx - 6} ${cy - 11}" stroke="#4a5d32" stroke-width="1.2" fill="none"/>`;
                h += `<circle cx="${cx - 6}" cy="${cy - 6}" r="1.5" fill="#5f7a3e"/>`;
            }
        } else {
            // Wooden Cross Styles
            const crossStroke = isGraveNeglected ? '#332418' : '#5c3d20';
            const crossHighlight = isGraveNeglected ? '#453222' : '#80562e';
            
            if (markerStyle === 4) {
                // Style D: Celtic Ringed Cross
                h += `<circle cx="${cx}" cy="${cy - 7}" r="4.2" fill="none" stroke="${crossStroke}" stroke-width="1.5"/>`;
                h += `<line x1="${cx}" y1="${cy + 6}" x2="${cx}" y2="${cy - 15}" stroke="${crossStroke}" stroke-width="3" stroke-linecap="square"/>`;
                h += `<line x1="${cx - 0.5}" y1="${cy + 5}" x2="${cx - 0.5}" y2="${cy - 14.5}" stroke="${crossHighlight}" stroke-width="1" stroke-linecap="square"/>`;
                h += `<line x1="${cx - 7}" y1="${cy - 7}" x2="${cx + 7}" y2="${cy - 7}" stroke="${crossStroke}" stroke-width="3" stroke-linecap="square"/>`;
            } else if (markerStyle === 2) {
                // Style E: Weathered Timber Cross with Twine Binding
                h += `<line x1="${cx}" y1="${cy + 6}" x2="${cx}" y2="${cy - 14}" stroke="${crossStroke}" stroke-width="3.2" stroke-linecap="square"/>`;
                h += `<line x1="${cx - 6.5}" y1="${cy - 6.5}" x2="${cx + 6.5}" y2="${cy - 6.5}" stroke="${crossStroke}" stroke-width="3" stroke-linecap="square"/>`;
                // Twine rope cross binding
                h += `<line x1="${cx - 2.5}" y1="${cy - 9}" x2="${cx + 2.5}" y2="${cy - 4}" stroke="#a38259" stroke-width="1"/>`;
                h += `<line x1="${cx - 2.5}" y1="${cy - 4}" x2="${cx + 2.5}" y2="${cy - 9}" stroke="#a38259" stroke-width="1"/>`;
            } else {
                // Style F: Standard Medieval Oak Cross
                h += `<line x1="${cx}" y1="${cy + 6}" x2="${cx}" y2="${cy - 14}" stroke="${crossStroke}" stroke-width="3" stroke-linecap="square"/>`;
                h += `<line x1="${cx - 0.5}" y1="${cy + 5}" x2="${cx - 0.5}" y2="${cy - 13.5}" stroke="${crossHighlight}" stroke-width="1" stroke-linecap="square"/>`;
                h += `<line x1="${cx - 7}" y1="${cy - 7}" x2="${cx + 7}" y2="${cy - 7}" stroke="${crossStroke}" stroke-width="3" stroke-linecap="square"/>`;
                h += `<line x1="${cx - 6.5}" y1="${cy - 7.5}" x2="${cx + 6.5}" y2="${cy - 7.5}" stroke="${crossHighlight}" stroke-width="1" stroke-linecap="square"/>`;
                h += `<circle cx="${cx}" cy="${cy - 7}" r="1.2" fill="#1c130b"/>`;
            }
        }
        h += `</g>`;

        // Votive Candle / Svíčka (lit for recent or tended graves at night)
        const lit = !isGraveNeglected && (isRecent || (isNight && (timestamp % 2 === 0)));
        if (lit) {
            const candleX = cx + 11;
            const candleY = cy + 1;
            
            // Soft Radial Outer Glow
            h += `<circle cx="${candleX}" cy="${candleY - 1}" r="14" fill="url(#cemCandleGlow)" opacity="${isNight ? '0.8' : '0.45'}"/>`;
            // Glass Votive Jar
            h += `<rect x="${candleX - 2.5}" y="${candleY + 1}" width="5" height="6.5" fill="#dc2626" opacity="0.85" rx="1"/>`;
            h += `<rect x="${candleX - 2}" y="${candleY + 1.5}" width="1.5" height="5.5" fill="#fca5a5" opacity="0.4" rx="0.5"/>`;
            // Candle Flame
            h += `<ellipse cx="${candleX}" cy="${candleY - 1}" rx="1.6" ry="2.8" fill="#fbbf24"/>`;
            h += `<ellipse cx="${candleX}" cy="${candleY - 1}" rx="0.8" ry="1.6" fill="#ffffff"/>`;
        }

        return h;
    },

    renderCemeteryScene: function (cem, lang, isExpanded) {
        const env = this._getCemeteryEnv();
        const graves = cem.graves || [];
        const builtCount = graves.filter(g => g.nahrobek).length;
        const chapelOn = graves.length > 0 && (builtCount / graves.length) >= this.CEMETERY_CHAPEL_RATIO;
        const neglected = (cem.condition != null ? cem.condition : 100) < 40;
        const cond = cem.condition != null ? cem.condition : 100;
        const recentMs = this.CEMETERY_RECENT_DAYS * 24 * 60 * 60 * 1000;
        const now = Date.now();

        const viewBoxHeight = isExpanded ? 230 : 120;

        // Sky colors
        let skyTop = '#13284c', skyMid = '#1e3a8a', skyBottom = '#93c5fd';
        if (env.isNight) { skyTop = '#050b1a'; skyMid = '#0d182e'; skyBottom = '#1a273c'; }
        else if (env.timeSlot === 'morning') { skyTop = '#1a0927'; skyMid = '#6b1c43'; skyBottom = '#f59e0b'; }
        else if (env.timeSlot === 'evening') { skyTop = '#0f0c29'; skyMid = '#4a154b'; skyBottom = '#ea580c'; }
        else if (env.isSnow) { skyTop = '#1e293b'; skyMid = '#334155'; skyBottom = '#94a3b8'; }
        else if (env.condition === 'rain') { skyTop = '#111827'; skyMid = '#1f2937'; skyBottom = '#4b5563'; }
        else if (env.isCloudy) { skyTop = '#1e293b'; skyMid = '#475569'; skyBottom = '#94a3b8'; }

        // Ground colors
        let ground1 = '#385723', ground2 = '#233b15';
        if (env.isNight) { ground1 = '#101d13'; ground2 = '#08110a'; }
        else if (env.isSnow) { ground1 = '#e2e8f0'; ground2 = '#cbd5e1'; }
        else if (env.timeSlot === 'morning' || env.timeSlot === 'evening') { ground1 = '#283b1c'; ground2 = '#172710'; }

        // Path colors
        let pathColor = env.isNight ? '#2a221b' : (env.isSnow ? '#94a3b8' : '#736048');

        // Celestial (Sun / Moon) — plynula draha po obloze dle presne herni
        // hodiny (env.hourFrac), NE 4 pevne pozice dle hruby timeSlot kosiku
        // (bugfix 30.8.2026 — v poledne sedelo slunce u prave zdi misto
        // uprostred nad kapli). Vychod ~5h, poledne ~12:30 (vrchol uprostred),
        // zapad ~20h.
        let celestialSvg = '';
        const sunriseH = 5, sunsetH = 20, dayLen = sunsetH - sunriseH, nightLen = 24 - dayLen;
        if (env.isNight) {
            const nightHour = env.hourFrac >= sunsetH ? env.hourFrac - sunsetH : env.hourFrac + (24 - sunsetH);
            const tn = Math.max(0, Math.min(1, nightHour / nightLen));
            const moonX = 60 + tn * 560;
            const moonY = 15 + (1 - Math.sin(tn * Math.PI)) * 53;
            celestialSvg = `
                <!-- Moon Glow -->
                <circle cx="${moonX}" cy="${moonY}" r="28" fill="#f8fafc" opacity="0.06"/>
                <circle cx="${moonX}" cy="${moonY}" r="18" fill="#f8fafc" opacity="0.12"/>
                <circle cx="${moonX}" cy="${moonY}" r="11" fill="#f1f5f9"/>
                <circle cx="${moonX + 5}" cy="${moonY - 3}" r="9.5" fill="url(#cemSky)"/>
            `;
        } else if (env.condition !== 'rain' && !env.isCloudy) {
            const t = Math.max(0, Math.min(1, (env.hourFrac - sunriseH) / dayLen));
            const sunX = 60 + t * 560;
            const sunY = 15 + (1 - Math.sin(t * Math.PI)) * 53;
            let core = '#ffffff', glowOuter = '#fde047', glowMid = '#fef08a';
            if (env.timeSlot === 'morning') { core = '#fef9c3'; glowOuter = '#fde047'; glowMid = '#fef08a'; }
            else if (env.timeSlot === 'evening') { core = '#ffedd5'; glowOuter = '#f97316'; glowMid = '#fdba74'; }
            celestialSvg = `
                <circle cx="${sunX}" cy="${sunY}" r="36" fill="${glowOuter}" opacity="0.2"/>
                <circle cx="${sunX}" cy="${sunY}" r="20" fill="${glowMid}" opacity="0.4"/>
                <circle cx="${sunX}" cy="${sunY}" r="12" fill="${core}"/>
            `;
        }

        // Stars Field (Night only)
        const starCoords = [
            { x: 25, y: 10 }, { x: 75, y: 22 }, { x: 135, y: 12 }, { x: 195, y: 28 },
            { x: 255, y: 8 },  { x: 315, y: 18 }, { x: 385, y: 10 }, { x: 445, y: 24 },
            { x: 495, y: 8 },  { x: 525, y: 28 }, { x: 595, y: 14 }, { x: 645, y: 22 },
            { x: 160, y: 34 }, { x: 410, y: 35 }, { x: 620, y: 38 }
        ];
        const starsSvg = env.isNight ? starCoords.map((s, idx) =>
            `<circle cx="${s.x}" cy="${s.y}" r="${(idx % 4 === 0 ? 1.5 : 1)}" fill="#ffffff" opacity="${0.35 + (idx % 5) * 0.14}"/>`
        ).join('') : '';

        // Clouds
        const cloudsSvg = (!env.isNight && (env.isCloudy || env.condition === 'rain' || env.timeSlot === 'day')) ? `
            <path d="M 110 32 Q 130 18 155 24 Q 175 16 195 26 Q 215 22 220 34 Q 225 46 205 48 H 105 Q 95 38 110 32 Z" fill="${env.condition === 'rain' ? 'rgba(30, 41, 59, 0.75)' : 'rgba(255, 255, 255, 0.65)'}"/>
            <path d="M 430 24 Q 450 12 475 18 Q 495 8 515 20 Q 535 16 540 28 Q 545 40 525 44 H 425 Q 415 32 430 24 Z" fill="${env.condition === 'rain' ? 'rgba(30, 41, 59, 0.65)' : 'rgba(255, 255, 255, 0.55)'}"/>
        ` : '';

        // Atmospheric Weather Overlays & Particles
        let weatherOverlay = '';
        if (env.isSnow) {
            for (let s = 0; s < 32; s++) {
                const sx = (s * 21) % 670 + 5;
                const sy = (s * 15) % 180 + 8;
                weatherOverlay += `<circle cx="${sx}" cy="${sy}" r="${(s % 3 === 0 ? 2 : 1.2)}" fill="#ffffff" opacity="0.85"/>`;
            }
        } else if (env.condition === 'rain') {
            for (let r = 0; r < 28; r++) {
                const rx = (r * 25) % 670 + 5;
                const ry = (r * 13) % 180 + 8;
                weatherOverlay += `<line x1="${rx}" y1="${ry}" x2="${rx - 7}" y2="${ry + 20}" stroke="rgba(186, 230, 253, 0.4)" stroke-width="1.2"/>`;
            }
        } else if (env.isFog) {
            weatherOverlay += `
                <rect x="0" y="55" width="680" height="70" fill="url(#cemFogGrad)" opacity="0.65"/>
            `;
        } else if (env.isNight) {
            // Fireflies on clear warm nights
            const fireflyCoords = [
                { x: 120, y: 95 }, { x: 220, y: 110 }, { x: 450, y: 100 },
                { x: 530, y: 115 }, { x: 180, y: 140 }, { x: 490, y: 150 }
            ];
            weatherOverlay += fireflyCoords.map(f => `
                <circle cx="${f.x}" cy="${f.y}" r="6" fill="#fbbf24" opacity="0.15"/>
                <circle cx="${f.x}" cy="${f.y}" r="1.5" fill="#fef08a"/>
            `).join('');
        }

        // Chapel Architecture (Positioned with proper upper edge padding & distinct window/door separation)
        const windowGlow = (env.isNight || env.condition === 'rain' || env.timeSlot === 'evening') ? `
            <!-- Light Spill Cone -->
            <polygon points="340,49 310,78 370,78" fill="url(#cemWindowSpill)" opacity="0.6"/>
            <!-- Window Glow -->
            <circle cx="340" cy="46" r="12" fill="#f59e0b" opacity="0.4"/>
            <path d="M 334 50 V 43 A 6 6 0 0 1 346 43 V 50 Z" fill="#fbbf24"/>
        ` : `
            <path d="M 334 50 V 43 A 6 6 0 0 1 346 43 V 50 Z" fill="#60a5fa" opacity="0.75"/>
        `;

        const chapelSvg = `
            <g id="cemChapel">
                <!-- Main Chapel Body (Wider & Taller stone facade) -->
                <rect x="296" y="38" width="88" height="40" fill="${env.isNight ? '#1e1814' : '#473d34'}" stroke="${env.isNight ? '#100c09' : '#2b231c'}" stroke-width="1"/>
                <!-- Quoins / Corner stones -->
                <rect x="296" y="38" width="4" height="6" fill="#2d261f"/>
                <rect x="296" y="48" width="4" height="6" fill="#2d261f"/>
                <rect x="296" y="58" width="4" height="6" fill="#2d261f"/>
                <rect x="296" y="68" width="4" height="6" fill="#2d261f"/>
                <rect x="380" y="38" width="4" height="6" fill="#2d261f"/>
                <rect x="380" y="48" width="4" height="6" fill="#2d261f"/>
                <rect x="380" y="58" width="4" height="6" fill="#2d261f"/>
                <rect x="380" y="68" width="4" height="6" fill="#2d261f"/>

                <!-- Roof -->
                <path d="M 288 38 L 340 14 L 392 38 Z" fill="${env.isNight ? '#140f0c' : '#2d231a'}"/>
                <!-- Roof shingle lines -->
                <path d="M 300 32 L 380 32 M 312 25 L 368 25 M 325 19 L 355 19" stroke="${env.isNight ? '#0a0806' : '#1c1510'}" stroke-width="0.8"/>
                ${env.isSnow ? `<path d="M 286 38 L 340 13 L 394 38 Q 340 22 286 38 Z" fill="#f8fafc"/>` : ''}

                <!-- Spire Bell Tower & Cross -->
                <rect x="333" y="14" width="14" height="11" fill="${env.isNight ? '#17120e' : '#382f28'}"/>
                <path d="M 330 14 L 340 5 L 350 14 Z" fill="${env.isNight ? '#100c09' : '#241d18'}"/>
                <!-- Golden Spire Cross (Proper Christian proportions with longer upward/downward heading post) -->
                <line x1="340" y1="0" x2="340" y2="12" stroke="#c5a059" stroke-width="2.2" stroke-linecap="square"/>
                <line x1="334" y1="4" x2="346" y2="4" stroke="#c5a059" stroke-width="2.2" stroke-linecap="square"/>

                <!-- Bell in belfry -->
                <ellipse cx="340" cy="19" rx="2.5" ry="3" fill="#d97706" opacity="0.8"/>

                <!-- Gothic Window on Wall Facade -->
                ${windowGlow}
                <!-- Window Tracery -->
                <path d="M 334 50 V 43 A 6 6 0 0 1 346 43 V 50 Z" stroke="#241d18" stroke-width="1" fill="none"/>
                <line x1="340" y1="37" x2="340" y2="50" stroke="#241d18" stroke-width="1"/>
                <line x1="334" y1="45" x2="346" y2="45" stroke="#241d18" stroke-width="1"/>

                <!-- Ground Level Double Wooden Door (Positioned cleanly below the window) -->
                <path d="M 328 78 V 60 A 12 12 0 0 1 352 60 V 78 Z" fill="${env.isNight ? '#0a0806' : '#1f160f'}"/>
                <path d="M 330 78 V 62 A 10 10 0 0 1 350 62 V 78 Z" fill="${env.isNight ? '#140f0b' : '#332419'}"/>
                <!-- Seam line between double doors -->
                <line x1="340" y1="62" x2="340" y2="78" stroke="${env.isNight ? '#0a0806' : '#1a120c'}" stroke-width="0.8"/>
                <!-- Iron door strap hinges -->
                <line x1="330" y1="65" x2="338" y2="65" stroke="#000000" stroke-width="1"/>
                <line x1="342" y1="65" x2="350" y2="65" stroke="#000000" stroke-width="1"/>
                <line x1="330" y1="74" x2="338" y2="74" stroke="#000000" stroke-width="1"/>
                <line x1="342" y1="74" x2="350" y2="74" stroke="#000000" stroke-width="1"/>
                <!-- Brass door knobs -->
                <circle cx="338" cy="70" r="1" fill="#c5a059"/>
                <circle cx="342" cy="70" r="1" fill="#c5a059"/>
            </g>
        `;

        // Stone Wall & Creeping Ivy
        const wallSvg = `
            <g id="cemWall">
                <!-- Main Stone Wall -->
                <rect x="0" y="70" width="680" height="14" fill="${env.isNight ? '#16120d' : '#54493d'}"/>
                <!-- Wall Coping Top -->
                <rect x="0" y="67" width="680" height="4" fill="${env.isNight ? '#261f18' : '#706354'}"/>
                <line x1="0" y1="71" x2="680" y2="71" stroke="${env.isNight ? '#0c0a07' : '#3b3228'}" stroke-width="0.8"/>
                
                <!-- Masonry mortar texture -->
                <path d="M 0 77 H 680 M 50 71 V 77 M 120 77 V 84 M 190 71 V 77 M 260 77 V 84 M 420 71 V 77 M 490 77 V 84 M 560 71 V 77 M 630 77 V 84" stroke="${env.isNight ? '#0d0b08' : '#383027'}" stroke-width="0.8"/>

                ${env.isSnow ? `<rect x="0" y="66" width="680" height="3" fill="#f8fafc"/>` : ''}

                <!-- Gate Pillars -->
                <rect x="294" y="63" width="10" height="21" fill="${env.isNight ? '#120e0a' : '#3d342b'}"/>
                <rect x="292" y="61" width="14" height="3" fill="${env.isNight ? '#211a13' : '#574a3e'}"/>
                
                <rect x="376" y="63" width="10" height="21" fill="${env.isNight ? '#120e0a' : '#3d342b'}"/>
                <rect x="374" y="61" width="14" height="3" fill="${env.isNight ? '#211a13' : '#574a3e'}"/>

                <!-- Wrought Iron Gate Arch & Scrollwork over central path -->
                <path d="M 299 62 Q 340 46 381 62" stroke="${env.isNight ? '#0a0806' : '#261e16'}" stroke-width="2" fill="none"/>
                <line x1="310" y1="62" x2="310" y2="57" stroke="${env.isNight ? '#0a0806' : '#261e16'}" stroke-width="1.2"/>
                <line x1="322" y1="62" x2="322" y2="53" stroke="${env.isNight ? '#0a0806' : '#261e16'}" stroke-width="1.2"/>
                <line x1="334" y1="62" x2="334" y2="50" stroke="${env.isNight ? '#0a0806' : '#261e16'}" stroke-width="1.2"/>
                <line x1="346" y1="62" x2="346" y2="50" stroke="${env.isNight ? '#0a0806' : '#261e16'}" stroke-width="1.2"/>
                <line x1="358" y1="62" x2="358" y2="53" stroke="${env.isNight ? '#0a0806' : '#261e16'}" stroke-width="1.2"/>
                <line x1="370" y1="62" x2="370" y2="57" stroke="${env.isNight ? '#0a0806' : '#261e16'}" stroke-width="1.2"/>
                <!-- Iron Cross in center of arch -->
                <line x1="340" y1="44" x2="340" y2="52" stroke="#c5a059" stroke-width="1.5"/>
                <line x1="336" y1="47" x2="344" y2="47" stroke="#c5a059" stroke-width="1.5"/>

                <!-- Creeping Ivy on Wall -->
                <path d="M 20 84 Q 30 72 45 76 Q 60 70 75 80" stroke="#364b22" stroke-width="1.5" fill="none"/>
                <circle cx="32" cy="74" r="1.5" fill="#4d6b30"/>
                <circle cx="48" cy="74" r="1.5" fill="#4d6b30"/>
                <circle cx="62" cy="72" r="1.5" fill="#4d6b30"/>

                <path d="M 600 84 Q 615 70 635 75 Q 650 68 665 82" stroke="#364b22" stroke-width="1.5" fill="none"/>
                <circle cx="612" cy="72" r="1.5" fill="#4d6b30"/>
                <circle cx="638" cy="72" r="1.5" fill="#4d6b30"/>
            </g>
        `;

        // Beautiful Multi-layered Trees & Cypresses
        const treeNight = env.isNight;
        const leafGrad = treeNight ? 'url(#cemTreeDark)' : 'url(#cemTreeGrad)';
        const cypressGrad = treeNight ? 'url(#cemCypressDark)' : 'url(#cemCypressGrad)';
        
        const treesSvg = `
            <g id="cemTrees">
                <!-- Background Left Cypress (Smaller/Darker for depth) -->
                <path d="M 28 84 Q 22 50 32 26 Q 42 50 36 84 Z" fill="${treeNight ? '#08120b' : '#1d3318'}"/>

                <!-- Main Left Pine/Cypress Tree (With solid visible trunk connecting to ground) -->
                <g id="leftCypress">
                    <!-- Solid Wooden Trunk extending down behind stone wall to ground -->
                    <path d="M 57 84 L 57 32 L 67 32 L 67 84 Z" fill="${treeNight ? '#140d07' : '#3b2513'}"/>
                    <line x1="60" y1="84" x2="60" y2="32" stroke="${treeNight ? '#211409' : '#57361b'}" stroke-width="1.2"/>
                    
                    <!-- Overlapping Foliage Canopy Tiers (Seamless overlap, zero gaps!) -->
                    <!-- Tier 1 (Bottom Crown) -->
                    <path d="M 36 78 Q 62 56 88 78 Q 62 82 36 78 Z" fill="${cypressGrad}"/>
                    <!-- Tier 2 (Middle Crown) -->
                    <path d="M 40 64 Q 62 44 84 64 Q 62 68 40 64 Z" fill="${cypressGrad}"/>
                    <!-- Tier 3 (Upper Crown) -->
                    <path d="M 45 48 Q 62 26 79 48 Q 62 52 45 48 Z" fill="${cypressGrad}"/>
                    <!-- Tier 4 (Top Spire) -->
                    <path d="M 50 30 Q 62 10 74 30 Q 62 33 50 30 Z" fill="${cypressGrad}"/>
                    ${env.isSnow ? `<path d="M 50 30 Q 62 10 74 30 Q 62 24 50 30 Z" fill="#f8fafc" opacity="0.85"/>` : ''}
                </g>

                <!-- Bushy Yew / Shrub near left wall -->
                <path d="M 80 84 Q 72 65 88 62 Q 95 55 105 65 Q 115 72 108 84 Z" fill="${treeNight ? '#0d1a0f' : '#284220'}"/>

                <!-- Right Perimeter: Ancient Weeping Oak / Yew -->
                <g id="rightOak">
                    <!-- Trunk extending down to ground -->
                    <path d="M 622 84 Q 625 65 628 50 Q 640 45 648 42" stroke="#2b1c10" stroke-width="7" fill="none" stroke-linecap="round"/>
                    <path d="M 628 56 Q 615 48 605 45" stroke="#2b1c10" stroke-width="4" fill="none" stroke-linecap="round"/>
                    
                    <!-- Foliage Clusters -->
                    <path d="M 590 52 Q 575 35 595 24 Q 615 15 635 25 Q 655 18 668 35 Q 675 52 650 62 Q 625 68 590 52 Z" fill="${leafGrad}"/>
                    <path d="M 605 42 Q 590 28 610 20 Q 630 14 645 24 Q 660 30 648 45 Z" fill="${treeNight ? '#162e1c' : '#4d7036'}" opacity="0.6"/>
                    <circle cx="600" cy="38" r="14" fill="${treeNight ? '#0f2113' : '#2c471f'}"/>
                    <circle cx="640" cy="32" r="16" fill="${treeNight ? '#0f2113' : '#2c471f'}"/>

                    ${env.isSnow ? `
                        <path d="M 595 24 Q 615 15 635 25 Q 655 18 668 35 Q 630 22 595 24 Z" fill="#f8fafc"/>
                    ` : ''}
                </g>

                <!-- Background Right Cypress -->
                <path d="M 565 84 Q 558 52 568 32 Q 578 52 571 84 Z" fill="${treeNight ? '#09140c' : '#1f381a'}"/>
            </g>
        `;

        // Mounds & Grave Markers
        const coords = isExpanded ? this.CEMETERY_MAP_COORDS_EXPANDED : this.CEMETERY_MAP_COORDS_COLLAPSED;
        const slotsCount = isExpanded ? this.CEMETERY_MAP_SLOTS : 6;
        const shown = graves.slice().reverse().slice(0, slotsCount);

        let gravesSvg = '';
        shown.forEach((g, i) => {
            const c = coords[i];
            if (!c) return;
            const isRecent = (now - g.ts) < recentMs;
            const graveSvg = this._getCemGraveSvg(c.x, c.y, !!g.nahrobek, isRecent, env.isNight, neglected, cond, g.ts, c.tilt, i);
            gravesSvg += `<g onclick="Game.showGraveDetail(${g.ts}, 'cemetery')" style="cursor:pointer;">${graveSvg}</g>`;
        });

        // Path (Tapered Perspective Cobblestone Path)
        const pathEndY = isExpanded ? 230 : 120;
        const pathSvg = `
            <g id="cemPath">
                <polygon points="328,78 352,78 385,${pathEndY} 295,${pathEndY}" fill="${pathColor}"/>
                <!-- Cobblestone / Gravel detail lines -->
                <path d="M 320,${pathEndY - 20} Q 340,${pathEndY - 22} 360,${pathEndY - 20} M 315,${pathEndY - 45} Q 340,${pathEndY - 47} 365,${pathEndY - 45} M 325,100 Q 340,99 355,100" stroke="${env.isNight ? '#17120e' : '#574836'}" stroke-width="1" stroke-dasharray="3,3" fill="none" opacity="0.6"/>
                <!-- Path Edge Shadow -->
                <line x1="328" y1="78" x2="295" y2="${pathEndY}" stroke="#000000" stroke-width="1.5" opacity="0.3"/>
                <line x1="352" y1="78" x2="385" y2="${pathEndY}" stroke="#000000" stroke-width="1.5" opacity="0.3"/>
            </g>
        `;

        return `
            <svg width="100%" viewBox="0 0 680 ${viewBoxHeight}" role="img" style="display:block; border-radius:8px 8px 0 0;">
                <defs>
                    <linearGradient id="cemSky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="${skyTop}"/>
                        <stop offset="50%" stop-color="${skyMid}"/>
                        <stop offset="100%" stop-color="${skyBottom}"/>
                    </linearGradient>
                    <linearGradient id="cemGround" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="${ground1}"/>
                        <stop offset="100%" stop-color="${ground2}"/>
                    </linearGradient>
                    <linearGradient id="cemTreeGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="${env.timeSlot==='morning'||env.timeSlot==='evening'?'#4d6e2a':'#3b5c23'}"/>
                        <stop offset="100%" stop-color="#1b3310"/>
                    </linearGradient>
                    <linearGradient id="cemTreeDark" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#1a3322"/>
                        <stop offset="100%" stop-color="#09140b"/>
                    </linearGradient>
                    <linearGradient id="cemCypressGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="#4d7036"/>
                        <stop offset="40%" stop-color="#2d4a1f"/>
                        <stop offset="100%" stop-color="#192e10"/>
                    </linearGradient>
                    <linearGradient id="cemCypressDark" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stop-color="#264733"/>
                        <stop offset="100%" stop-color="#0b170f"/>
                    </linearGradient>
                    <linearGradient id="cemStoneGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#9e9384"/>
                        <stop offset="100%" stop-color="#6e6456"/>
                    </linearGradient>
                    <linearGradient id="cemFogGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#cbd5e1" stop-opacity="0.0"/>
                        <stop offset="50%" stop-color="#e2e8f0" stop-opacity="0.5"/>
                        <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.0"/>
                    </linearGradient>
                    <radialGradient id="cemWindowSpill" cx="50%" cy="0%" r="100%">
                        <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.4"/>
                        <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.0"/>
                    </radialGradient>
                    <radialGradient id="cemCandleGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stop-color="#fef08a" stop-opacity="0.9"/>
                        <stop offset="40%" stop-color="#f59e0b" stop-opacity="0.4"/>
                        <stop offset="100%" stop-color="#d97706" stop-opacity="0.0"/>
                    </radialGradient>
                </defs>

                <!-- Sky Background -->
                <rect x="0" y="0" width="680" height="${viewBoxHeight}" fill="url(#cemSky)"/>
                ${starsSvg}
                ${celestialSvg}
                ${cloudsSvg}

                <!-- Architecture & Wall & Background Trees -->
                ${treesSvg}
                ${wallSvg}
                ${chapelSvg}

                <!-- Ground -->
                <rect x="0" y="78" width="680" height="${viewBoxHeight - 78}" fill="url(#cemGround)"/>
                ${pathSvg}

                <!-- Atmospheric Overlays -->
                ${weatherOverlay}

                <!-- Graves -->
                ${gravesSvg}
            </svg>
        `;
    },

    // ── RAJSKY DVUR: mapova vizualizace (mirror Hrbitov V1, ale bez znacek —
    // bezejmenne hroby prostych mnichu, ctvercovy dvur s krizovymi cestickami,
    // kasnou a lavatoriem, zadna kaple/brana). Zadano 30.8.2026. ──
    CLOISTER_MAP_SLOTS: 10,
    CLOISTER_MAP_COORDS_EXPANDED: [
        { x: 95,  y: 60 },  { x: 170, y: 75 },  { x: 250, y: 62 },
        { x: 430, y: 62 },  { x: 510, y: 75 },  { x: 585, y: 60 },
        { x: 120, y: 155 }, { x: 220, y: 165 },
        { x: 460, y: 165 }, { x: 560, y: 155 }
    ],
    CLOISTER_MAP_COORDS_COLLAPSED: [
        { x: 150, y: 40 }, { x: 520, y: 40 },
        { x: 150, y: 82 }, { x: 520, y: 82 }
    ],

    // Bezejmenny hrob prosteho mnicha — jen hlina/drn, zadny kriz ani nahrobek
    // (visitatio-reference: "hroby byly u prostych bratru velmi casto zcela
    // bezejmenne"). Styl odvozen z timestamp hrobu, NE z pozice/indexu —
    // stejna stabilita jako oprava Hrbitova 30.8.2026.
    _getCloisterGraveSvg: function (cx, cy, isNight, ts) {
        let h = '';
        const timestamp = ts != null ? ts : 0;
        const groundStyle = Math.abs(timestamp) % 6;

        h += `<ellipse cx="${cx + 1}" cy="${cy + 7}" rx="16" ry="5" fill="${isNight ? '#050a06' : '#121a0d'}" opacity="0.4"/>`;

        if (groundStyle === 0) {
            const stoneBorder = isNight ? '#221d17' : '#4a4238';
            const earthFill = isNight ? '#1c1712' : '#3d3023';
            h += `<rect x="${cx - 13}" y="${cy + 2}" width="26" height="8" fill="${stoneBorder}" rx="1"/>`;
            h += `<rect x="${cx - 11}" y="${cy + 3.2}" width="22" height="5.5" fill="${earthFill}" rx="0.5"/>`;
        } else if (groundStyle === 1) {
            const moundColor = isNight ? '#2e2517' : '#4a3826';
            const moundShadow = isNight ? '#181209' : '#2d1f14';
            h += `<ellipse cx="${cx}" cy="${cy + 5.5}" rx="15" ry="4.5" fill="${moundShadow}"/>`;
            h += `<ellipse cx="${cx}" cy="${cy + 4}" rx="13" ry="3.5" fill="${moundColor}"/>`;
        } else if (groundStyle === 2) {
            const slabColor = isNight ? '#332e28' : '#524a40';
            const slabSide = isNight ? '#1e1a16' : '#332e28';
            h += `<polygon points="${cx - 13},${cy + 3} ${cx + 11},${cy + 3} ${cx + 14},${cy + 7} ${cx - 10},${cy + 7}" fill="${slabColor}" stroke="#1e1a16" stroke-width="0.7"/>`;
            h += `<polygon points="${cx - 10},${cy + 7} ${cx + 14},${cy + 7} ${cx + 14},${cy + 8.3} ${cx - 10},${cy + 8.3}" fill="${slabSide}"/>`;
        } else if (groundStyle === 3) {
            const woodColor = isNight ? '#241a10' : '#45301e';
            const woodStroke = isNight ? '#160e08' : '#291b10';
            h += `<rect x="${cx - 12}" y="${cy + 2.5}" width="24" height="7" fill="${woodColor}" stroke="${woodStroke}" stroke-width="1" rx="0.5"/>`;
            h += `<rect x="${cx - 10.5}" y="${cy + 3.8}" width="21" height="4.5" fill="#38291a"/>`;
        } else if (groundStyle === 4) {
            h += `<ellipse cx="${cx}" cy="${cy + 5}" rx="12" ry="3" fill="#2d3f1d" opacity="0.55"/>`;
            h += `<ellipse cx="${cx - 2}" cy="${cy + 4.5}" rx="8" ry="2" fill="#36291c" opacity="0.45"/>`;
        } else {
            h += `<ellipse cx="${cx}" cy="${cy + 5}" rx="13" ry="4" fill="#3b342c"/>`;
            h += `<circle cx="${cx - 11}" cy="${cy + 4.5}" r="1.6" fill="#595147"/>`;
            h += `<circle cx="${cx + 9}" cy="${cy + 6}" r="1.8" fill="#403931"/>`;
        }

        // Vzacna tise rostouci travina — deterministicky z timestamp, zadna
        // individualni oznaceni (svicka/vyznameni), to sem nepatri.
        if (Math.abs(Math.floor(timestamp / 11)) % 5 === 0) {
            h += `<path d="M ${cx + 7} ${cy + 5} Q ${cx + 9} ${cy + 1} ${cx + 10} ${cy + 4}" stroke="#3d5225" stroke-width="1" fill="none"/>`;
        }

        return h;
    },

    renderCloisterScene: function (cem, lang, isExpanded) {
        const env = this._getCemeteryEnv();
        const graves = (cem && cem.graves) || [];
        const viewBoxHeight = isExpanded ? 230 : 120;
        const w = 680, hgt = viewBoxHeight, border = 40;

        let stoneMain = '#54493d', stoneDark = '#3b3228', grassMain = '#385723', grassDark = '#233b15';
        if (env.isNight) { stoneMain = '#221d17'; stoneDark = '#100c09'; grassMain = '#101d13'; grassDark = '#08110a'; }
        else if (env.isSnow) { grassMain = '#e2e8f0'; grassDark = '#cbd5e1'; }
        else if (env.timeSlot === 'morning' || env.timeSlot === 'evening') { grassMain = '#283b1c'; grassDark = '#172710'; }
        let pathColor = env.isNight ? '#2a221b' : (env.isSnow ? '#94a3b8' : '#736048');

        // Atmosfericke prekryvy — sdileno s Hrbitovem po vzoru, ale zadna obloha/
        // hvezdy/celestialni telesa: Rajsky dvur je uzavreny vnitrni prostor.
        let weatherOverlay = '';
        if (env.isSnow) {
            for (let s = 0; s < 18; s++) {
                const sx = (s * 24) % (w - border * 2) + border + 5;
                const sy = (s * 13) % (hgt - border * 2 - 10) + border + 5;
                weatherOverlay += `<circle cx="${sx}" cy="${sy}" r="${(s % 3 === 0 ? 1.8 : 1)}" fill="#ffffff" opacity="0.8"/>`;
            }
        } else if (env.condition === 'rain') {
            for (let r = 0; r < 16; r++) {
                const rx = (r * 30) % (w - border * 2) + border + 5;
                const ry = (r * 11) % (hgt - border * 2 - 10) + border + 5;
                weatherOverlay += `<line x1="${rx}" y1="${ry}" x2="${rx - 6}" y2="${ry + 16}" stroke="rgba(186, 230, 253, 0.35)" stroke-width="1"/>`;
            }
        } else if (env.isFog) {
            weatherOverlay += `<rect x="${border}" y="${border}" width="${w - border * 2}" height="${hgt - border * 2}" fill="url(#cloisterFogGrad)" opacity="0.4"/>`;
        }

        const coords = isExpanded ? this.CLOISTER_MAP_COORDS_EXPANDED : this.CLOISTER_MAP_COORDS_COLLAPSED;
        const slotsCount = isExpanded ? this.CLOISTER_MAP_SLOTS : 4;
        const shown = graves.slice().reverse().slice(0, slotsCount);
        let gravesSvg = '';
        shown.forEach((g, i) => {
            const c = coords[i];
            if (!c) return;
            gravesSvg += NecrologySystem.garthGraveGroup(g, this._getCloisterGraveSvg(c.x, c.y, env.isNight, g.ts), c.x, c.y);
        });

        // Ambit — krizova chodba rami dvur ze vsech 4 stran, sloupky po obvodu
        let ambitSvg = `<rect x="0" y="0" width="${w}" height="${hgt}" fill="${stoneMain}"/>`;
        ambitSvg += `<rect x="${border}" y="${border}" width="${w - border * 2}" height="${hgt - border * 2}" fill="url(#cloisterGrass)"/>`;
        const colSpacing = 42;
        for (let cx0 = border + 14; cx0 < w - border; cx0 += colSpacing) {
            ambitSvg += `<rect x="${cx0}" y="${border - 10}" width="5" height="10" fill="${stoneDark}"/>`;
            ambitSvg += `<rect x="${cx0}" y="${hgt - border}" width="5" height="10" fill="${stoneDark}"/>`;
        }
        for (let cy0 = border + 14; cy0 < hgt - border; cy0 += colSpacing) {
            ambitSvg += `<rect x="${border - 10}" y="${cy0}" width="10" height="5" fill="${stoneDark}"/>`;
            ambitSvg += `<rect x="${w - border}" y="${cy0}" width="10" height="5" fill="${stoneDark}"/>`;
        }

        // Krizove cesticky
        const pathW = 26;
        let pathSvg = `<rect x="${w / 2 - pathW / 2}" y="${border}" width="${pathW}" height="${hgt - border * 2}" fill="${pathColor}"/>`;
        pathSvg += `<rect x="${border}" y="${hgt / 2 - pathW / 2}" width="${w - border * 2}" height="${pathW}" fill="${pathColor}"/>`;

        // Kasna uprostred, kde se cesticky krizi
        const fx = w / 2, fy = hgt / 2;
        const fountainSvg = `
            <ellipse cx="${fx + 1}" cy="${fy + 9}" rx="20" ry="6" fill="#000000" opacity="0.25"/>
            <ellipse cx="${fx}" cy="${fy}" rx="19" ry="10" fill="${stoneDark}"/>
            <ellipse cx="${fx}" cy="${fy - 1.5}" rx="15" ry="7.5" fill="#3d7a9e" opacity="0.75"/>
            <ellipse cx="${fx}" cy="${fy - 3}" rx="8" ry="4" fill="#7fb8d6" opacity="0.5"/>
            <rect x="${fx - 2.5}" y="${fy - 14}" width="5" height="12" fill="${stoneDark}"/>
            <circle cx="${fx}" cy="${fy - 15}" r="3" fill="${stoneDark}"/>
        `;

        // Lavatorium — kamenna mušle ve zdi jizni chodby, mimo stred
        const lx = border + 90, ly = hgt - border;
        const lavatoriumSvg = `
            <path d="M ${lx - 14} ${ly} Q ${lx} ${ly + 14} ${lx + 14} ${ly} Z" fill="${stoneDark}"/>
            <ellipse cx="${lx}" cy="${ly + 4}" rx="9" ry="4" fill="#3d7a9e" opacity="0.6"/>
        `;

        return `
            <svg width="100%" viewBox="0 0 ${w} ${hgt}" role="img" style="display:block; border-radius:8px 8px 0 0;">
                <defs>
                    <linearGradient id="cloisterGrass" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="${grassMain}"/>
                        <stop offset="100%" stop-color="${grassDark}"/>
                    </linearGradient>
                    <linearGradient id="cloisterFogGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#cbd5e1" stop-opacity="0.0"/>
                        <stop offset="50%" stop-color="#e2e8f0" stop-opacity="0.5"/>
                        <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.0"/>
                    </linearGradient>
                </defs>

                <!-- Ambit + travnik -->
                ${ambitSvg}

                <!-- Krizove cesticky -->
                ${pathSvg}

                <!-- Atmosfericke prekryvy -->
                ${weatherOverlay}

                <!-- Hroby -->
                ${gravesSvg}

                <!-- Kasna a lavatorium -->
                ${fountainSvg}
                ${lavatoriumSvg}
            </svg>
        `;
    },

};

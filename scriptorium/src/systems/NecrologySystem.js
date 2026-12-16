// ─────────────────────────────────────────────────────────────
// NecrologySystem — record and presentation of the dead of the community.
// Phase 1a (MRD cloister-garth-necrology-mrd-2026-12-16): Cloister Garth only.
//   - recordDeath   : builds the garth grave record at the moment of death
//   - garthDetail   : content of the grave modal (opened by TemplumManager.showGraveDetail)
//   - garthGraveGroup: clickable wrapper for a grave drawn on the garth map
//   - renderGarthList: the "who is laid to rest" list under the map, with paging
// Later phases (not built yet): post-succession line, family tree, parish
// and normal-cemetery graves. Chronicon: ids only (personId), no write-back.
// ─────────────────────────────────────────────────────────────

const NecrologySystem = {

    GARTH_LIST_PAGE: 15,
    _garthListLimit: 15,

    _esc: function (v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    },

    _lang: function () {
        return (GameState.settings && GameState.settings.language) || 'cs';
    },

    // Garth grave record written when a brother / lay brother dies.
    // The first five fields are the original record; personId, hiredAt and
    // post are additive (older graves simply lack them).
    recordDeath: function (entity, isBrother, cause) {
        const rec = {
            name: entity.name,
            rosterId: entity.rosterId || null,
            ts: Date.now(),
            cause: cause,
            wasBrother: isBrother,
        };
        if (entity.id) rec.personId = entity.id;
        if (entity.hiredAt) rec.hiredAt = entity.hiredAt;
        const post = isBrother ? entity.assignedTab : entity.task;
        if (post) rec.post = post;
        // The story is fixed at the moment of death: the least used story of the cause pool.
        if (this.STORY_COUNT['garth_' + cause]) rec.sid = this._leastUsedSid('garth_' + cause, rec);
        return rec;
    },

    // The 3 historical graves seeded by SaveManager store the Czech title in
    // the name ("Bratr …", "Konvrš …"). The standing is shown separately and
    // localised, so the title is dropped at display time (save untouched).
    displayName: function (grave) {
        return String((grave && grave.name) || '').replace(/^(Bratr|Konvrš)\s+/, '');
    },

    _causeName: function (grave, lang) {
        const key = 'necrology.garthCause.' + grave.cause;
        const own = tIn(key, lang);
        if (own && own !== key) return own;
        const def = (typeof HealthConditionsDB !== 'undefined') ? HealthConditionsDB[grave.cause] : null;
        return def ? (lang === 'en' ? def.name_en : def.name) : (grave.cause || '');
    },

    _plural: function (n, forms, lang) {
        const f = String(forms).split('|');
        if (lang === 'en') return n === 1 ? f[0] : f[1];
        if (n === 1) return f[0];
        return (n >= 2 && n <= 4) ? f[1] : f[2];
    },

    // Length of service in whole real-time units, same scale as TemplumSystem._timeAgo.
    _spanText: function (ms, lang) {
        const days = Math.floor(ms / (24 * 3600000));
        if (days < 1) return t('necrology.span.lessThanDay');
        let n, forms;
        if (days < 30) { n = days; forms = t('necrology.span.day'); }
        else if (days < 365) { n = Math.round(days / 30); forms = t('necrology.span.month'); }
        else { n = Math.round(days / 365); forms = t('necrology.span.year'); }
        return n + ' ' + this._plural(n, forms, lang);
    },

    _postLabel: function (grave) {
        if (!grave.post) return '';
        if (grave.wasBrother) {
            const spec = (typeof DormitoriumSpecializationDB !== 'undefined') ? DormitoriumSpecializationDB[grave.post] : null;
            if (spec) return (spec.icon ? spec.icon + ' ' : '') + (this._lang() === 'en' ? spec.name_en : spec.name);
            return grave.post;
        }
        const key = grave.post === 'trapline' ? 'trapline.taskLabel' : 'necrology.workplace.' + grave.post;
        const label = t(key);
        return label === key ? grave.post : label;
    },

    _rosterRec: function (grave) {
        if (!grave.rosterId) return null;
        if (grave.wasBrother) return (typeof DormitoriumRosterDB !== 'undefined') ? DormitoriumRosterDB[grave.rosterId] || null : null;
        return (typeof ConversiRosterDB !== 'undefined') ? ConversiRosterDB[grave.rosterId] || null : null;
    },

    // Roster bonds exist for lay brothers only (ConversiBondsDB).
    _bonds: function (grave, lang) {
        if (grave.wasBrother || !grave.rosterId || typeof ConversiBondsDB === 'undefined') return [];
        const out = [];
        ConversiBondsDB.forEach(function (bd) {
            if (bd.a !== grave.rosterId && bd.b !== grave.rosterId) return;
            const otherId = bd.a === grave.rosterId ? bd.b : bd.a;
            const other = (typeof ConversiRosterDB !== 'undefined') ? ConversiRosterDB[otherId] : null;
            if (!other) return;
            out.push({ name: other.name, desc: lang === 'en' ? bd.desc_en : bd.desc_cs });
        });
        return out;
    },

    // Content for the grave modal. Returns { icon, title, bodyHtml }.
    garthDetail: function (grave, lang) {
        this.ensureGarthOrder();
        const self = this;
        const row = function (label, value) {
            return '<div><strong>' + self._esc(label) + ':</strong> ' + value + '</div>';
        };
        const rest = (typeof TemplumSystem !== 'undefined') ? TemplumSystem._timeAgo(grave.ts, lang) : '';
        let body = '<div style="font-size:0.85rem; line-height:1.8;">';
        body += row(t('necrology.standingLabel'), this._esc(grave.wasBrother ? t('necrology.standing.brother') : t('necrology.standing.lay')));
        const post = this._postLabel(grave);
        if (post) body += row(t('necrology.postLabel'), this._esc(post));
        if (grave.hiredAt && grave.ts > grave.hiredAt) {
            body += row(t('necrology.servedLabel'), this._esc(this._spanText(grave.ts - grave.hiredAt, lang)));
        }
        body += row(t('necrology.causeLabel'), this._esc(this._causeName(grave, lang)));
        body += row(t('necrology.restLabel'), this._esc(rest));
        body += '</div>';

        const rec = this._rosterRec(grave);
        const origin = rec ? (lang === 'en' ? rec.origin_en : rec.origin_cs) : '';
        if (origin) {
            body += '<div style="margin-top:10px; font-size:0.78rem; line-height:1.5; font-style:italic; opacity:0.85;">' + this._esc(origin) + '</div>';
        }
        const bonds = this._bonds(grave, lang);
        if (bonds.length) {
            body += '<div style="margin-top:10px; font-size:0.78rem; line-height:1.5;"><strong>' + this._esc(t('necrology.bondsLabel')) + ':</strong>';
            bonds.forEach(function (b) {
                body += '<div style="margin-top:3px;"><strong>' + self._esc(b.name) + '</strong> — <span style="opacity:0.85;">' + self._esc(b.desc) + '</span></div>';
            });
            body += '</div>';
        }
        const story = this.garthStoryText(grave);
        if (story) {
            body += '<div style="margin-top:10px; font-size:0.8rem; line-height:1.5; font-style:italic; opacity:0.9;">' + this._esc(story) + '</div>';
        }
        body += '<div style="margin-top:10px; font-style:italic; opacity:0.7; font-size:0.78rem;">Requiescat in pace.</div>';

        return { icon: grave.wasBrother ? '📿' : '✝️', title: this.displayName(grave), bodyHtml: body };
    },

    // Wraps a garth-map grave (already drawn as innerSvg) into a clickable group.
    garthGraveGroup: function (grave, innerSvg, cx, cy) {
        const ts = Number(grave.ts);
        if (!Number.isFinite(ts)) return innerSvg;
        const name = this._esc(this.displayName(grave));
        const call = "Game.showGraveDetail(" + ts + ", 'cloister')";
        return '<g class="garth-grave" role="button" tabindex="0" aria-label="' + name + '"' +
            ' onclick="' + call + '"' +
            ' onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();' + call + ';}"' +
            ' style="cursor:pointer;">' +
            '<title>' + name + '</title>' + innerSvg +
            '<rect x="' + (cx - 20) + '" y="' + (cy - 12) + '" width="40" height="26" fill="transparent"/></g>';
    },

    // List under the garth map. graves = newest first.
    renderGarthList: function (graves, lang) {
        const self = this;
        const limit = Math.max(this.GARTH_LIST_PAGE, this._garthListLimit);
        let h = graves.slice(0, limit).map(function (g) {
            const icon = g.wasBrother ? '📿' : '✝️';
            const ago = (typeof TemplumSystem !== 'undefined') ? TemplumSystem._timeAgo(g.ts, lang) : '';
            return `<div onclick="Game.showGraveDetail(${g.ts}, 'cloister')" style="cursor:pointer; font-size:0.72rem; opacity:0.8; margin-top:6px;">
                          ${icon} <strong>${self._esc(self.displayName(g))}</strong> <span style="opacity:0.65;">— ${self._esc(self._causeName(g, lang))} · ${ago}</span>
                          <div style="font-size:0.62rem; opacity:0.5; font-style:italic;">Requiescat in pace.</div>
                        </div>`;
        }).join('');
        const more = graves.length - limit;
        if (more > 0) {
            h += `<div onclick="NecrologySystem.showOlder()" style="cursor:pointer; margin-top:10px; font-size:0.72rem; font-weight:bold; color:#5a7a5a;">▼ ${self._esc(t('necrology.showOlder').replace('{n}', more))}</div>`;
        }
        return h;
    },

    // ── Parish graves: generation 2 and death stories ─────────────
    // MRD necrology-stories-weights-mrd-2026-12-16.
    // Generation 1 (the original TemplumManager._farniDetailFor rules) stays
    // frozen for every grave created before GameState.cemetery.genSince[2];
    // newer graves use the season-aware rules below. A story is stored on the
    // grave only as an id (grave.sid, "pool.n"), so later growth of a story
    // pool never changes a story the player has already seen.

    // Number of texts per story pool (necrology.story.<pool> in cs.js / en.js).
    STORY_COUNT: {
        old_age: 8, work_accident: 10, water_sickness: 3, dysentery: 3, scurvy: 3,
        ergot_fire: 4, cold: 4, rheumatism: 3, childbirth: 4, child: 6, egg: 4,
        garth_ergot_fire: 16, garth_dysentery: 10, garth_cold: 10, garth_scurvy: 8,
        garth_water_sickness: 8, garth_saturnismus: 8, garth_ague: 8,
    },

    // Age shares in percent: child / young / middle / old.
    GEN2_AGE_WEIGHTS: [35, 15, 25, 25],

    // Cause weights. w = base weight, s = seasonal multipliers, m / f = sex
    // multipliers, old = multiplier for the old, only = restriction.
    GEN2_CAUSES: {
        adult: [
            { id: 'work_accident', w: 30, s: { autumn: 1.6 }, m: 1.3, f: 0.8 },
            { id: 'water_sickness', w: 8, s: { summer: 2 } },
            { id: 'dysentery', w: 8, s: { summer: 2.5, autumn: 1.3 } },
            { id: 'scurvy', w: 6, s: { winter: 1.5, spring: 2.5 } },
            { id: 'ergot_fire', w: 4, s: { autumn: 3, winter: 1.5 } },
            { id: 'cold', w: 12, s: { winter: 2.5, autumn: 1.5, summer: 0.3 } },
            { id: 'rheumatism', w: 6, s: { winter: 2 }, old: 2 },
            { id: 'old_age', w: 40, only: 'old' },
            { id: 'childbirth', w: 20, only: 'fertileF' },
        ],
        child: [
            { id: 'fever', w: 30 },
            { id: 'fall', w: 12 },
            { id: 'drowning', w: 8, s: { summer: 3, winter: 0.5 } },
            { id: 'work_accident', w: 8, s: { autumn: 1.5 } },
            { id: 'water_sickness', w: 14, s: { summer: 2 } },
            { id: 'dysentery', w: 14, s: { summer: 2.5, autumn: 1.3 } },
            { id: 'cold', w: 14, s: { winter: 2.5, summer: 0.3 } },
            { id: 'scurvy', w: 4, s: { spring: 2.5 } },
            { id: 'ergot_fire', w: 3, s: { autumn: 3 } },
        ],
    },

    // Sets the generation marker once; graves with ts below it are generation 1.
    ensureGeneration: function () {
        const cem = GameState.cemetery;
        if (!cem) return false;
        if (!cem.genSince || !cem.genSince[2]) {
            cem.genSince = Object.assign({}, cem.genSince, { 2: Date.now() });
            if (typeof Game !== 'undefined' && Game.save) Game.save();
        }
        return true;
    },

    isGen2: function (grave) {
        if (!this.ensureGeneration()) return false;
        return Number(grave && grave.ts) >= GameState.cemetery.genSince[2];
    },

    // Season of the death from the stored timestamp (same month split as
    // ApiaryManager._getApiarySeason).
    _seasonOf: function (ts) {
        const m = new Date(Number(ts) || 0).getMonth() + 1;
        if (m >= 3 && m <= 5) return 'spring';
        if (m >= 6 && m <= 8) return 'summer';
        if (m >= 9 && m <= 11) return 'autumn';
        return 'winter';
    },

    // Generation-2 age and cause from the grave hash. Deterministic.
    rollParishGen2: function (seed, isFemale, ts) {
        const ageRoll = Math.floor(seed / 13) % 100;
        const aw = this.GEN2_AGE_WEIGHTS;
        let ageId;
        if (ageRoll < aw[0]) ageId = 'child';
        else if (ageRoll < aw[0] + aw[1]) ageId = 'young';
        else if (ageRoll < aw[0] + aw[1] + aw[2]) ageId = 'middle';
        else ageId = 'old';

        const season = this._seasonOf(ts);
        const table = ageId === 'child' ? this.GEN2_CAUSES.child : this.GEN2_CAUSES.adult;
        const entries = [];
        let total = 0;
        table.forEach(function (c) {
            if (c.only === 'old' && ageId !== 'old') return;
            if (c.only === 'fertileF' && !(isFemale && (ageId === 'young' || ageId === 'middle'))) return;
            let w = c.w * ((c.s && c.s[season]) || 1);
            w *= isFemale ? (c.f || 1) : (c.m || 1);
            if (ageId === 'old' && c.old) w *= c.old;
            w = Math.max(1, Math.round(w * 10));
            entries.push({ id: c.id, w: w });
            total += w;
        });
        let roll = Math.floor(seed / 29) % total;
        let causeId = entries[entries.length - 1].id;
        for (let i = 0; i < entries.length; i++) {
            if (roll < entries[i].w) { causeId = entries[i].id; break; }
            roll -= entries[i].w;
        }
        return { ageId: ageId, causeId: causeId };
    },

    // Short cause label for a generation-2 cause id in an explicit language.
    causeName: function (causeId, lang) {
        const def = (typeof HealthConditionsDB !== 'undefined') ? HealthConditionsDB[causeId] : null;
        if (def) return lang === 'en' ? def.name_en : def.name;
        return tIn('necrology.cause.' + causeId, lang);
    },

    // Replaces {{masculine|feminine}} tokens in a story text.
    _gender: function (text, isFemale) {
        return String(text).replace(/\{\{([^|}]*)\|([^}]*)\}\}/g, function (_m, a, b) { return isFemale ? b : a; });
    },

    _pickStoryId: function (d) {
        const pool = d.eggIdx >= 0 ? 'egg' : (d.ageId === 'child' ? 'child' : d.causeId);
        const count = this.STORY_COUNT[pool];
        if (!count) return null;
        const n = d.eggIdx >= 0 ? d.eggIdx : Math.floor(d.seed / 61) % count;
        return pool + '.' + n;
    },

    _storyText: function (sid, isFemale) {
        if (!sid) return '';
        const parts = String(sid).split('.');
        const arr = t('necrology.story.' + parts[0]);
        if (!Array.isArray(arr) || arr[Number(parts[1])] == null) return '';
        return this._gender(arr[Number(parts[1])], isFemale);
    },

    // Workplace group for the closing line of a garth grave story.
    _postGroup: function (post) {
        if (!post) return null;
        if (['dvur', 'zahony', 'sad', 'apiarium', 'piscina', 'pole', 'vinohrad', 'scavenge', 'doly', 'hortulanus', 'trapline'].indexOf(post) >= 0) return 'field';
        if (['kostel', 'hrbitov', 'zvonarna'].indexOf(post) >= 0) return 'church';
        if (['scriptorium', 'athanor', 'athanor_research', 'columbarium'].indexOf(post) >= 0 || String(post).indexOf('infirmarium') === 0) return 'study';
        return 'household';
    },

    // Story id for a garth grave: the least used story of the cause pool among the
    // graves on the Garth (ties broken by a hash of the person), so a story repeats
    // only after the whole pool has been used. Deterministic.
    _leastUsedSid: function (pool, grave) {
        const count = this.STORY_COUNT[pool];
        const used = [];
        for (let i = 0; i < count; i++) used.push(0);
        ((GameState.rajskyDvur && GameState.rajskyDvur.graves) || []).forEach(function (g) {
            if (g === grave || !g.sid) return;
            const p = String(g.sid).split('.');
            if (p[0] === pool && Number(p[1]) < count) used[Number(p[1])]++;
        });
        const start = TemplumManager._hashStr(String(grave.personId || grave.name || '') + '|' + String(grave.ts || 0)) % count;
        let best = start;
        for (let i = 1; i < count; i++) {
            const n = (start + i) % count;
            if (used[n] < used[best]) best = n;
        }
        return pool + '.' + best;
    },

    // The two graves seeded as "ergot_fire" for every save get their own causes.
    SEED_GARTH_CAUSES: { 'Bratr Ondřej': 'dysentery', 'Konvrš Blažej': 'ague' },

    // One-time rewrite of the stored Garth graves (flag flags.garthOrderV2): seed graves get
    // their own causes, then every story id is cleared and reassigned in chronological order
    // so that no story repeats while the pool lasts. Run before a grave is shown.
    ensureGarthOrder: function () {
        if (!GameState.flags) GameState.flags = {};
        if (GameState.flags.garthOrderV2) return;
        const graves = (GameState.rajskyDvur && GameState.rajskyDvur.graves) || [];
        if (!graves.length) return;
        const self = this;
        graves.forEach(function (g) {
            if (!g.personId && g.cause === 'ergot_fire' && self.SEED_GARTH_CAUSES[g.name]) g.cause = self.SEED_GARTH_CAUSES[g.name];
            delete g.sid;
        });
        graves.slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); }).forEach(function (g) {
            const pool = 'garth_' + g.cause;
            if (self.STORY_COUNT[pool]) g.sid = self._leastUsedSid(pool, g);
        });
        GameState.flags.garthOrderV2 = true;
        if (typeof Game !== 'undefined' && Game.save) Game.save();
    },

    // Story of a garth grave: death story by cause (grave.sid, set at death or by
    // ensureGarthOrder) plus a closing line by workplace. '' when the cause has no pool.
    garthStoryText: function (grave) {
        const pool = 'garth_' + grave.cause;
        if (!this.STORY_COUNT[pool]) return '';
        if (String(grave.sid || '').split('.')[0] !== pool || !this._storyText(grave.sid, false)) {
            grave.sid = this._leastUsedSid(pool, grave);
        }
        let text = this._storyText(grave.sid, false);
        const group = this._postGroup(grave.post);
        const lines = group ? t('necrology.postStory.' + group) : null;
        if (text && Array.isArray(lines) && lines.length) {
            const key = String(grave.personId || grave.name || '') + '|' + String(grave.ts || 0);
            text += ' ' + lines[TemplumManager._hashStr(key) % lines.length];
        }
        return text;
    },

    // The "story" line of a parish grave modal. d = TemplumManager._farniDetailFor(grave).
    // Stores the story id on first view (additive field, older saves lack it).
    parishStoryHtml: function (grave, d) {
        let sid = grave.sid;
        if (!this._storyText(sid, d.isFemale)) {
            sid = this._pickStoryId(d);
            if (sid) grave.sid = sid;
        }
        const text = this._storyText(sid, d.isFemale);
        if (!text) return '';
        return '<div style="margin-top:10px; font-size:0.8rem; line-height:1.5; font-style:italic; opacity:0.9;">' + this._esc(text) + '</div>';
    },

    showOlder: function () {
        this._garthListLimit += this.GARTH_LIST_PAGE;
        const el = document.getElementById('home-templum-content');
        if (el && typeof TemplumSystem !== 'undefined') el.innerHTML = TemplumSystem.renderTemplumTab();
    },
};

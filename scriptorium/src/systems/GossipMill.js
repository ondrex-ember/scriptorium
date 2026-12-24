// ─────────────────────────────────────────────────────────────────────────────
// GossipMill.js — original fireside rumours for the Foculus banderole ("drbátko").
// MRD: claude/foculus-gossip-mill-mrd-2026-12-06.md
//
// READ-ONLY: reads GameState / ChroniconSystem / WeatherSystem, never writes to any
// game system and never touches the network. Its only own state is GameState.gossip
// (tiny and bounded).
//
// Flow: _context() builds a plain snapshot of the world → compose() matches facts to
// templates (GossipTemplatesDB), applies the hearsay delay (lag), TTL, cooldowns and the
// no-repeat rules, and returns { id, text_cs, text_en } or null (null → the banderole
// falls back to the existing Chronicon entries).
//
// compose/observe/MATCHERS are pure (no globals) so the standalone harness can test
// them in Node.
// ─────────────────────────────────────────────────────────────────────────────
const GossipMill = {
    H: 3600e3,
    MIN: 60e3,
    RECENT_KEEP: 5,           // no template repeats within the last N picks
    MAX_USES_PER_FACT: 2,     // one persistent fact / one-off event is told at most this often
    MAX_USES_KEYS: 200,
    TIER_WEIGHT: { A: 0.4, C: 0.3, D: 0.3 },
    TENSION_HIGH: 50,         // same threshold as the "1465 ⚠️" pill
    STRESS_HIGH: 70,
    FATIGUE_HIGH: 80,
    MOOD_LOW: 25,
    NEW_HIRE_H: 72,
    TENSION_LOW: 30,          // below this the region is calm (same split as vigorRegenBonus)
    ACTOR_MOOD_HIGH: 85,
    ACTOR_MOOD_LOW: 30,
    FIRE_LOW_PCT: 20,
    FIRE_HIGH_PCT: 75,
    MANY_CONVERSI: 6,

    // ── fact matchers: ctx → [{ key, subject?, persistent|ts|instant }] ───────
    // persistent = a continuing condition (lag counts from the first time it was seen,
    //              the key is dropped from the ledger as soon as it stops holding)
    // ts         = a one-off event with its own timestamp
    // instant    = calendar fact, no lag
    MATCHERS: {
        unfed_once:        c => c.conversi.filter(k => k.unfedStreak === 1).map(k => ({ key: 'unfed1:' + k.name, subject: k.name, persistent: true })),
        unfed_streak:      c => c.conversi.filter(k => k.unfedStreak >= 3).map(k => ({ key: 'unfed3:' + k.name, subject: k.name, persistent: true })),
        injury_physical:   c => c.conversi.filter(k => k.injury === 'physical').map(k => ({ key: 'injp:' + k.name, subject: k.name, persistent: true })),
        injury_sting:      c => c.conversi.filter(k => k.injury === 'sting').map(k => ({ key: 'injs:' + k.name, subject: k.name, persistent: true })),
        injury_illness:    c => c.conversi.filter(k => k.injury === 'illness').map(k => ({ key: 'inji:' + k.name, subject: k.name, persistent: true })),
        scavenge_ok:       c => (c.events || []).filter(e => e.key === 'scavenge_ok').map(e => ({ key: 'sc_ok:' + e.subject + ':' + e.ts, subject: e.subject, ts: e.ts })),
        scavenge_robbed:   c => (c.events || []).filter(e => e.key === 'scavenge_robbed').map(e => ({ key: 'sc_rob:' + e.subject + ':' + e.ts, subject: e.subject, ts: e.ts })),
        conversus_tired:   c => c.conversi.filter(k => k.fatigue >= GossipMill.FATIGUE_HIGH).map(k => ({ key: 'tired:' + k.name, subject: k.name, persistent: true })),
        conversus_low_mood:c => c.conversi.filter(k => k.mood <= GossipMill.MOOD_LOW).map(k => ({ key: 'lowmood:' + k.name, subject: k.name, persistent: true })),
        conversus_joined:  c => c.conversi.filter(k => k.hiredAt && c.now - k.hiredAt < GossipMill.NEW_HIRE_H * GossipMill.H).map(k => ({ key: 'cjoin:' + k.name + ':' + k.hiredAt, subject: k.name, ts: k.hiredAt })),
        brother_joined:    c => c.brothers.filter(b => b.hiredAt && c.now - b.hiredAt < GossipMill.NEW_HIRE_H * GossipMill.H).map(b => ({ key: 'bjoin:' + b.name + ':' + b.hiredAt, subject: b.name, ts: b.hiredAt })),
        brother_stressed:  c => c.brothers.filter(b => b.stress >= GossipMill.STRESS_HIGH).map(b => ({ key: 'stress:' + b.name, subject: b.name, persistent: true })),
        // no assignment timestamp in the game → the ledger stamps the first time we see it
        brother_assigned:  c => c.brothers.filter(b => b.assignedTab).map(b => ({ key: 'assign:' + b.name + ':' + b.assignedTab, subject: b.name, persistent: true })),
        abbot_present:     c => c.abbot === 'present'   ? [{ key: 'abbot_present', persistent: true }] : [],
        abbot_traveling:   c => c.abbot === 'traveling' ? [{ key: 'abbot_trav', persistent: true }] : [],
        abbot_abbey:       c => c.abbot === 'abbey'     ? [{ key: 'abbot_abbey', persistent: true }] : [],
        abbot_returned:    c => c.abbotReturnedAt ? [{ key: 'abbot_ret:' + c.abbotReturnedAt, ts: c.abbotReturnedAt }] : [],
        guilds_noticed:    c => c.guildsNoticed ? [{ key: 'guilds', persistent: true }] : [],
        tension_high:      c => c.tension != null && c.tension >= GossipMill.TENSION_HIGH ? [{ key: 'tension_hi', persistent: true }] : [],
        tension_low:       c => c.tension != null && c.tension < GossipMill.TENSION_LOW ? [{ key: 'tension_lo', persistent: true }] : [],
        golden_age:        c => c.goldenAge ? [{ key: 'golden', persistent: true }] : [],
        season_winter:     c => c.season === 'winter' ? [{ key: 'winter', instant: true }] : [],
        season_spring:     c => c.season === 'spring' ? [{ key: 'spring', instant: true }] : [],
        season_summer:     c => c.season === 'summer' ? [{ key: 'summer', instant: true }] : [],
        season_autumn:     c => c.season === 'autumn' ? [{ key: 'autumn', instant: true }] : [],
        weather_rain:      c => c.rain ? [{ key: 'rain', instant: true }] : [],
        hour_night:        c => (c.hour >= 21 || c.hour < 3) ? [{ key: 'night', instant: true }] : [],
        hour_dawn:         c => (c.hour >= 3 && c.hour < 6) ? [{ key: 'dawn', instant: true }] : [],
        hour_morning:      c => (c.hour >= 6 && c.hour < 9) ? [{ key: 'morning', instant: true }] : [],
        hour_midday:       c => (c.hour >= 11 && c.hour < 13) ? [{ key: 'midday', instant: true }] : [],
        hour_afternoon:    c => (c.hour >= 14 && c.hour < 17) ? [{ key: 'afternoon', instant: true }] : [],
        hour_evening:      c => (c.hour >= 18 && c.hour < 21) ? [{ key: 'evening', instant: true }] : [],
        weekday_sunday:    c => c.weekday === 0 ? [{ key: 'sunday', instant: true }] : [],
        fire_low:          c => c.firePct > 0 && c.firePct < GossipMill.FIRE_LOW_PCT ? [{ key: 'fire_low', persistent: true }] : [],
        fire_high:         c => c.firePct >= GossipMill.FIRE_HIGH_PCT ? [{ key: 'fire_high', persistent: true }] : [],
        conversi_many:     c => c.conversi.length >= GossipMill.MANY_CONVERSI ? [{ key: 'conv_many', persistent: true }] : [],
        conversi_single:   c => c.conversi.length === 1 ? [{ key: 'conv_single:' + c.conversi[0].name, subject: c.conversi[0].name, persistent: true }] : [],
        conversus_deserted:c => (c.events || []).filter(e => e.key === 'conversus_deserted').map(e => ({ key: 'desert:' + e.subject + ':' + e.ts, subject: e.subject, ts: e.ts })),
        moon_full:         c => c.moonFull ? [{ key: 'fullmoon', instant: true }] : [],
        always:            () => [{ key: 'always', instant: true }],
    },

    // ── slots: {subject} {abbot} with an optional Czech case (gen|dat|acc|loc|ins) ──
    SLOT_RE: /\{(subject|abbot)(?::(gen|dat|acc|loc|ins))?\}/g,
    NAMES: null, // test hook; in the game GossipNamesDB is used

    _names: function () {
        return this.NAMES || (typeof GossipNamesDB !== 'undefined' ? GossipNamesDB : {});
    },

    // Returns the text with all slots filled, or null when a slot cannot be filled
    // (no name, or no declension entry for a requested case) → the candidate is skipped.
    _fill: function (text, subject, abbot) {
        let ok = true;
        const names = this._names();
        const out = text.replace(this.SLOT_RE, (m, who, cs) => {
            const name = who === 'subject' ? subject : abbot;
            if (!name) { ok = false; return m; }
            if (!cs) return name;
            const row = names[name];
            if (!row || !row[cs]) { ok = false; return m; }
            return row[cs];
        });
        return ok ? out : null;
    },

    _hash01: function (str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
        return ((h >>> 0) % 10000) / 10000;
    },

    _newState: function () {
        return { ledger: {}, lastShown: {}, uses: {}, recent: [], abbotPrev: null, abbotReturnedAt: 0 };
    },

    // Stamps the first-seen time of persistent conditions, forgets the ones that stopped
    // holding (so a second abbot trip gets a fresh delay), tracks abbot returns.
    observe: function (ctx, state, now) {
        const active = {};
        Object.keys(this.MATCHERS).forEach(id => {
            this.MATCHERS[id](ctx).forEach(f => {
                if (!f.persistent) return;
                active[f.key] = true;
                if (!state.ledger[f.key]) state.ledger[f.key] = { since: now };
            });
        });
        Object.keys(state.ledger).forEach(k => {
            if (!active[k]) delete state.ledger[k];
        });
    },

    // Abbot return = location changed from away to present. Must run before the matchers
    // see ctx (compose() does it).
    _trackAbbot: function (ctx, state, now) {
        if (ctx.abbot === 'present' && state.abbotPrev && state.abbotPrev !== 'present') state.abbotReturnedAt = now;
        state.abbotPrev = ctx.abbot;
        ctx.abbotReturnedAt = state.abbotReturnedAt || 0;
    },

    _residents: function (ctx) {
        return ctx.brothers.map(b => b.name).concat(ctx.conversi.map(k => k.name));
    },

    _subjectPool: function (tpl, ctx) {
        if (tpl.subject === 'conversus') return ctx.conversi.map(k => k.name);
        if (tpl.subject === 'brother') return ctx.brothers.map(b => b.name);
        if (tpl.subject === 'any') return this._residents(ctx);
        return [];
    },

    // Returns null or { templateId, tier, subject, id, text_cs, text_en, ageMs, lagMs, ttlMs }.
    // Mutates `state` (lastShown / uses / recent) only when something is picked.
    compose: function (templates, ctx, state, now, rng) {
        state.ledger = state.ledger || {}; state.lastShown = state.lastShown || {};
        state.uses = state.uses || {}; state.recent = state.recent || [];
        this._trackAbbot(ctx, state, now);
        this.observe(ctx, state, now);

        const H = this.H, MIN = this.MIN, cands = [];
        templates.forEach(tpl => {
            if (state.recent.indexOf(tpl.id) !== -1) return;
            if (state.lastShown[tpl.id] && now - state.lastShown[tpl.id] < tpl.cooldownH * H) return;
            const matcher = this.MATCHERS[tpl.fact];
            if (!matcher) return;
            matcher(ctx).forEach(f => {
                const fkey = tpl.id + '|' + f.key;
                if (!f.instant && (state.uses[fkey] || 0) >= this.MAX_USES_PER_FACT) return; // calendar facts: cooldown only
                let age = Infinity, lag = 0;
                if (!f.instant) {
                    const since = f.persistent ? (state.ledger[f.key] && state.ledger[f.key].since) : f.ts;
                    if (since == null) return;
                    age = now - since;
                    lag = (tpl.lagMin[0] + this._hash01(fkey) * (tpl.lagMin[1] - tpl.lagMin[0])) * MIN; // deterministic jitter per fact
                    if (age < lag) return;              // the hearsay has not reached the walls yet
                    if (age > tpl.ttlH * H) return;     // stale
                }
                let subject = f.subject || null;
                if (!subject && tpl.subject !== 'none') {
                    const pool = this._subjectPool(tpl, ctx);
                    if (!pool.length) return;
                    subject = pool[Math.floor(rng() * pool.length)];
                }
                if (tpl.subject !== 'none' && !subject) return;
                const text_cs = this._fill(tpl.cs, subject, ctx.abbotName), text_en = this._fill(tpl.en, subject, ctx.abbotName);
                if (text_cs == null || text_en == null) return;       // missing name / declension entry
                cands.push({ tpl, fkey, subject, text_cs, text_en, age, lag, weight: tpl.weight * ((age !== Infinity && age < 6 * H) ? 1.5 : 1) });
            });
        });
        if (!cands.length) return null;

        // tier first (mix target among tiers that have candidates), then weighted template
        const tiers = [];
        cands.forEach(c => { if (tiers.indexOf(c.tpl.tier) === -1) tiers.push(c.tpl.tier); });
        const tw = tiers.map(t => this.TIER_WEIGHT[t] || 0.1);
        let r = rng() * tw.reduce((a, b) => a + b, 0), tier = tiers[tiers.length - 1];
        for (let i = 0; i < tiers.length; i++) { if ((r -= tw[i]) < 0) { tier = tiers[i]; break; } }
        const pool = cands.filter(c => c.tpl.tier === tier);
        const total = pool.reduce((a, c) => a + c.weight, 0);
        let x = rng() * total, pick = pool[pool.length - 1];
        for (const c of pool) { if ((x -= c.weight) < 0) { pick = c; break; } }

        state.lastShown[pick.tpl.id] = now;
        state.uses[pick.fkey] = (state.uses[pick.fkey] || 0) + 1;
        state.recent.push(pick.tpl.id);
        while (state.recent.length > this.RECENT_KEEP) state.recent.shift();
        const useKeys = Object.keys(state.uses);
        if (useKeys.length > this.MAX_USES_KEYS) useKeys.slice(0, useKeys.length - this.MAX_USES_KEYS).forEach(k => { delete state.uses[k]; });
        return {
            id: 'mill:' + pick.tpl.id + ':' + (pick.subject || ''),
            text_cs: pick.text_cs, text_en: pick.text_en,
            templateId: pick.tpl.id, tier: pick.tpl.tier, subject: pick.subject,
            ageMs: pick.age, lagMs: pick.lag, ttlMs: pick.tpl.ttlH * H,
        };
    },

    // ── adapter: the real game → plain snapshot ───────────────────────────────
    _injuryOf: function (k, now) {
        if (k.conditions) {
            const ids = Object.keys(k.conditions);
            for (let i = 0; i < ids.length; i++) { const c = k.conditions[ids[i]]; if (c && c.expiresAt > now) return 'illness'; }
        }
        if (k.injuredUntil && k.injuredUntil > now) {
            const cfg = (typeof ConversiManager !== 'undefined' && ConversiManager.CONVERSI_TASKS) ? ConversiManager.CONVERSI_TASKS[k.task] : null;
            return (cfg && cfg.injuryKind === 'sting') ? 'sting' : 'physical';
        }
        return null;
    },

    // One-off events come from Chronicle entries tagged with `meta` (see addKronikaEntry).
    _eventsFromKronika: function (now) {
        const out = [], kr = GameState.kronika || [];
        for (let i = kr.length - 1, seen = 0; i >= 0 && seen < 60; i--, seen++) {
            const e = kr[i];
            if (e && e.meta && e.meta.k && e.meta.who && now - e.ts < 7 * 24 * this.H) out.push({ key: e.meta.k, subject: e.meta.who, ts: e.ts });
        }
        return out;
    },

    _abbotName: function () {
        try { return (typeof AbbotSystem !== 'undefined' && AbbotSystem.getCurrentAbbot().name) || null; } catch (e) { return null; }
    },

    _actorMoods: function (snap) {
        const out = {};
        ((snap && Array.isArray(snap.actors)) ? snap.actors : []).forEach(a => { if (a && a.id && typeof a.mood === 'number') out[a.id] = a.mood; });
        return out;
    },

    // Today's feasts per the game calendar: 'MM-DD' for fixed feasts, 'cal_*' keys for the event days.
    _feastKeys: function () {
        const keys = [];
        try {
            if (typeof CalendarSystem === 'undefined' || typeof TimeSys === 'undefined') return keys;
            const p = TimeSys.gameDateKey().split('-');
            const y = parseInt(p[0], 10), m = parseInt(p[1], 10), d = parseInt(p[2], 10);
            (CalendarSystem.feastDays || []).forEach(f => { if (f.month === m && f.day === d) keys.push(p[1] + '-' + p[2]); });
            CalendarSystem.getFeastsForMonth(m, y).forEach(f => { if (f.day === d && f.key && !f.subtle && f.key.indexOf('cal_') === 0) keys.push(f.key); });
        } catch (e) { /* cosmetic only */ }
        return keys;
    },

    _context: function () {
        const now = Date.now();
        const snap = (typeof ChroniconSystem !== 'undefined') ? ChroniconSystem._snap : null;
        const region = (snap && snap.region) || {};
        let rain = false;
        if (typeof WeatherSystem !== 'undefined' && WeatherSystem.cache && WeatherSystem.cache.current) {
            const code = WeatherSystem.cache.current.weather_code;
            rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99);
        }
        let moonFull = false;
        try { moonFull = typeof CalendarSystem !== 'undefined' && CalendarSystem.getLunarPhase(new Date()).icon8 === '🌕'; } catch (e) { /* cosmetic only */ }
        return {
            now: now,
            season: (typeof Game !== 'undefined' && Game._getApiarySeason) ? Game._getApiarySeason() : null,
            hour: (typeof TimeSys !== 'undefined') ? TimeSys.gameHour() : new Date().getHours(),
            rain: rain,
            moonFull: moonFull,
            conversi: (GameState.conversi || []).map(k => ({
                name: k.name, mood: typeof k.mood === 'number' ? k.mood : 60, fatigue: k.fatigue || 0,
                unfedStreak: k.unfedStreak || 0, injury: this._injuryOf(k, now), hiredAt: k.hiredAt || 0,
                task: k.task || null, away: (k.awayUntil && k.awayUntil > now) ? (k.awayTask || null) : null,
            })),
            // brothers outside the roster carry only the generic fallback name ("Bratr"/"Brother") — no identity to gossip about
            brothers: ((GameState.dormitorium && GameState.dormitorium.brothers) || []).filter(b => b.name && b.name !== 'Bratr' && b.name !== 'Brother').map(b => ({
                name: b.name, rosterId: b.rosterId || null, stress: b.stress || 0, assignedTab: b.assignedTab || null, hiredAt: b.hiredAt || 0,
            })),
            events: this._eventsFromKronika(now).concat(HouseVoices.heard()),
            abbot: GameState.abbotLocation || 'present',
            abbotName: this._abbotName(),
            weekday: (typeof TimeSys !== 'undefined') ? TimeSys.gameWeekday() : new Date().getDay(),
            firePct: (GameState.fire && typeof FireplaceSystem !== 'undefined') ? Math.max(0, Math.min(100, 100 * (GameState.fire.fuelMs || 0) / FireplaceSystem.MAX_FUEL_MS)) : 0,
            actors: this._actorMoods(snap),
            feastKeys: this._feastKeys(),
            tension: typeof region.tension === 'number' ? region.tension : null,
            goldenAge: !!region.goldenAge,
            guildsNoticed: !!(GameState.unlockedFlags && GameState.unlockedFlags.indexOf('guilds_noticed') !== -1),
        };
    },

    // Public entry for the banderole. Never throws; null → caller falls back to Chronicon.
    next: function () {
        try {
            if (typeof GossipTemplatesDB === 'undefined') return null;
            if (!GameState.gossip) GameState.gossip = this._newState();
            return this.compose(GossipTemplatesDB, this._context(), GameState.gossip, Date.now(), Math.random);
        } catch (e) {
            console.warn('[GossipMill]', e);
            return null;
        }
    },
};

// ── generated matchers (one per task / brother / actor / feast) ───────────────
// Conversi tasks that stay inside the walls (ConversiManager.CONVERSI_TASKS, away:false).
['dvur', 'zahony', 'sad', 'apiarium', 'piscina', 'pole', 'vinohrad', 'kostel', 'hrbitov', 'servitor', 'coquus', 'hortulanus', 'balneator', 'focarius', 'trapline'].forEach(id => {
    GossipMill.MATCHERS['task_' + id] = c => c.conversi.filter(k => k.task === id && !k.away).map(k => ({ key: 'task:' + id + ':' + k.name, subject: k.name, persistent: true }));
});
// Conversi away on a journey (CONVERSI_TASKS, away:true).
['scavenge', 'doly', 'zvonarna'].forEach(id => {
    GossipMill.MATCHERS['away_' + id] = c => c.conversi.filter(k => k.away === id).map(k => ({ key: 'away:' + id + ':' + k.name, subject: k.name, persistent: true }));
});
// Named roster brothers (DormitoriumRosterDB ids). Books/scribes (Prokulus, Radim, Ctirad) are
// intentionally absent: they wait for the historian review of the book-culture line.
['b_bonaventura', 'b_kolumban', 'b_teofil', 'b_borek', 'b_jaroslav', 'b_vratislav', 'b_nezamysl'].forEach(id => {
    GossipMill.MATCHERS['brother_' + id] = c => c.brothers.filter(b => b.rosterId === id).map(b => ({ key: 'bro:' + id, subject: b.name, persistent: true }));
});
// Chronicon actors outside the walls, heard of by the residents (mood from the snapshot).
['vrchnost', 'mlynar', 'kovar', 'uhlic', 'vorar', 'rybnikar', 'prevoznik', 'valach', 'vcelar'].forEach(id => {
    GossipMill.MATCHERS['actor_' + id + '_low'] = c => (typeof c.actors[id] === 'number' && c.actors[id] <= GossipMill.ACTOR_MOOD_LOW) ? [{ key: 'actor:' + id + ':low', persistent: true }] : [];
    GossipMill.MATCHERS['actor_' + id + '_high'] = c => (typeof c.actors[id] === 'number' && c.actors[id] >= GossipMill.ACTOR_MOOD_HIGH) ? [{ key: 'actor:' + id + ':high', persistent: true }] : [];
});
// What the brothers said to the player's deeds (BrotherVoicesDB ids, noted by HouseVoices).
['slaughter', 'fed_hungry', 'athanor_fail', 'athanor_blast', 'hive_lost', 'mercenary', 'bandits', 'wolf', 'pipe', 'dice'].forEach(id => {
    GossipMill.MATCHERS['deed_' + id] = c => (c.events || []).filter(e => e.key === 'deed_' + id).map(e => ({ key: 'deed:' + id + ':' + e.ts, subject: e.subject, ts: e.ts }));
});
// Feast days from the game calendar (instant, no hearsay delay).
['12-06', '12-13', '11-11', '11-01', '02-02', '07-11', '09-28', 'cal_christmas', 'cal_all_souls', 'cal_easter', 'cal_ash_wednesday', 'cal_midsummer'].forEach(key => {
    GossipMill.MATCHERS['feast_' + key.replace('-', '_')] = c => (c.feastKeys || []).indexOf(key) !== -1 ? [{ key: 'feast:' + key, instant: true }] : [];
});

if (typeof module !== 'undefined' && module.exports) module.exports = { GossipMill };

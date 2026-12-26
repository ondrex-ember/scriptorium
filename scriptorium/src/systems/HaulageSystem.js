// ─────────────────────────────────────────────────────────────
// HaulageSystem — journeys of the monastery's vehicles to the market of a nearby town.
// wagons-haulage-mrd-2026-12-24 v0.2 (steps P-1 to P-3, approved 24 Dec 2026)
//
//   One mechanic, three vehicles (the tiers of KolarnaManager.VOZOVY_PARK_TIERS): load,
//   leave, sell, return. They differ in load, goods, time and upkeep.
//   The town holds its market on Wednesday. The player loads on any day and the vehicle
//   leaves on Wednesday morning (at once when it is Wednesday already), so a player who
//   does not play every day misses nothing. Each vehicle goes to each market once.
//   Prices are fixed when the goods are loaded and they are the home prices. The gain is
//   another day of demand, not a better price. What sold at one market is counted for all vehicles.
//
// All numbers are game parameters [hypotéza], tuned by the simulation in MRD §4, not historical data.
// State: GameState.haulage = { trips: [trip], lastMarket: { vehicleId: marketKey },
//                              sold: { market: marketKey, items: { itemId: qty } },
//                              last: { vehicleId: { at, qty, total, raid } },
//                              raids: [raid],   — raid = robbers' demand that waits for the player's decision
//                              clues: 0–3 }     — hints at printing brought from Brno; the future press may read it
// ─────────────────────────────────────────────────────────────

const HaulageSystem = {

    HOUR: 3600e3,
    TECH: 'tech_carting',
    MARKET_WEEKDAY: 3,        // Wednesday; the home market is open on Saturday and Sunday
    DEPART_HOUR: 6,
    ROBBERY_CHANCE: 0.08,
    ROBBERY_SHARE: 0.3,       // same share as the guild enforcers take (events.js, guild_raid)
    UNREST_TENSION: 50,       // Chronicon: regional tension above this adds UNREST_CHANCE
    UNREST_CHANCE: 0.05,
    CARTER_ID: 'k_havel',     // Havel hauled goods for twenty years (ConversiRosterDB)
    CARTER_CHANCE: -0.03,
    ESCORT_FACTOR: 0.5,       // the mercenary rides along
    RANSOM_SHARE: 0.5,        // of the value of the threatened goods
    MUD_FACTOR: 1.5,          // three wet days in a row
    FERRY_CLOSED_HOURS: 24,    // Chronicon: the ferryman is in distress
    FERRYMAN: 'prevoznik',
    DRIVER_MAX_FATIGUE: 80,
    DRIVER_FATIGUE: 15,
    LATE_NOTE_MS: 3600e3,     // a return reported later than this also says when it happened

    // scale: multiple of the home saturation thresholds (5 / 15 / 30 pieces)
    // feed: consumed once for the whole journey; flee: chance to outrun the robbers
    VEHICLES: {
        handcart: { tier: 1, icon: '🛒', capacity: 15, scale: 1, hours: 24, toll: 2, flee: 0.5, bulkOnly: false, feed: {} },
        ox_wagon: { tier: 2, icon: '🐂', capacity: 60, scale: 2, hours: 48, toll: 4, flee: 0.3, bulkOnly: true, oxen: 1, feed: { hay: 2 } },
        horse_wagon: { tier: 3, icon: '🐴', capacity: 40, scale: 2, hours: 24, toll: 4, flee: 0.6, bulkOnly: false, horses: 1, shoeWear: 4, feed: { hay: 1, oats: 1 },
            // The journey to Brno overrides the values above. It starts on any day, there is no market day to wait for.
            brno: { scale: 4, hours: 144, toll: 20, risk: 0.15, horses: 2, shoeWear: 24, feed: { hay: 12, oats: 12 } } },
    },

    // Paper is bought in Brno and paid from the income of the journey.
    MAX_REAMS: 10,
    REAM_PIECES: 20,          // pieces of the item 'paper' in one ream
    REAM_PRICE: 40,

    // Grain and pulses. Price: the miller's price at relation 0; the numbers here are only for
    // crops that the miller does not buy.
    BULK_GOODS: {
        grain: null, rye_grain_1: null, rye_grain_2: null, wheat_grain_1: null, wheat_grain_2: null,
        barley: null, oats: null, millet: null, peas: null,
        rye_grain: 3, wheat_grain: 3, lentils: 2, pohanka: 2, vikev: 2,
        flour_1: 8, flour_2: 4,
    },
    // Not bought anywhere at home, so they have no BASE_PRICES entry.
    OTHER_GOODS: { barrel_tool: 6 },
    // Home goods allowed besides food and drink. Books, vellum, planks, metals, potions and
    // tools stay out on purpose (MRD §3.3).
    ALLOWED_MATERIALS: ['beeswax', 'wool', 'hide', 'raw_hide', 'lamb_hide', 'leather'],
    ALLOWED_FOOD: ['cured_meat', 'cured_beef'], // priced, but missing in CellariumSystem.ITEM_CAT

    _draft: null, // { vehicle, load: { itemId: qty }, driverId, escort, dest, reams } — the open loading panel, not saved

    // ── State ────────────────────────────────────────────────
    _state: function () {
        if (!GameState.haulage) GameState.haulage = { trips: [], lastMarket: {}, sold: { market: '', items: {} } };
        return GameState.haulage;
    },

    _lang: function () { return (GameState.settings && GameState.settings.language) || 'cs'; },

    _fill: function (text, vars) {
        return Object.keys(vars).reduce((s, v) => s.split('{' + v + '}').join(vars[v]), text);
    },

    vehicleName: function (id, lang) {
        const def = KolarnaManager.VOZOVY_PARK_TIERS[this.VEHICLES[id].tier];
        return (lang || this._lang()) === 'en' ? def.name_en : def.name;
    },

    _yardTier: function () {
        const k = GameState.storage && GameState.storage.kolarna;
        return (k && typeof k.tier === 'number') ? k.tier : -1;
    },

    hasTech: function () { return (GameState.researchedTechs || []).includes(this.TECH); },

    tripOf: function (vehicleId) { return this._state().trips.find(x => x.vehicle === vehicleId) || null; },

    // Numbers of a vehicle for the destination: 'brno', otherwise the nearby town.
    _route: function (vehicleId, dest) {
        const v = this.VEHICLES[vehicleId];
        return dest === 'brno' ? { ...v, ...v.brno } : v;
    },

    // ── Market day ───────────────────────────────────────────
    nextDeparture: function () {
        const now = Date.now();
        const daysLeft = (this.MARKET_WEEKDAY - TimeSys.gameWeekday() + 7) % 7;
        if (daysLeft === 0) return now;
        const at = now + (daysLeft * 24 - TimeSys.gameHour(true) + this.DEPART_HOUR) * this.HOUR;
        return Math.floor(at / 60000) * 60000; // gameHour has no seconds
    },

    // ── Animals ──────────────────────────────────────────────
    // Reserved from loading until the return; on the road only from the departure.
    isReserved: function (animal) { return !!(animal && animal.haulUntil && animal.haulUntil > Date.now()); },
    isOnRoad: function (animal) { return this.isReserved(animal) && animal.haulFrom <= Date.now(); },

    animalTag: function (animal) {
        if (!this.isReserved(animal)) return '';
        return ' <span style="opacity:0.7;">🛞 ' + t(this.isOnRoad(animal) ? 'haulage.tagRoad' : 'haulage.tagReserved') + '</span>';
    },

    _freeOxen: function () {
        const st = GameState.cowbyre;
        return ((st && st.animals) || []).filter(a => a.type === 'vul' && !this.isReserved(a));
    },

    _freeShodHorses: function () {
        const st = GameState.stable;
        return ((st && st.animals) || []).filter(a => a.shoeDurability > 0 && !this.isReserved(a))
            .sort((a, b) => b.shoeDurability - a.shoeDurability);
    },

    // ── Drivers ──────────────────────────────────────────────
    drivers: function () {
        const now = Date.now();
        return (GameState.conversi || []).filter(k => !(k.awayUntil && k.awayUntil > now)
            && !(k.injuredUntil && k.injuredUntil > now)
            && !(k.penanceUntil && k.penanceUntil > now)
            && !k.admittedToInfirmarium
            && (k.fatigue || 0) < this.DRIVER_MAX_FATIGUE);
    },

    // ── Risk, escort and length of the journey ───────────────
    // All three are settled at loading, so that the player knows them before he sends the vehicle.
    // The journey a mercenary goes with; trip.escort = his id or false
    escortTrip: function (id) { return this._state().trips.find(x => x.escort === id); },
    _freeEscorts: function () { return CellariumSystem.mercenariesReady().filter(m => !this.escortTrip(m.id)); },

    // { chance, reasons: [text] }
    _risk: function (driverId, escort, base = this.ROBBERY_CHANCE) {
        const pct = x => Math.abs(Math.round(x * 100));
        let chance = base;
        const reasons = [];
        if (ChroniconSystem.getBuffs().tension > this.UNREST_TENSION) {
            chance += this.UNREST_CHANCE;
            reasons.push(this._fill(t('haulage.riskUnrest'), { points: pct(this.UNREST_CHANCE) }));
        }
        const driver = (GameState.conversi || []).find(k => k.id === driverId);
        if (driver && driver.rosterId === this.CARTER_ID) {
            chance += this.CARTER_CHANCE;
            reasons.push(this._fill(t('haulage.riskCarter'), { name: driver.name, points: pct(this.CARTER_CHANCE) }));
        }
        if (escort) {
            chance *= this.ESCORT_FACTOR;
            reasons.push(t('haulage.riskEscort'));
        }
        if (reasons.length) reasons.unshift(this._fill(t('haulage.riskBase'), { points: pct(base) }));
        return { chance: chance, reasons: reasons };
    },

    // { hours, reasons: [text] }
    _journey: function (vehicleId, dest) {
        const base = this._route(vehicleId, dest).hours;
        let hours = base;
        const reasons = [];
        if (WeatherSystem.countWetDays(3).wet >= 3) {
            hours = base * this.MUD_FACTOR;
            reasons.push(this._fill(t('haulage.delayMud'), { hours: hours - base }));
        }
        if (['krize', 'zanikajici', 'mrtvy'].includes(ChroniconSystem.getActorStatus(this.FERRYMAN))) {
            hours += this.FERRY_CLOSED_HOURS;
            reasons.push(this._fill(t('haulage.delayFerry'), { hours: this.FERRY_CLOSED_HOURS }));
        }
        return { hours: hours, reasons: reasons };
    },

    toggleEscort: function (id) { if (this._draft) { this._draft.escort = this._draft.escort !== id && id; this._refresh(); } },

    _percent: function (chance) {
        return (Math.round(chance * 1000) / 10).toLocaleString(this._lang() === 'en' ? 'en-GB' : 'cs-CZ');
    },

    // ── Goods and prices ─────────────────────────────────────
    isBulk: function (itemId) { return itemId in this.BULK_GOODS; },

    // Price of one piece before saturation, or null when the goods may not be loaded.
    price: function (itemId) {
        if (this.isBulk(itemId)) {
            const own = this.BULK_GOODS[itemId];
            if (own !== null) return own;
            return Math.max(1, Math.round(ContactsDB.mlynar.sellBonus.items[itemId] * 1.10));
        }
        if (itemId in this.OTHER_GOODS) return this.OTHER_GOODS[itemId];
        const cat = CellariumSystem.ITEM_CAT[itemId];
        if (cat !== 'food' && cat !== 'food_raw' && !this.ALLOWED_FOOD.includes(itemId)
            && !this.ALLOWED_MATERIALS.includes(itemId)) return null;
        return CellariumSystem.calcPrice(itemId, 'market', true);
    },

    // Goods in stock that the vehicle may carry, dearest first.
    goodsFor: function (vehicleId) {
        const bulkOnly = this.VEHICLES[vehicleId].bulkOnly;
        return Object.keys(GameState.inventory)
            .filter(id => GameState.inventory[id] >= 1 && ItemsDB[id] && (!bulkOnly || this.isBulk(id)))
            .map(id => ({ id: id, have: Math.floor(GameState.inventory[id]), price: this.price(id) }))
            .filter(g => g.price)
            .sort((a, b) => b.price - a.price || (a.id < b.id ? -1 : 1));
    },

    _soldAt: function (marketKey, itemId) {
        const s = this._state().sold;
        return s.market === marketKey ? (s.items[itemId] || 0) : 0;
    },

    _saleTotal: function (vehicleId, price, qty, soldBefore, dest) {
        return CellariumSystem._calcSaturatedSale(price, qty, soldBefore, null, this._route(vehicleId, dest).scale).total;
    },

    _loadCount: function (load) { return Object.keys(load).reduce((s, id) => s + load[id], 0); },

    // ── What keeps the vehicle at home ───────────────────────
    // First unmet condition as a finished sentence, or null. Used by the panel and by dispatch().
    blockReason: function (vehicleId, draft) {
        const v = this._route(vehicleId, draft && draft.dest);
        if (!this.hasTech()) return this._fill(t('haulage.needTech'), { tech: tName(this.TECH) });
        if (this._yardTier() < v.tier) return this._fill(t('haulage.needVehicle'), { name: this.vehicleName(vehicleId) });
        if (this.tripOf(vehicleId)) return t('haulage.alreadyAway');
        // a vehicle that can go to Brno is not held at home by the town market
        if ((draft ? draft.dest !== 'brno' : !v.brno) && this._wentToMarket(vehicleId)) return t('haulage.alreadyWent');
        if (v.oxen && this._freeOxen().length < v.oxen) return t('haulage.needOx');
        if (v.horses && this._freeShodHorses().length < v.horses) return t(v.horses > 1 ? 'haulage.needHorses' : 'haulage.needHorse');
        const load = draft ? draft.load : {};
        for (const id in v.feed) {
            if ((GameState.inventory[id] || 0) - (load[id] || 0) < v.feed[id]) {
                return this._fill(t('haulage.needFeed'), { qty: v.feed[id], item: iName(id) });
            }
        }
        if (!this.drivers().length) return t('haulage.needDriver');
        if (!draft) return null;
        if (!this._loadCount(load)) return t('haulage.needLoad');
        if (!this.drivers().some(k => k.id === draft.driverId)) return t('haulage.pickDriver');
        return null;
    },

    _wentToMarket: function (vehicleId) {
        return this._state().lastMarket[vehicleId] === TimeSys.gameDateKey(this.nextDeparture());
    },

    // ── Loading panel ────────────────────────────────────────
    openLoading: function (vehicleId) {
        const reason = this.blockReason(vehicleId);
        if (reason) { UI.notify('⚠️ ' + reason, true); return; }
        const men = this.drivers().sort((a, b) => (a.fatigue || 0) - (b.fatigue || 0));
        // an idle man first, so that the default choice takes nobody away from his work
        const driver = men.find(k => !k.task) || men[0];
        this._draft = { vehicle: vehicleId, load: {}, driverId: driver.id, escort: false,
            dest: this.VEHICLES[vehicleId].brno && this._wentToMarket(vehicleId) ? 'brno' : 'town', reams: 0 };
        this._refresh();
    },

    closeLoading: function () { this._draft = null; this._refresh(); },

    pickDriver: function (konvrsId) { if (this._draft) { this._draft.driverId = konvrsId; this._refresh(); } },

    pickDest: function (dest) { if (this._draft) { this._draft.dest = dest; this._draft.reams = 0; this._refresh(); } },

    addReams: function (delta) {
        if (!this._draft) return;
        this._draft.reams = Math.max(0, Math.min(this.MAX_REAMS, this._draft.reams + delta));
        this._refresh();
    },

    addLoad: function (itemId, delta) {
        const d = this._draft;
        if (!d) return;
        const room = this.VEHICLES[d.vehicle].capacity - this._loadCount(d.load);
        const now = d.load[itemId] || 0;
        const next = Math.max(0, now + Math.min(delta, room, Math.floor(GameState.inventory[itemId] || 0) - now));
        if (next) d.load[itemId] = next; else delete d.load[itemId];
        this._refresh();
    },

    dispatch: function () {
        const d = this._draft;
        if (!d) return;
        const reason = this.blockReason(d.vehicle, d);
        if (reason) { UI.notify('⚠️ ' + reason, true); return; }
        // the stock may have changed (spoilage, use) since the goods were picked
        for (const id in d.load) {
            if ((GameState.inventory[id] || 0) < d.load[id]) {
                delete d.load[id];
                UI.notify('⚠️ ' + this._fill(t('haulage.stockChanged'), { item: iName(id) }), true);
                this._refresh();
                return;
            }
        }

        const brno = d.dest === 'brno';
        const v = this._route(d.vehicle, d.dest);
        const st = this._state();
        const departAt = brno ? Date.now() : this.nextDeparture();
        const returnAt = departAt + this._journey(d.vehicle, d.dest).hours * this.HOUR;
        const escort = this._freeEscorts().some(m => m.id === d.escort) && d.escort;
        const marketKey = TimeSys.gameDateKey(departAt);
        if (!brno && st.sold.market !== marketKey) st.sold = { market: marketKey, items: {} };

        const cargo = Object.keys(d.load).map(id => {
            const line = { id: id, qty: d.load[id], price: this.price(id), soldBefore: brno ? 0 : this._soldAt(marketKey, id) };
            if (!brno) st.sold.items[id] = line.soldBefore + line.qty;
            Game.removeItem(id, line.qty);
            return line;
        });
        for (const id in v.feed) Game.removeItem(id, v.feed[id]);

        const team = v.oxen ? this._freeOxen().slice(0, v.oxen) : v.horses ? this._freeShodHorses().slice(0, v.horses) : [];
        team.forEach(a => {
            a.haulFrom = departAt;
            a.haulUntil = returnAt;
            if (v.shoeWear) FarmyardSystem.applyShoeWear(a, v.shoeWear);
        });

        const driver = GameState.conversi.find(k => k.id === d.driverId);
        const previousTask = driver.task || null;
        driver.task = null;
        driver.awayTask = 'haulage';
        driver.awayUntil = returnAt;

        st.trips.push({
            vehicle: d.vehicle, driverId: driver.id, driverName: driver.name, previousTask: previousTask,
            cargo: cargo, departAt: departAt, returnAt: returnAt,
            escort: escort, risk: this._risk(driver.id, escort, v.risk).chance, dest: d.dest, reams: d.reams,
        });
        const trip = this.tripOf(d.vehicle);
        if (!brno) st.lastMarket[d.vehicle] = marketKey;
        this._draft = null;
        if (departAt > Date.now()) {
            this._announce(trip, '🛞 ' + this._fill(t('haulage.loadedWaits'),
                { vehicle: this.vehicleName(d.vehicle), name: driver.name, back: this._when(returnAt) }), 'obchod');
        } else {
            this._announceDeparture(trip);
        }
        Game.save();
        this._refresh();
    },

    // ── Messages ─────────────────────────────────────────────
    // One message per journey in the monastery's news: each new state replaces the previous one,
    // so the panel never says "loaded" about a vehicle that is on the road or back.
    _announce: function (trip, text, category) {
        if (trip.noticeId) GameState.notifications = (GameState.notifications || []).filter(n => n.id !== trip.noticeId);
        UI.notifyPanel(text, category);
        trip.noticeId = GameState.notifications[0].id;
    },

    _announceDeparture: function (trip) {
        trip.onRoad = true;
        this._announce(trip, '🛞 ' + this._fill(t(trip.dest === 'brno' ? 'haulage.departedBrno' : 'haulage.departed'),
            { vehicle: this.vehicleName(trip.vehicle), name: trip.driverName, back: this._when(trip.returnAt, null, trip.dest === 'brno') }), 'obchod');
    },

    // ── Departure and return ─────────────────────────────────
    // Called from the game tick after Game.checkConversiReturns; also settles journeys that
    // ended while the game was closed.
    tick: function () {
        if (!GameState.haulage || !GameState.haulage.trips.length) return;
        const now = Date.now();
        const done = GameState.haulage.trips.filter(x => x.returnAt <= now);
        const leaving = GameState.haulage.trips.filter(x => x.returnAt > now && x.departAt <= now && !x.onRoad);
        if (!done.length && !leaving.length) return;
        GameState.haulage.trips = GameState.haulage.trips.filter(x => x.returnAt > now);
        done.forEach(trip => this._settle(trip));
        leaving.forEach(trip => this._announceDeparture(trip));
        Game.save();
        this._refresh();
    },

    // The untouched goods are sold at once. Goods that robbers demand wait as a raid for the player.
    _settle: function (trip) {
        const raid = Math.random() < (trip.risk === undefined ? this.ROBBERY_CHANCE : trip.risk) ? this._raidOf(trip) : null;
        let pieces = 0, income = 0, fees = 0;
        trip.cargo.forEach(line => {
            const taken = raid ? raid.lines.find(x => x.id === line.id) : null;
            const qty = line.qty - (taken ? taken.qty : 0);
            if (qty <= 0) return;
            const sale = this._sell(line.id, qty, this._saleTotal(trip.vehicle, line.price, qty, line.soldBefore, trip.dest), trip.dest);
            pieces += qty;
            income += sale.total;
            fees += sale.fee;
        });
        const brno = trip.dest === 'brno';
        const toll = Math.min(this._route(trip.vehicle, trip.dest).toll, income);
        const place = brno ? 'haulage.brnoName' : 'haulage.townName';
        CellariumSystem.recordCommissionExpense(t('haulage.tollLedger'), toll, tIn(place, 'cs'), tIn(place, 'en'));
        CellariumSystem.addGrose(income - toll);
        if (toll) ChroniconSystem._reportActorFavorIfNewDay(this.FERRYMAN);
        const reams = Math.min(trip.reams || 0, Math.floor(CellariumSystem.getGrose() / this.REAM_PRICE));
        const paper = reams * this.REAM_PIECES;
        if (reams) {
            CellariumSystem.recordTransaction('buy', 'paper', paper, this.REAM_PRICE / this.REAM_PIECES, 'brno');
            CellariumSystem.addGrose(-reams * this.REAM_PRICE);
            Game.addItem('paper', paper);
        }
        this._releaseDriver(trip);

        const st = this._state();
        if (!st.last) st.last = {};
        st.last[trip.vehicle] = { at: trip.returnAt, qty: pieces, total: income - toll, raid: raid ? 'pending' : null, paper: paper };

        const late = Date.now() - trip.returnAt > this.LATE_NOTE_MS;
        const text = lang => '🛞 ' + this._fill(tIn(raid ? 'haulage.returnedRaid' : brno ? 'haulage.returnedBrno' : 'haulage.returned', lang), {
            name: trip.driverName, vehicle: this.vehicleName(trip.vehicle, lang), qty: pieces, total: income - toll, costs: toll + fees,
        }) + (reams ? ' ' + this._fill(tIn('haulage.paperBought', lang), { qty: paper, paid: reams * this.REAM_PRICE }) : '')
            + (reams < (trip.reams || 0) ? ' ' + tIn('haulage.paperShort', lang) : '')
            + (late ? ' ' + this._fill(tIn('haulage.lateNote', lang), { back: this._when(trip.returnAt, lang, true) }) : '');
        Game.addKronikaEntry(raid ? 'important' : 'minor', text('cs'), text('en'),
            raid ? '🛞 Latrones currum invaserunt.' : '🛞 Currus e foro rediit.');
        this._announce(trip, text(this._lang()), raid ? 'udalost' : 'obchod');
        if (reams) this._clue(trip);
        if (raid) {
            if (!st.raids) st.raids = [];
            st.raids.push(raid);
            NotificationSystem.pendingEvent({
                id: raid.id, icon: '🏴', source: 'haulage_raid',
                title: this._fill(t('haulage.raidTitle'), { vehicle: this.vehicleName(raid.vehicle) }),
            });
        }
    },

    // Three hints, one for each journey that brought paper. They name no press; the story ends open here.
    _clue: function (trip) {
        const st = this._state();
        const n = (st.clues || 0) + 1;
        if (n > 3) return;
        st.clues = n;
        const ctirad = ((GameState.dormitorium && GameState.dormitorium.brothers) || []).some(b => b.rosterId === 'b_ctirad');
        const key = 'haulage.clue' + n + (n === 3 && !ctirad ? '_alone' : '');
        const text = lang => '📄 ' + this._fill(tIn(key, lang), { name: trip.driverName });
        Game.addKronikaEntry('important', text('cs'), text('en'), '📄 ' + ['Quid tanta charta?', 'Charta rarescit.', 'Duae imagines, una cicatrix.'][n - 1]);
        UI.notifyPanel(text(this._lang()), 'udalost');
    },

    // Guild rule, ledger entry; the money itself is added by the caller.
    _sell: function (itemId, qty, gross, dest) {
        const guild = CellariumSystem._applyGuildRule(itemId, qty, gross);
        CellariumSystem.recordTransaction('sell', itemId, qty, Math.round(guild.total / qty), dest === 'brno' ? 'brno' : 'nearTown');
        return guild;
    },

    // ── Raid ─────────────────────────────────────────────────
    // Robbers demand ROBBERY_SHARE of every kind of goods, at least one piece. The value is what
    // these pieces would add to the sale of the rest.
    _raidOf: function (trip) {
        const lines = trip.cargo.map(line => {
            const qty = Math.round(line.qty * this.ROBBERY_SHARE);
            return { line: line, qty: qty };
        });
        if (!lines.some(x => x.qty)) lines[0].qty = 1;
        const taken = lines.filter(x => x.qty).map(x => ({
            id: x.line.id, qty: x.qty,
            value: this._saleTotal(trip.vehicle, x.line.price, x.line.qty, x.line.soldBefore, trip.dest)
                - this._saleTotal(trip.vehicle, x.line.price, x.line.qty - x.qty, x.line.soldBefore, trip.dest),
        }));
        return {
            id: 'haulage_raid_' + trip.vehicle + '_' + trip.returnAt, vehicle: trip.vehicle, at: trip.returnAt,
            driverName: trip.driverName, escort: trip.escort, lines: taken, dest: trip.dest,
        };
    },

    _goodsText: function (raid, lang) {
        return raid.lines.map(x => x.qty + '× ' + ((lang === 'en' && ItemsDB[x.id].name_en) || ItemsDB[x.id].name)).join(', ');
    },

    _raidValue: function (raid) { return raid.lines.reduce((s, x) => s + x.value, 0); },
    _ransom: function (raid) { return Math.ceil(this._raidValue(raid) * this.RANSOM_SHARE); },

    openRaid: function (raidId) {
        const raid = (this._state().raids || []).find(x => x.id === raidId);
        if (!raid) { NotificationSystem.resolvePendingEvent(raidId); return; }
        const small = s => `<br><small style="opacity:0.7; font-weight:normal; text-transform:none; letter-spacing:0;">${s}</small>`;
        const fill = s => this._fill(t(s), {
            name: raid.driverName, vehicle: this.vehicleName(raid.vehicle), value: this._raidValue(raid), ransom: this._ransom(raid),
            goods: this._goodsText(raid, this._lang()), flee: this._percent(this.VEHICLES[raid.vehicle].flee),
        });
        const choices = [
            { label: fill('haulage.raidPay') + small(fill('haulage.raidPayDesc')), type: 'default', effect: () => this._resolveRaid(raid, 'ransom') },
            { label: fill('haulage.raidFlee') + small(fill('haulage.raidFleeDesc')), type: 'default',
                effect: () => this._resolveRaid(raid, Math.random() < this.VEHICLES[raid.vehicle].flee ? 'fled' : 'caught') },
        ];
        const canFight = CellariumSystem.mercenary(raid.escort);
        if (canFight) choices.push({ label: fill('haulage.raidFight') + small(fill('haulage.raidFightDesc')), type: 'default', effect: () => this._fight(raid) });
        choices.push({ label: t('haulage.raidPostpone'), type: 'default', effect: () => {} });
        NotificationSystem.modal({
            icon: '🏴', title: fill('haulage.raidTitle'), choices: choices,
            text: `<div style="font-size:0.88rem; line-height:1.5;">${fill('haulage.raidText')}${canFight ? '' : `<br><br><span style="opacity:0.75;">${t('haulage.raidNoEscort')}</span>`}</div>`,
        });
    },

    // Leaving the battle before it starts gives no result, so the decision stays open.
    _fight: function (raid) {
        MercenaryBattle.open(outcome => {
            const end = { victory: 'won', escape: 'halved', defeat: 'lost' }[outcome.result];
            if (end) this._resolveRaid(raid, end);
        }, raid.driverName, { id: 'wagon' }, raid.escort);
    },

    // end: ransom | fled | caught | won | halved | lost
    _resolveRaid: function (raid, end) {
        const st = this._state();
        if (!(st.raids || []).some(x => x.id === raid.id)) return;
        st.raids = st.raids.filter(x => x.id !== raid.id);
        NotificationSystem.resolvePendingEvent(raid.id);

        const share = { ransom: 1, fled: 1, won: 1, halved: 0.5, caught: 0, lost: 0 }[end];
        const ransom = end === 'ransom' ? this._ransom(raid) : 0;
        let pieces = 0, income = 0;
        raid.lines.forEach(line => {
            const qty = Math.round(line.qty * share);
            if (!qty) return;
            pieces += qty;
            income += this._sell(line.id, qty, Math.round(line.value * qty / line.qty), raid.dest).total;
        });
        CellariumSystem.recordCommissionExpense(t('haulage.ransomLedger'), ransom, tIn('haulage.robbers', 'cs'), tIn('haulage.robbers', 'en'));
        CellariumSystem.addGrose(income - ransom);

        const last = st.last && st.last[raid.vehicle];
        if (last && last.at === raid.at) {
            last.qty += pieces;
            last.total += income - ransom;
            last.raid = end;
        }
        const text = lang => '🏴 ' + this._fill(tIn('haulage.raidEnd_' + end, lang), {
            name: raid.driverName, vehicle: this.vehicleName(raid.vehicle, lang), qty: pieces, total: income - ransom, ransom: ransom,
            goods: this._goodsText(raid, lang),
        });
        Game.addKronikaEntry('important', text('cs'), text('en'), share ? '🏴 Merces servatae sunt.' : '🏴 Latrones merces abstulerunt.');
        UI.notifyPanel(text(this._lang()), 'udalost');
        Game.save();
        this._refresh();
    },

    // The driver goes back to the work he left, if the place is still free.
    _releaseDriver: function (trip) {
        const k = (GameState.conversi || []).find(x => x.id === trip.driverId);
        if (!k) return;
        k.awayTask = null;
        k.awayUntil = null;
        k.fatigue = Math.min(100, (k.fatigue || 0) + this.DRIVER_FATIGUE);
        const cfg = trip.previousTask && ConversiManager.CONVERSI_TASKS[trip.previousTask];
        if (!k.task && cfg && !cfg.away && !ConversiManager.conversiTaskGate(trip.previousTask).locked
            && ConversiManager.conversiTaskCount(trip.previousTask, k.id) < ConversiManager.conversiTaskSlots(trip.previousTask)) {
            k.task = trip.previousTask;
        }
    },

    // ── Render (inside the Wheelwright's Workshop tab) ───────
    _refresh: function () {
        const el = document.getElementById('home-kolarna-content');
        if (el && el.offsetParent !== null) el.innerHTML = KolarnaManager.render();
    },

    _when: function (ts, lang, withDate) {
        const parts = { timeZone: 'Europe/Prague', weekday: 'long', hour: 'numeric', minute: '2-digit' };
        if (withDate) { parts.day = 'numeric'; parts.month = 'numeric'; }
        return new Date(ts).toLocaleString((lang || this._lang()) === 'en' ? 'en-GB' : 'cs-CZ', parts);
    },

    render: function () {
        if (this._yardTier() < 1) return '';
        let h = `<div style="background:rgba(0,0,0,0.03); padding:14px; border-radius:8px; margin-bottom:12px;">`;
        h += `<div style="font-weight:bold; font-size:0.85rem; margin-bottom:6px;">🛞 ${t('haulage.title')}</div>`;
        if (!this.hasTech()) {
            return h + `<div style="font-size:0.82rem; opacity:0.75; font-style:italic;">${this._fill(t('haulage.lockedTech'), { tech: '<strong>' + tName(this.TECH) + '</strong>' })}</div></div>`;
        }
        h += `<div style="font-size:0.78rem; opacity:0.75; margin-bottom:10px;">${t('haulage.intro')}</div>`;
        if (this._draft) return h + this._renderLoading() + `</div>`;
        h += `<div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:8px;">`;
        Object.keys(this.VEHICLES).forEach(id => { h += this._renderVehicle(id); });
        return h + `</div></div>`;
    },

    _renderVehicle: function (id) {
        const v = this.VEHICLES[id];
        const trip = this.tripOf(id);
        const reason = this.blockReason(id);
        const facts = [
            this._fill(t('haulage.factLoad'), { qty: v.capacity }) + (v.bulkOnly ? ' — ' + t('haulage.factBulk') : ''),
            this._fill(t('haulage.factTime'), { hours: this._journey(id).hours }),
        ];
        if (v.oxen) facts.push(t('haulage.factOx'));
        if (v.horses) facts.push(t('haulage.factHorse'));
        if (v.brno) facts.push(this._fill(t('haulage.factBrno'), { days: Math.ceil(this._journey(id, 'brno').hours / 24), horses: v.brno.horses }));
        const feed = Object.keys(v.feed).map(f => v.feed[f] + '× ' + iName(f)).join(', ');
        if (feed) facts.push(this._fill(t('haulage.factFeed'), { feed: feed }));

        let foot;
        if (trip) {
            const waiting = trip.departAt > Date.now();
            foot = `<div style="font-size:0.78rem;">${waiting ? '⏳' : '🛞'} ${this._fill(t(waiting ? 'haulage.statusWaiting' : 'haulage.statusRoad'),
                { name: trip.driverName, depart: this._when(trip.departAt), back: this._when(trip.returnAt, null, trip.dest === 'brno') })}</div>`;
        } else if (reason) {
            foot = `<div style="font-size:0.76rem; color:#b05a3c;">${reason}</div>`;
        } else {
            foot = `<button class="craft-btn" style="font-size:0.8rem;" onclick="HaulageSystem.openLoading('${id}')">📦 ${t('haulage.load')}</button>`;
        }
        const last = !trip && this._state().last && this._state().last[id];
        if (last) {
            const raid = last.robbed ? 'lost' : last.raid; // robbed: journeys settled before P-2
            const open = (this._state().raids || []).find(x => x.vehicle === id && x.at === last.at);
            foot = `<div style="font-size:0.76rem; margin-bottom:8px;">${raid ? '🏴' : '💰'} ${this._fill(t('haulage.last'),
                { back: this._when(last.at, null, true), qty: last.qty, total: last.total })}${last.paper ? ' ' + this._fill(t('haulage.lastPaper'), { qty: last.paper }) : ''}${raid ? ' ' + t('haulage.lastRaid_' + raid) : ''}${open
                ? `<br><button class="craft-btn" style="font-size:0.76rem; margin:6px 0 0 0;" onclick="HaulageSystem.openRaid('${open.id}')">🏴 ${t('haulage.raidDecide')}</button>` : ''}</div>` + foot;
        }
        return `<div style="padding:10px 12px; background:rgba(197,160,89,0.06); border:1px solid rgba(197,160,89,0.2); border-radius:8px; display:flex; flex-direction:column; gap:6px;">
      <div style="font-weight:bold; font-size:0.86rem;">${v.icon} ${this.vehicleName(id)}</div>
      <div style="font-size:0.74rem; opacity:0.75; line-height:1.45;">${facts.join('<br>')}</div>
      <div style="margin-top:auto;">${foot}</div>
    </div>`;
    },

    _renderLoading: function () {
        const d = this._draft;
        const v = this._route(d.vehicle, d.dest);
        const brno = d.dest === 'brno';
        const departAt = brno ? Date.now() : this.nextDeparture();
        const marketKey = TimeSys.gameDateKey(departAt);
        const count = this._loadCount(d.load);
        const goods = this.goodsFor(d.vehicle);
        const btn = 'class="craft-btn" style="margin:0; padding:4px 9px; font-size:0.74rem; min-width:34px;"';

        let h = `<div style="font-weight:bold; font-size:0.86rem; margin-bottom:8px;">${v.icon} ${this.vehicleName(d.vehicle)} — ${count}/${v.capacity}</div>`;
        const pick = (on, click, title, note) => `<button onclick="${click}" aria-pressed="${on}" style="cursor:pointer; border:1px solid rgba(197,160,89,0.4); padding:6px 10px; border-radius:6px; font-size:0.74rem; background:${on ? '#8a3324' : 'rgba(197,160,89,0.15)'}; color:${on ? '#fcf5e5' : 'inherit'};">${title}<br><span style="font-size:0.64rem; opacity:0.8;">${note}</span></button>`;
        if (this.VEHICLES[d.vehicle].brno) {
            h += `<div style="font-size:0.74rem; font-weight:bold; margin-bottom:6px;">${t('haulage.dest')}</div><div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">`
                + pick(!brno, "HaulageSystem.pickDest('town')", t('haulage.destTown'), t('haulage.destTownNote'))
                + pick(brno, "HaulageSystem.pickDest('brno')", t('haulage.brnoName'), t('haulage.destBrnoNote')) + `</div>`;
        }
        if (!goods.length) h += `<div style="font-size:0.8rem; opacity:0.75; font-style:italic; margin-bottom:10px;">${t(v.bulkOnly ? 'haulage.noBulkGoods' : 'haulage.noGoods')}</div>`;

        let expected = 0;
        h += `<div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(270px,1fr)); gap:6px; margin-bottom:12px;">`;
        goods.forEach(g => {
            const qty = d.load[g.id] || 0;
            const standing = CellariumSystem._guildStanding(g.id);
            if (qty) expected += this._saleTotal(d.vehicle, g.price, qty, brno ? 0 : this._soldAt(marketKey, g.id), d.dest) * (standing === 'granted' ? 0.9 : 1);
            const full = count >= v.capacity || qty >= g.have ? 'disabled' : '';
            const guild = standing === 'missing'
                ? `<div style="font-size:0.66rem; color:#b05a3c;">⚠️ ${t('haulage.noPrivilege')}</div>` : '';
            h += `<div style="display:flex; align-items:center; gap:6px; padding:6px 8px; background:rgba(0,0,0,${qty ? '0.07' : '0.03'}); border-radius:6px;">
        <span style="font-size:1.2rem;">${ItemsDB[g.id].icon || '📦'}</span>
        <div style="flex:1; min-width:0; font-size:0.76rem;"><strong>${iName(g.id)}</strong>
          <div style="font-size:0.68rem; opacity:0.75;">${this._fill(t('haulage.goodsLine'), { have: g.have, price: g.price })}</div>${guild}</div>
        <button ${btn} aria-label="−5 ${iName(g.id)}" onclick="HaulageSystem.addLoad('${g.id}',-5)" ${qty ? '' : 'disabled'}>−5</button>
        <span style="min-width:22px; text-align:center; font-weight:bold; font-size:0.8rem;">${qty}</span>
        <button ${btn} aria-label="+5 ${iName(g.id)}" onclick="HaulageSystem.addLoad('${g.id}',5)" ${full}>+5</button>
        <button ${btn} onclick="HaulageSystem.addLoad('${g.id}',${v.capacity})" ${full}>${t('haulage.max')}</button>
      </div>`;
        });
        h += `</div>`;

        if (brno) {
            h += `<div style="font-size:0.74rem; font-weight:bold; margin-bottom:6px;">${t('haulage.paper')}</div><div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; font-size:0.76rem; margin-bottom:12px;">
        <button ${btn} aria-label="−1 ${t('haulage.paper')}" onclick="HaulageSystem.addReams(-1)" ${d.reams ? '' : 'disabled'}>−1</button>
        <span style="min-width:22px; text-align:center; font-weight:bold; font-size:0.8rem;">${d.reams}</span>
        <button ${btn} aria-label="+1 ${t('haulage.paper')}" onclick="HaulageSystem.addReams(1)" ${d.reams < this.MAX_REAMS ? '' : 'disabled'}>+1</button>
        <button ${btn} onclick="HaulageSystem.addReams(${this.MAX_REAMS})" ${d.reams < this.MAX_REAMS ? '' : 'disabled'}>${this.MAX_REAMS}</button>
        <span>${this._fill(t('haulage.paperNote'), { pieces: this.REAM_PIECES, price: this.REAM_PRICE, max: this.MAX_REAMS, have: Math.floor(GameState.inventory.paper || 0) })}</span></div>`;
        }

        h += `<div style="font-size:0.74rem; font-weight:bold; margin-bottom:6px;">${t('haulage.driver')}</div><div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">`;
        this.drivers().forEach(k => {
            const cur = k.id === d.driverId;
            const work = k.task ? ConversiManager.conversiTaskLabel(k.task) : t('haulage.idle');
            h += pick(cur, `HaulageSystem.pickDriver('${k.id}')`, k.name, work);
        });
        h += `</div>`;

        h += `<div style="font-size:0.74rem; font-weight:bold; margin-bottom:6px;">${t('haulage.escort')}</div><div style="font-size:0.76rem; margin-bottom:12px;">`;
        const men = CellariumSystem.mercenaries(), free = this._freeEscorts();
        if (!men.length) h += `<span style="opacity:0.75;">${t('haulage.escortNone')}</span>`;
        else if (!free.length) h += `<span style="opacity:0.75;">${men.map(m => CellariumSystem.mercenaryAwayText(m) || t('haulage.escortBusy')).join(' ')}</span>`;
        else h += free.map(m => `<label style="display:block; cursor:pointer;"><input type="checkbox" ${d.escort === m.id ? 'checked' : ''} onchange="HaulageSystem.toggleEscort('${m.id}')"> ${m.icon} ${this._fill(t('haulage.escortTake'), { name: this._lang() === 'en' ? m.name_en : m.name })}</label>`).join('');
        h += `</div>`;

        const feed = Object.keys(v.feed).map(f => v.feed[f] + '× ' + iName(f)).join(', ');
        const risk = this._risk(d.driverId, d.escort, v.risk);
        const journey = this._journey(d.vehicle, d.dest);
        const backAt = departAt + journey.hours * this.HOUR;
        const rows = [
            this._fill(t('haulage.sumIncome'), { total: Math.round(expected) }),
            ...(d.reams ? [this._fill(t('haulage.sumPaper'), { qty: d.reams * this.REAM_PIECES, paid: d.reams * this.REAM_PRICE })] : []),
            this._fill(t('haulage.sumToll'), { toll: v.toll }) + (feed ? ' · ' + this._fill(t('haulage.factFeed'), { feed: feed }) : ''),
            this._fill(t('haulage.sumRisk'), { risk: this._percent(risk.chance), share: Math.round(this.ROBBERY_SHARE * 100),
                why: risk.reasons.length ? ` <span style="opacity:0.75;">(${risk.reasons.join(', ')})</span>` : '' }),
            ...journey.reasons,
            brno ? this._fill(t('haulage.sumBrno'), { back: this._when(backAt, null, true) }) : departAt > Date.now() + 60000
                ? this._fill(t('haulage.sumWait'), { depart: this._when(departAt), back: this._when(backAt) })
                : this._fill(t('haulage.sumNow'), { back: this._when(backAt) }),
        ];
        const reason = this.blockReason(d.vehicle, d);
        h += `<div style="font-size:0.78rem; line-height:1.6; margin-bottom:10px;">${rows.join('<br>')}</div>`;
        if (reason) h += `<div style="font-size:0.76rem; color:#b05a3c; margin-bottom:8px;">${reason}</div>`;
        h += `<div style="display:flex; gap:8px; flex-wrap:wrap;">
      <button class="craft-btn" style="margin:0;" onclick="HaulageSystem.dispatch()" ${reason ? 'disabled' : ''}>🛞 ${t('haulage.send')}</button>
      <button class="craft-btn" style="margin:0; background:rgba(0,0,0,0.25);" onclick="HaulageSystem.closeLoading()">${t('haulage.cancel')}</button>
    </div>`;
        return h;
    },
};

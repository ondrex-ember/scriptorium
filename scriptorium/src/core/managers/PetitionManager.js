// ═══ src/core/managers/PetitionManager.js ═══
// Extrakce z game.js (Krok 2 / D10, refactoring-audit-mrd-19-8-2026.md §2),
// 19.8.2026. Domain: Abbot petice / Ubytovna / Cechy / Pozemky. Původně
// Game.* na řádcích 3423-3604 + 4805-4897 + 4910-5277 (tři nesouvislé
// bloky, HEAD po D2-D5+D9+D12+cleanup). Chování beze změny — pouze přesun
// + přepsání this.addItem/removeItem -> Game.* (D8, needitováno) a
// self-referencí GUILD_GIFT_*/LAND_DESKY_MS/UBYTOVNA_TIER_COSTS ->
// PetitionManager.*. POZOR: conversiCapacity (řádek 4902 původně) VYNECHÁN
// záměrně — patří sémanticky do D14 (Conversi/Dormitorium), ne sem, i
// když seděl mezi těmito bloky v souboru. Zaestává v game.js do D14.
const PetitionManager = {
    // ── How long the abbot takes to reply (approved 24.12.2026) ─────────────
    // Depends on where he is when the petition is sent (AbbotSystem.REPLY_HOURS).
    // The promised time is stored in pet.replyAt and does not move when he travels on.
    // Petitions sent before this change have no replyAt and keep the old 24 h.
    _markSent: function (pet) {
        pet.status = 'pending';
        pet.submittedAt = Date.now();
        pet.replyAt = pet.submittedAt + AbbotSystem.replyHours() * 3600000;
    },

    replyAt: function (pet) {
        const at = pet.replyAt || pet.submittedAt + 86400000;
        // 1 = the Prior is deciding it right now (decideAsPrior)
        return at !== 1 && AbbotAmbush.isCaptive() ? Math.max(at, AbbotAmbush.replyAfter()) : at;
    },

    // The abbot is coming back from captivity: what waited for him gets its new time.
    holdUntilReturn: function () {
        [GameState.abbotPetition, GameState.ubytovnaPetition, GameState.guildPhase0, GameState.guildPetition].forEach(queue => {
            Object.values(queue || {}).filter(p => p && p.status === 'pending').forEach(p => { p.replyAt = this.replyAt(p); });
        });
    },

    replyHoursLeft: function (pet) {
        return Math.max(0, Math.ceil((this.replyAt(pet) - Date.now()) / 3600000));
    },

    // Date and hour in the game year 1465.
    replyDateText: function (pet) {
        const d = new Date(this.replyAt(pet));
        return new Date(1465, d.getMonth(), d.getDate(), d.getHours(), d.getMinutes())
            .toLocaleString(GameState.settings && GameState.settings.language === 'en' ? 'en-GB' : 'cs-CZ',
                { day: 'numeric', month: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    },

    _checkDomusIIConditions: function () {
        if (!(GameState.storage && GameState.storage.domus_conversorum_i && GameState.storage.domus_conversorum_i.built)) {
            return 'denied_phase2';
        }
        const influence = (GameState.persona && GameState.persona.influence && GameState.persona.influence.abbot) || 0;
        if (influence < 40) return 'denied_influence';

        let foodTotal = 0;
        for (const [id, qty] of Object.entries(GameState.inventory || {})) {
            const item = (typeof ItemsDB !== 'undefined') ? ItemsDB[id] : null;
            if (item && item.type === 'food' && typeof qty === 'number') foodTotal += qty;
        }
        if (foodTotal < 50) return 'denied_food';

        const grose = (typeof CellariumSystem !== 'undefined') ? CellariumSystem.getGrose() : 0;
        const txs = (GameState.treasury && GameState.treasury.transactions) || [];
        const ledgerBalance = txs.filter(t => t.type === 'sell').reduce((s, t) => s + t.total, 0)
            - txs.filter(t => t.type === 'buy').reduce((s, t) => s + t.total, 0);
        if (grose < 100 && ledgerBalance <= 0) return 'denied_economy';

        const drinkIds = ['vinum', 'vinum_rubrum', 'vinum_obscurum', 'vinum_baci', 'vinum_praeclarum', 'prima_cervisia', 'cervisia_nigra', 'honey'];
        const hasDrink = drinkIds.some(id => (GameState.inventory[id] || 0) > 0);
        if (!hasDrink) return 'denied_drink';

        if (!(GameState.rank && GameState.rank.monastic === 'prior')) return 'denied_rank';

        return null;
    },

    submitAbbotPetition: function (type) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const cs = lang === 'cs';
        if (!GameState.abbotPetition) GameState.abbotPetition = {};
        if (!GameState.abbotPetition[type]) {
            GameState.abbotPetition[type] = { status: 'none', submittedAt: null, deniedReason: null, inspectionPending: false };
        }
        const pet = GameState.abbotPetition[type];

        // Již odesláno nebo schváleno
        if (pet.status === 'pending') {
            UI.notify(cs ? '⏳ Žádost již byla odeslána. Čekej na odpověď opata.' : '⏳ Petition already submitted. Await the Abbot\'s reply.', true);
            return;
        }
        if (pet.status === 'approved') {
            UI.notify(cs ? '✅ Opat již schválil tuto žádost.' : '✅ The Abbot has already approved this petition.', true);
            return;
        }

        // Validace podmínek — pro fodinu
        if (type === 'fodina') {
            if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_fodina'))) {
                UI.notify(t('abbotPetition.fodina.denied_tech'), true); return;
            }
            if (!(GameState.storage && GameState.storage.fabrica && GameState.storage.fabrica.built)) {
                UI.notify(t('abbotPetition.fodina.denied_fabrica'), true); return;
            }
            if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 50) {
                UI.notify(t('abbotPetition.fodina.denied_groats'), true); return;
            }
            const hasPickaxe = (GameState.inventory['iron_pickaxe'] > 0) || (GameState.inventory['stone_pickaxe'] > 0)
                || (GameState.inventory['worn_iron_pickaxe'] > 0);
            if (!hasPickaxe) {
                UI.notify(t('abbotPetition.fodina.denied_pickaxe'), true); return;
            }
        }

        // Validace podmínek — pro fornax
        if (type === 'fornax') {
            if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_fornax'))) {
                UI.notify(t('abbotPetition.fornax.denied_tech'), true); return;
            }
            if (!(GameState.abbotPetition.fodina && GameState.abbotPetition.fodina.status === 'approved')) {
                UI.notify(t('abbotPetition.fornax.denied_fodina'), true); return;
            }
            if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 80) {
                UI.notify(t('abbotPetition.fornax.denied_groats'), true); return;
            }
            if ((GameState.inventory['charcoal'] || 0) < 15) {
                UI.notify(t('abbotPetition.fornax.denied_charcoal'), true); return;
            }
        }

        // Validace podmínek — pro Furnus (Pekárnu), dilny-pozemky-mrd.md v0.3
        if (type === 'furnus') {
            if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_furnus'))) {
                UI.notify(t('abbotPetition.furnus.denied_tech'), true); return;
            }
            if (!(GameState.landParcels && GameState.landParcels['dvur_pekarsky'] && GameState.landParcels['dvur_pekarsky'].status === 'owned')) {
                UI.notify(t('abbotPetition.furnus.denied_parcel'), true); return;
            }
            if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 60) {
                UI.notify(t('abbotPetition.furnus.denied_groats'), true); return;
            }
            if ((GameState.inventory['clay'] || 0) < 20) {
                UI.notify(t('abbotPetition.furnus.denied_clay'), true); return;
            }
        }

        // Validace podmínek — pro Pekařský dvůr (parcela), dilny-pozemky-mrd.md v0.3.
        // Přísnější brána než u parcel bez matter na dílnu — mirror fornax, ne
        // jen obecný pozemky_active flag (v0.2 §5.1).
        if (type === 'land_dvur_pekarsky') {
            if (!(GameState.flags && GameState.flags.pozemky_active)) {
                UI.notify(t('abbotPetition.land_dvur_pekarsky.denied_regalia'), true); return;
            }
        }

        // Validace podmínek — pro Kovárnu, kovarna-dilna-mrd.md v0.5 (30.8.2026)
        if (type === 'kovarna') {
            if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_kovarna'))) {
                UI.notify(t('abbotPetition.kovarna.denied_tech'), true); return;
            }
            if (!(GameState.landParcels && GameState.landParcels['u_hradby'] && GameState.landParcels['u_hradby'].status === 'owned')) {
                UI.notify(t('abbotPetition.kovarna.denied_parcel'), true); return;
            }
            if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 70) {
                UI.notify(t('abbotPetition.kovarna.denied_groats'), true); return;
            }
            if ((GameState.inventory['anvil'] || 0) < 1) {
                UI.notify(t('abbotPetition.kovarna.denied_anvil'), true); return;
            }
        }

        // Validace podmínek — pro žoldnéřskou ochranu, vyroba-stavby-mrd
        // navazuje (6.9.2026). Jen prostředky — žádná parcela/tech, mirror
        // uživatelův popis ("pokud klášter vyjádří potřebu").
        if (type === 'mercenaries') {
            if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 30) {
                UI.notify(t('abbotPetition.mercenaries.denied_groats'), true); return;
            }
        }

        // Validace podmínek — pro Dvůr u hradební zdi (parcela), mirror land_dvur_pekarsky.
        if (type === 'land_u_hradby') {
            if (!(GameState.flags && GameState.flags.pozemky_active)) {
                UI.notify(t('abbotPetition.land_u_hradby.denied_regalia'), true); return;
            }
        }

        // Validace podmínek — pro Prazdroj (parcela), pivovar-varecne-
        // pravo-mrd.md v0.3 (7.9.2026), mirror land_dvur_pekarsky/land_u_hradby.
        if (type === 'land_prazdroj') {
            if (!(GameState.flags && GameState.flags.pozemky_active)) {
                UI.notify(t('abbotPetition.land_prazdroj.denied_regalia'), true); return;
            }
        }

        // Validace podmínek — pro Zvonařský dvůr (parcela), bell-casting-
        // mrd.md v0.1 (21.9.2026), mirror land_u_hradby/land_prazdroj.
        if (type === 'land_zvonarsky_dvur') {
            if (!(GameState.flags && GameState.flags.pozemky_active)) {
                UI.notify(t('abbotPetition.land_zvonarsky_dvur.denied_regalia'), true); return;
            }
        }

        // Validace podmínek — pro Kolárenský dvůr (parcela), polnosti-iii-
        // vozovy-park-mrd.md v0.1 (18.9.2026), mirror land_zvonarsky_dvur.
        if (type === 'land_kolarensky_dvur') {
            if (!(GameState.flags && GameState.flags.pozemky_active)) {
                UI.notify(t('abbotPetition.land_kolarensky_dvur.denied_regalia'), true); return;
            }
        }

        // Validace podmínek — Chmelnice (tier 1: jen opatovo svolení, bez
        // pozemku; tier 2/3: parcela, mirror land_prazdroj), chmelnice-mrd v0.3.
        if (type === 'chmelnice') {
            if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_humulus'))) {
                UI.notify(t('abbotPetition.chmelnice.denied_tech'), true); return;
            }
        }
        if (type === 'land_chmelnice_ii' || type === 'land_chmelnice_iii') {
            if (!(GameState.flags && GameState.flags.pozemky_active)) {
                UI.notify(t('abbotPetition.' + type + '.denied_regalia'), true); return;
            }
        }

        // Validace podmínek — pro Kovárnu tier 2 (zvonařská výhrň), bell-
        // casting-mrd.md v0.1 (21.9.2026). Mirror kovarna/pivovar přesně,
        // NAVÍC vyžaduje storage.kovarna.built — je to rozšíření existující
        // Kovárny, ne nová budova od nuly.
        if (type === 'kovarna_ii') {
            if (!(GameState.storage && GameState.storage.kovarna && GameState.storage.kovarna.built)) {
                UI.notify(t('abbotPetition.kovarna_ii.denied_kovarna'), true); return;
            }
            if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_ars_campanaria'))) {
                UI.notify(t('abbotPetition.kovarna_ii.denied_tech'), true); return;
            }
            if (!(GameState.landParcels && GameState.landParcels['zvonarsky_dvur'] && GameState.landParcels['zvonarsky_dvur'].status === 'owned')) {
                UI.notify(t('abbotPetition.kovarna_ii.denied_parcel'), true); return;
            }
            if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 85) {
                UI.notify(t('abbotPetition.kovarna_ii.denied_groats'), true); return;
            }
            if ((GameState.inventory['bronz'] || 0) < 5) {
                UI.notify(t('abbotPetition.kovarna_ii.denied_bronz'), true); return;
            }
        }

        // Validace podmínek — pro Pivovar (budova), pivovar-varecne-pravo-
        // mrd.md v0.3 (7.9.2026), mirror kovarna přesně (tech + parcela +
        // groše + distinktivní materiál — bronz místo kovadliny).
        if (type === 'pivovar') {
            if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_regalia'))) {
                UI.notify(t('abbotPetition.pivovar.denied_tech'), true); return;
            }
            if (!(GameState.landParcels && GameState.landParcels['prazdroj'] && GameState.landParcels['prazdroj'].status === 'owned')) {
                UI.notify(t('abbotPetition.pivovar.denied_parcel'), true); return;
            }
            if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 90) {
                UI.notify(t('abbotPetition.pivovar.denied_groats'), true); return;
            }
            if ((GameState.inventory['bronz'] || 0) < 3) {
                UI.notify(t('abbotPetition.pivovar.denied_bronz'), true); return;
            }
        }

        // Validace podmínek — pro Columbarium (Porta)
        if (type === 'columbarium') {
            if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_porta'))) {
                UI.notify(t('abbotPetition.columbarium.denied_tech'), true); return;
            }
            if (!(GameState.columbarium && GameState.columbarium.built)) {
                UI.notify(t('abbotPetition.columbarium.denied_build'), true); return;
            }
        }

        // Validace podmínek — pro Domus Conversorum II
        if (type === 'domus_ii') {
            const deniedKey = this._checkDomusIIConditions();
            if (deniedKey) {
                UI.notify(t('abbotPetition.domus_ii.' + deniedKey), true); return;
            }
        }

        // Validace podmínek — pro Probošta (endgame-branches-reference.md sekce 4.3)
        if (type === 'probost') {
            const fTier = (GameState.templum && GameState.templum.fabricaTier) || 0;
            if (fTier < 1) {
                UI.notify(t('abbotPetition.probost.denied_fabrica'), true); return;
            }
            if (!['armarius', 'prior'].includes(GameState.rank && GameState.rank.monastic)) {
                UI.notify(t('abbotPetition.probost.denied_rank'), true); return;
            }
        }

        // Vše OK — odeslat žádost
        this._markSent(pet);
        pet.deniedReason = null;

        const responseDate = this.replyDateText(pet);

        const kronikaCs = t('abbotPetition.' + type + '.kronika_submit')
            .replace('{responseDate}', responseDate);
        const kronikaEn = (lang === 'en' ? t('abbotPetition.' + type + '.kronika_submit') : '')
            .replace('{responseDate}', responseDate);

        UI.notifyPanel('📜 ' + (cs
            ? 'Žádost odeslána opatovi. '
            : 'Petition submitted to the Abbot. ') + AbbotSystem.replyNote() + ' (' + responseDate + ')', 'system');

        Game.addKronikaEntry('important',
            kronikaCs,
            'Petition submitted. Reply expected by ' + responseDate + '.',
            'Petitio ad abbatem missa. Responsum ' + responseDate + ' exspectatur.'
        );

        Game.save();
        if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
    },


    checkAbbotPetitions: function () {
        if (!GameState.abbotPetition) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const cs = lang === 'cs';
        const now = Date.now();

        ['fodina', 'fornax', 'furnus', 'land_dvur_pekarsky', 'kovarna', 'land_u_hradby', 'land_prazdroj', 'pivovar', 'columbarium', 'domus_ii', 'domus_iii', 'probost', 'mercenaries', 'land_zvonarsky_dvur', 'kovarna_ii', 'land_kolarensky_dvur', 'chmelnice', 'land_chmelnice_ii', 'land_chmelnice_iii'].forEach(type => {
            const pet = GameState.abbotPetition[type];
            if (!pet || pet.status !== 'pending') return;
            if (now < this.replyAt(pet)) return;

            // lhůta uplynula — vyhodnotit
            let deniedKey = null;

            if (type === 'fodina') {
                if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_fodina'))) deniedKey = 'denied_tech';
                else if (!(GameState.storage && GameState.storage.fabrica && GameState.storage.fabrica.built)) deniedKey = 'denied_fabrica';
                else if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 50) deniedKey = 'denied_groats';
                else {
                    const hasPickaxe = (GameState.inventory['iron_pickaxe'] > 0) || (GameState.inventory['stone_pickaxe'] > 0)
                        || (GameState.inventory['worn_iron_pickaxe'] > 0);
                    if (!hasPickaxe) deniedKey = 'denied_pickaxe';
                }
            }

            if (type === 'fornax') {
                if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_fornax'))) deniedKey = 'denied_tech';
                else if (!(GameState.abbotPetition.fodina && GameState.abbotPetition.fodina.status === 'approved')) deniedKey = 'denied_fodina';
                else if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 80) deniedKey = 'denied_groats';
                else if ((GameState.inventory['charcoal'] || 0) < 15) deniedKey = 'denied_charcoal';
            }

            if (type === 'furnus') {
                if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_furnus'))) deniedKey = 'denied_tech';
                else if (!(GameState.landParcels && GameState.landParcels['dvur_pekarsky'] && GameState.landParcels['dvur_pekarsky'].status === 'owned')) deniedKey = 'denied_parcel';
                else if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 60) deniedKey = 'denied_groats';
                else if ((GameState.inventory['clay'] || 0) < 20) deniedKey = 'denied_clay';
            }

            if (type === 'land_dvur_pekarsky') {
                if (!(GameState.flags && GameState.flags.pozemky_active)) deniedKey = 'denied_regalia';
            }

            if (type === 'kovarna') {
                if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_kovarna'))) deniedKey = 'denied_tech';
                else if (!(GameState.landParcels && GameState.landParcels['u_hradby'] && GameState.landParcels['u_hradby'].status === 'owned')) deniedKey = 'denied_parcel';
                else if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 70) deniedKey = 'denied_groats';
                else if ((GameState.inventory['anvil'] || 0) < 1) deniedKey = 'denied_anvil';
            }

            if (type === 'mercenaries') {
                if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 30) deniedKey = 'denied_groats';
            }

            if (type === 'land_u_hradby') {
                if (!(GameState.flags && GameState.flags.pozemky_active)) deniedKey = 'denied_regalia';
            }

            if (type === 'land_prazdroj') {
                if (!(GameState.flags && GameState.flags.pozemky_active)) deniedKey = 'denied_regalia';
            }

            if (type === 'land_zvonarsky_dvur') {
                if (!(GameState.flags && GameState.flags.pozemky_active)) deniedKey = 'denied_regalia';
            }

            if (type === 'land_kolarensky_dvur') {
                if (!(GameState.flags && GameState.flags.pozemky_active)) deniedKey = 'denied_regalia';
            }

            if (type === 'chmelnice') {
                if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_humulus'))) deniedKey = 'denied_tech';
            }

            if (type === 'land_chmelnice_ii' || type === 'land_chmelnice_iii') {
                if (!(GameState.flags && GameState.flags.pozemky_active)) deniedKey = 'denied_regalia';
            }

            if (type === 'kovarna_ii') {
                if (!(GameState.storage && GameState.storage.kovarna && GameState.storage.kovarna.built)) deniedKey = 'denied_kovarna';
                else if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_ars_campanaria'))) deniedKey = 'denied_tech';
                else if (!(GameState.landParcels && GameState.landParcels['zvonarsky_dvur'] && GameState.landParcels['zvonarsky_dvur'].status === 'owned')) deniedKey = 'denied_parcel';
                else if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 85) deniedKey = 'denied_groats';
                else if ((GameState.inventory['bronz'] || 0) < 5) deniedKey = 'denied_bronz';
            }

            if (type === 'pivovar') {
                if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_regalia'))) deniedKey = 'denied_tech';
                else if (!(GameState.landParcels && GameState.landParcels['prazdroj'] && GameState.landParcels['prazdroj'].status === 'owned')) deniedKey = 'denied_parcel';
                else if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < 90) deniedKey = 'denied_groats';
                else if ((GameState.inventory['bronz'] || 0) < 3) deniedKey = 'denied_bronz';
            }

            if (type === 'columbarium') {
                if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_porta'))) deniedKey = 'denied_tech';
                else if (!(GameState.columbarium && GameState.columbarium.built)) deniedKey = 'denied_build';
            }

            if (type === 'domus_ii') {
                deniedKey = this._checkDomusIIConditions();
            }

            if (type === 'probost') {
                const fTier = (GameState.templum && GameState.templum.fabricaTier) || 0;
                if (fTier < 1) deniedKey = 'denied_fabrica';
                else if (!['armarius', 'prior'].includes(GameState.rank && GameState.rank.monastic)) deniedKey = 'denied_rank';
            }

            if (deniedKey) {
                // Zamítnout
                pet.status = 'denied';
                pet.deniedReason = deniedKey;
                const reason = t('abbotPetition.' + type + '.' + deniedKey);
                UI.notifyPanel('❌ ' + (cs ? 'Opat zamítl žádost.' : 'The Abbot denied the petition.') + ' ' + reason, 'warning');
                Game.addKronikaEntry('important',
                    t('abbotPetition.' + type + '.kronika_denied').replace('{reason}', reason),
                    'The Abbot denied the petition. Reason: ' + reason,
                    'Abbas petitionem negavit.'
                );
                // Reset na none — hráč může zkusit znovu
                setTimeout(() => { pet.status = 'none'; pet.submittedAt = null; Game.save(); }, 3000);
            } else {
                // Schválit
                pet.status = 'approved';
                pet.inspectionPending = true;
                if (type === 'probost') {
                    if (!GameState.rank) GameState.rank = {};
                    GameState.rank.probost = true;
                }
                if (type === 'columbarium') {
                    if (typeof FarmyardSystem !== 'undefined') FarmyardSystem._ensureAnimals();
                    const _cfg = (typeof FarmyardSystem !== 'undefined') ? FarmyardSystem.COLUMBARIUM_CFG : null;
                    if (!GameState.columbarium.count) {
                        GameState.columbarium.count = _cfg ? _cfg.startCount : 20;
                    }
                    GameState.columbarium.lastEggAt = Date.now();
                    GameState.columbarium.lastFeatherAt = Date.now();
                    // PortaSystem engine gate — dopisy/pošta ožívají až s holuby
                    if (!GameState.flags) GameState.flags = {};
                    GameState.flags.porta_active = true;
                }
                if (!this._byPrior) {
                    UI.notifyPanel('✅ ' + t('abbotPetition.' + type + '.approved'), 'success');
                    UI.notifyPanel('🔍 ' + t('abbotPetition.' + type + '.inspect_hint'), 'info');
                    Game.addKronikaEntry('important',
                        t('abbotPetition.' + type + '.kronika_approved'),
                        type === 'fodina' ? 'The Abbot granted mining rights (Fodina).' : 'The Abbot approved the Fornax Ferraria.',
                        'Abbas petitionem approbavit.'
                    );
                }
            }
            Game.save();
            if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
        });
    },

    // ── The Prior acts for the absent abbot (living-community-mrd-2026-12-24, L-3) ──
    // Petitions waiting for the abbot, in both languages. A provostship is the
    // player's own promotion, so the Prior cannot grant it (own: true).
    pendingForAbbot: function () {
        const out = [];
        const waits = p => p && p.status === 'pending';
        Object.keys(GameState.abbotPetition || {}).filter(k => waits(GameState.abbotPetition[k])).forEach(k => {
            out.push({ kind: 'abbot', key: k, own: k === 'probost', cs: tIn('abbotPetition.' + k + '.title', 'cs'), en: tIn('abbotPetition.' + k + '.title', 'en') });
        });
        Object.keys(GameState.ubytovnaPetition || {}).filter(k => waits(GameState.ubytovnaPetition[k])).forEach(k => {
            out.push({ kind: 'ubytovna', key: k, cs: tIn('priorOffice.guesthouse', 'cs'), en: tIn('priorOffice.guesthouse', 'en') });
        });
        Object.keys(GameState.guildPhase0 || {}).filter(k => waits(GameState.guildPhase0[k])).forEach(k => {
            const g = GuildsDB[k.split(':')[0]];
            const m = g && (g.matters || []).find(x => x.key === k);
            if (m) out.push({ kind: 'guild', key: k, cs: tIn('priorOffice.guildTalks', 'cs').replace('{matter}', m.label), en: tIn('priorOffice.guildTalks', 'en').replace('{matter}', m.label_en || m.label) });
        });
        return out;
    },

    _byPrior: false,

    // Runs the regular evaluation at once, without the wait and without the
    // "Abbot approved" messages. Same conditions as the abbot's own decision.
    decideAsPrior: function (kind, key) {
        const queue = { abbot: GameState.abbotPetition, ubytovna: GameState.ubytovnaPetition, guild: GameState.guildPhase0 }[kind];
        queue[key].replyAt = 1;
        this._byPrior = true;
        try {
            if (kind === 'abbot') this.checkAbbotPetitions();
            else if (kind === 'ubytovna') this.checkUbytovnaPetitions();
            else this.checkGuildPhase0Petitions();
        } finally { this._byPrior = false; }
        return queue[key].status === 'approved';
    },

    // ── UBYTOVNA — kapacita hostů, vlastní tier žebřík (I→IV: 1/3/6/9) ──────
    // Sdílí prerekvizitu se sklepy (storage.old_cellars.built), ale progrese
    // je oddělená od Domus Conversorum (jiná budova, jiný účel — hosté, ne
    // trvalí konvrši). "Oddělené a propojené" (Bouvarde 2.8.2026).
    // Vlastní petiční systém (ne sdílený s abbotPetition/submitAbbotPetition)
    // — ten interně čte i18n klíče (t('abbotPetition.'+type+'...')), co pro
    // nové typy nemůžeme přidat bez aktuálních cs.js/en.js (i18n hard rule).
    // Tenhle systém je proto self-contained, inline bilingvní text všude.
    ubytovnaCapacity: function () {
        const s = GameState.storage || {};
        if (s.ubytovna_iv && s.ubytovna_iv.built) return 9;
        if (s.ubytovna_iii && s.ubytovna_iii.built) return 6;
        if (s.ubytovna_ii && s.ubytovna_ii.built) return 3;
        return 1;
    },

    UBYTOVNA_TIER_COSTS: {
        ubytovna_ii: { items: { cut_stone: 15, plank: 10, rope: 4 }, grose: 10, cap: 3 },
        ubytovna_iii: { items: { cut_stone: 105, plank: 63, rope: 25 }, grose: 35, cap: 6 },
        ubytovna_iv: { items: { cut_stone: 330, plank: 200, rope: 75, iron_ingot: 4 }, grose: 110, cap: 9 },
    },

    submitUbytovnaPetition: function (tier) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.ubytovnaPetition) GameState.ubytovnaPetition = {};
        if (!GameState.ubytovnaPetition[tier]) GameState.ubytovnaPetition[tier] = { status: 'none', submittedAt: null };
        const pet = GameState.ubytovnaPetition[tier];
        if (pet.status === 'pending') {
            UI.notify(lang === 'en' ? '⏳ Petition already submitted. Await the Abbot\'s reply.' : '⏳ Žádost už byla odeslána. Čekej na odpověď opata.', true);
            return;
        }
        if (pet.status === 'approved') {
            UI.notify(lang === 'en' ? '✅ The Abbot already approved this.' : '✅ Opat už tuto žádost schválil.', true);
            return;
        }
        this._markSent(pet);
        if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('📜 ' + (lang === 'en'
            ? 'Petition submitted to the Abbot. '
            : 'Žádost odeslána opatovi. ') + AbbotSystem.replyNote(), 'system');
        if (typeof Game !== 'undefined' && Game.save) Game.save();
    },

    // Cechy — Fáze 0: Otevření jednání s opatem (MRD v0.4/v0.5/v0.6)
    // Hráč žádá opata o povolení vyjednávat s cechmistrem pro KONKRÉTNÍ
    // věc (matterKey, např. 'pekarsky:furnus' vs 'pekarsky:chleba' —
    // v0.6 bod 4, per cech×věc, ne jen per cech).
    submitGuildPhase0Petition: function (guildId, matterKey) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (typeof GuildsDB === 'undefined' || !GuildsDB[guildId]) return;
        const g = GuildsDB[guildId];
        const matter = (g.matters || []).find(m => m.key === matterKey);
        if (!matter) return;

        if (!GameState.guildPhase0) GameState.guildPhase0 = {};
        if (!GameState.guildPhase0[matterKey]) GameState.guildPhase0[matterKey] = { status: 'none', submittedAt: null };
        const p0 = GameState.guildPhase0[matterKey];

        if (p0.status === 'pending') {
            UI.notify(lang === 'en' ? '⏳ Petition to open negotiations already submitted to Abbot.' : '⏳ Žádost o otevření jednání s opatem už byla odeslána.', true);
            return;
        }
        if (p0.status === 'approved') {
            UI.notify(lang === 'en' ? '✅ Abbot already granted permission to negotiate about this matter.' : '✅ Opat už udělení souhlasu k jednání o téhle věci schválil.', true);
            return;
        }

        this._markSent(p0);

        if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('📜 ' + (lang === 'en'
            ? `Petition submitted to the Abbot to open negotiations regarding ${matter.label_en || matter.label}. `
            : `Žádost odeslána opatovi o otevření jednání: ${matter.label}. `) + AbbotSystem.replyNote(), 'system');
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
            `📜 Žádost opatovi o zahájení jednání — ${g.name} (${matter.label}).`,
            `📜 Petition to Abbot to open negotiations — ${g.name_en} (${matter.label_en}).`,
            `📜 Petitio ad abbatem missa est.`);
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
    },

    checkGuildPhase0Petitions: function () {
        if (!GameState.guildPhase0) return;
        if (typeof GuildsDB === 'undefined') return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const now = Date.now();
        Object.keys(GameState.guildPhase0).forEach(matterKey => {
            const p0 = GameState.guildPhase0[matterKey];
            if (!p0 || p0.status !== 'pending') return;
            if (now < this.replyAt(p0)) return;

            const guildId = matterKey.split(':')[0];
            const g = GuildsDB[guildId];
            if (!g) return;
            const matter = (g.matters || []).find(m => m.key === matterKey);
            if (!matter) return;
            p0.status = 'approved';

            if (!this._byPrior && typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('✅ ' + (lang === 'en'
                ? `The Abbot approved opening negotiations with ${g.name_en} (${g.masterName}) — ${matter.label_en}.`
                : `Opat schválil zahájení jednání s cechem: ${g.name} (${g.masterName}) — ${matter.label}.`), 'success');
            if (!this._byPrior && typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
                `📜 Opat schválil zahájení jednání — ${g.name} (${matter.label}).`,
                `📜 The Abbot approved opening negotiations — ${g.name_en} (${matter.label_en}).`,
                `📜 Abbas negotiationem cum collegio approbavit.`);
            if (typeof Game !== 'undefined' && Game.save) Game.save();
            if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
        });
    },

    // Cechy — Privilegium (cechy-a-prava-mrd.md §3.1, 16.8.2026). Mirror
    // submitUbytovnaPetition (plně inline text, ŽÁDNÝ t() — GuildsDB
    // nemá i18n klíče a nemáme je přidávat bez aktuálních cs.js/en.js).
    // Cena strhává se HNED při odeslání (historicky přesně — lobbing
    // stál peníze bez ohledu na výsledek), ne až při schválení.
    submitGuildPetition: function (guildId, matterKey) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (typeof GuildsDB === 'undefined' || !GuildsDB[guildId]) return;
        const g = GuildsDB[guildId];
        const matter = (g.matters || []).find(m => m.key === matterKey);
        if (!matter) return;
        const guildName = lang === 'en' ? g.name_en : g.name;
        const matterLabel = lang === 'en' ? (matter.privilegeLabel_en || matter.privilegeLabel) : matter.privilegeLabel;

        // Kontrola Fáze 0 (Musí mít schválené otevření jednání od opata pro TUTO věc)
        const p0 = GameState.guildPhase0 && GameState.guildPhase0[matterKey];
        if (!p0 || p0.status !== 'approved') {
            UI.notify(lang === 'en' ? '❌ Must first petition the Abbot to open negotiations (Phase 0).' : '❌ Nejprve musíš požádat opata o zahájení jednání (Fáze 0).', true);
            return;
        }

        if (!GameState.guildPetition) GameState.guildPetition = {};
        if (!GameState.guildPetition[matterKey]) GameState.guildPetition[matterKey] = { status: 'none', submittedAt: null };
        const pet = GameState.guildPetition[matterKey];

        if (pet.status === 'pending') {
            UI.notify(lang === 'en' ? '⏳ Petition already submitted. Await the Abbot\'s reply.' : '⏳ Žádost už byla odeslána. Čekej na odpověď opata.', true);
            return;
        }
        if ((GameState.guildPravo && GameState.guildPravo[matterKey] && GameState.guildPravo[matterKey].status === 'granted')) {
            UI.notify(lang === 'en' ? '✅ This guild has already granted you this Privilege.' : '✅ Tenhle cech ti tohle Privilegium už udělil.', true);
            return;
        }
        if (!(GameState.researchedTechs && GameState.researchedTechs.includes('tech_ius_terrae'))) {
            UI.notify(lang === 'en' ? '❌ Requires the "Ius Terrae" technology.' : '❌ Vyžaduje technologii "Ius Terrae — Zemské právo".', true);
            return;
        }
        const rel = (GameState.guildRelation && GameState.guildRelation[guildId]) || 0;
        if (rel < 50) {
            UI.notify(lang === 'en' ? `❌ ${guildName} does not trust you enough yet (${rel}/50).` : `❌ ${guildName} ti ještě dost nedůvěřuje (${rel}/50).`, true);
            return;
        }
        if ((GameState.inventory['zlaty_prut'] || 0) < 1) {
            UI.notify(lang === 'en' ? '❌ Requires 1 gold ingot — this must hurt.' : '❌ Vyžaduje 1 zlatý prut — musí to bolet.', true);
            return;
        }

        Game.removeItem('zlaty_prut', 1);
        this._markSent(pet);
        if (!GameState.guildPravo) GameState.guildPravo = {};
        GameState.guildPravo[matterKey] = { status: 'negotiating', mechanism: 'privilegium' };

        if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('📜 ' + (lang === 'en'
            ? `Petition for a Privilege (${matterLabel}) sent to the Abbot on ${guildName}'s behalf. `
            : `Žádost o Privilegium (${matterLabel}) k ${guildName} odeslána opatovi. `) + AbbotSystem.replyNote(), 'system');
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
            `📜 Žádost o Privilegium — ${g.name} (${matter.privilegeLabel}).`,
            `📜 Petition for a Privilege — ${g.name_en} (${matter.privilegeLabel_en}).`,
            `📜 Petitio de privilegio missa est.`);
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
    },

    // Cechy — Dary/úplatky (cechy-a-prava-mrd.md §3.0, K3 Cesta B, 16.8.2026).
    // "Rychlá záchranná brzda" — okamžitej relation boost za cenu surovin,
    // na rozdíl od Cesty A (zakázky, náhodný, levnější) je tohle na
    // vyžádání, ale drahý a s cooldownem, ať nejde relation nafarmit
    // spamováním. Sud piva + med + svíce = "sud prémiového piva, medovina,
    // luxusní svíce" z historickýho podkladu, mapováno na existující itemy
    // (žádný nový items.js záznam — surgical).
    GUILD_GIFT_COST: { beer: 5, honey: 3, candle: 2 },
    GUILD_GIFT_RELATION: 10,
    GUILD_GIFT_COOLDOWN_MS: 86400000, // 24h na cech

    sendGuildGift: function (guildId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (typeof GuildsDB === 'undefined' || !GuildsDB[guildId]) return;
        const guildName = lang === 'en' ? GuildsDB[guildId].name_en : GuildsDB[guildId].name;

        if (!GameState.guildGiftCooldown) GameState.guildGiftCooldown = {};
        const lastGift = GameState.guildGiftCooldown[guildId] || 0;
        if (Date.now() - lastGift < PetitionManager.GUILD_GIFT_COOLDOWN_MS) {
            const hoursLeft = Math.ceil((PetitionManager.GUILD_GIFT_COOLDOWN_MS - (Date.now() - lastGift)) / 3600000);
            UI.notify(lang === 'en' ? `⏳ ${guildName} needs time to digest the last gift (${hoursLeft}h).` : `⏳ ${guildName} ještě tráví minulej dar (${hoursLeft}h).`, true);
            return;
        }

        for (const [item, amt] of Object.entries(PetitionManager.GUILD_GIFT_COST)) {
            if ((GameState.inventory[item] || 0) < amt) {
                const itemName = (typeof iName === 'function') ? iName(item) : item;
                UI.notify((lang === 'en' ? 'Not enough: ' : 'Nedostatek: ') + itemName + ' x' + amt, true);
                return;
            }
        }
        for (const [item, amt] of Object.entries(PetitionManager.GUILD_GIFT_COST)) { Game.removeItem(item, amt); }

        if (!GameState.guildRelation) GameState.guildRelation = {};
        const cur = GameState.guildRelation[guildId] || 0;
        GameState.guildRelation[guildId] = Math.max(0, Math.min(100, cur + PetitionManager.GUILD_GIFT_RELATION));
        GameState.guildGiftCooldown[guildId] = Date.now();

        if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('🎁 ' + (lang === 'en'
            ? `A barrel of beer, honey and fine candles sent to ${guildName}. The wheels of politics turn a little smoother.`
            : `Sud piva, med a jemné svíce poslány cechu: ${guildName}. Politická kolečka se protočila hladčeji.`), 'success');
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('minor',
            `🎁 Dar cechu — ${GuildsDB[guildId].name}.`,
            `🎁 A gift to the guild — ${GuildsDB[guildId].name_en}.`,
            `🎁 Munus collegio missum est.`);
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
    },

    // Pozemky — rozhovor s opatem (pozemky-mrd.md §2, v1.3, 16.8.2026).
    // Dvoukrokovej, opakovatelnej dotaz — bez tech_regalia jen nasměruje
    // co studovat, s techem odemyká GameState.flags.pozemky_active natrvalo.
    // Mirror ostatních modal vzorů (NotificationSystem.modal), žádnej t().
    askAbbotAboutLand: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const hasTech = GameState.researchedTechs && GameState.researchedTechs.includes('tech_regalia');

        if (GameState.flags && GameState.flags.pozemky_active) {
            UI.notify(lang === 'en' ? '✅ The Abbot already agreed — land is managed through Cellarium — Land.' : '✅ Opat už souhlasil — pozemky spravuješ přes Cellarium — Pozemky.', true);
            return;
        }

        if (!hasTech) {
            if (typeof NotificationSystem !== 'undefined' && NotificationSystem.modal) NotificationSystem.modal({
                icon: '🏛️',
                title: lang === 'en' ? 'A word with the Abbot' : 'Slovo s opatem',
                text: lang === 'en'
                    ? "\"I welcome the thought of expanding our estate,\" the Abbot says, \"but such dealings with the Lord of the Manor demand more than good will. Study the Regalia first — then we shall speak again.\""
                    : '"Vítám myšlenku rozšířit naše panství," praví opat, "ale jednání se Zemským pánem si žádá víc než dobrou vůli. Nejdřív prostuduj Regálie — pak si znovu promluvíme."',
                choices: [{ label: lang === 'en' ? 'Understood' : 'Rozumím' }]
            });
            return;
        }

        if (!GameState.flags) GameState.flags = {};
        GameState.flags.pozemky_active = true;

        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.modal) NotificationSystem.modal({
            icon: '🏛️',
            title: lang === 'en' ? 'A word with the Abbot' : 'Slovo s opatem',
            text: lang === 'en'
                ? "\"Now thou speakest with knowledge,\" the Abbot nods. \"I shall open dealings with the Lord of the Manor. Seek what land may be had in Cellarium — Land.\""
                : '"Teď mluvíš se znalostí," přikývne opat. "Zahájím jednání se Zemským pánem. Co je k mání za pozemky, hledej v Cellariu — Pozemky."',
            choices: [{ label: lang === 'en' ? 'Understood' : 'Rozumím' }]
        });
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
            '🏛️ Opat zahájil jednání se Zemským pánem o rozšíření panství.',
            '🏛️ The Abbot opened dealings with the Lord of the Manor to expand the estate.',
            '🏛️ Abbas cum domino de ampliatione fundi agere coepit.');
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
    },

    buildUbytovnaTier: function (tier) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const cfg = PetitionManager.UBYTOVNA_TIER_COSTS[tier];
        if (!cfg) return;
        const pet = GameState.ubytovnaPetition && GameState.ubytovnaPetition[tier];
        if (!pet || pet.status !== 'approved') {
            UI.notify(lang === 'en' ? '❌ Abbot approval required. Submit a petition first.' : '❌ Vyžaduje souhlas opata. Nejprve zašli žádost.', true); return;
        }
        if (!GameState.storage) GameState.storage = {};
        if (!GameState.storage[tier]) GameState.storage[tier] = { built: false };
        if (GameState.storage[tier].built) {
            UI.notify(lang === 'en' ? 'Already built.' : 'Již postaveno.', true); return;
        }
        if (cfg.grose > 0 && (typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < cfg.grose) {
            UI.notify((lang === 'en' ? 'Not enough groats: ' : 'Nedostatek grošů: ') + cfg.grose, true); return;
        }
        for (const [item, amt] of Object.entries(cfg.items)) {
            if ((GameState.inventory[item] || 0) < amt) {
                const itemName = (typeof iName === 'function') ? iName(item) : item;
                UI.notify((lang === 'en' ? 'Not enough: ' : 'Nedostatek: ') + itemName + ' x' + amt, true); return;
            }
        }
        for (const [item, amt] of Object.entries(cfg.items)) { Game.removeItem(item, amt); }
        if (cfg.grose > 0 && typeof CellariumSystem !== 'undefined') CellariumSystem.addGrose(-cfg.grose, { title: lang === 'en' ? 'Construction' : 'Stavba', source: tier, source_en: tier });
        GameState.storage[tier].built = true;
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('🏗️ ' + (lang === 'en'
            ? 'Guesthouse expanded — ' + cfg.cap + ' beds now.'
            : 'Ubytovna rozšířena — teď ' + cfg.cap + ' lůžek.'), 'system');
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
            '🥾 Ubytovna rozšířena na ' + cfg.cap + ' lůžek.',
            '🥾 The Guesthouse was expanded to ' + cfg.cap + ' beds.',
            '🥾 Hospitium ampliatum est.');
        if (typeof CellariumSystem !== 'undefined') {
            if (!GameState.ui) GameState.ui = {};
            const _cel = document.getElementById('cellarium-content');
            if (_cel) _cel.outerHTML = CellariumSystem.renderCellariumContent();
        }
    },

    checkUbytovnaPetitions: function () {
        if (!GameState.ubytovnaPetition) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const now = Date.now();
        ['ubytovna_ii', 'ubytovna_iii', 'ubytovna_iv'].forEach(tier => {
            const pet = GameState.ubytovnaPetition[tier];
            if (!pet || pet.status !== 'pending') return;
            if (now < this.replyAt(pet)) return;
            pet.status = 'approved';
            if (!this._byPrior && typeof UI !== 'undefined' && UI.notifyPanel) {
                UI.notifyPanel('✅ ' + (lang === 'en' ? 'The Abbot approved the guesthouse expansion.' : 'Opat schválil rozšíření Ubytovny.'), 'success');
            }
            if (!this._byPrior && typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
                '📜 Opat schválil rozšíření Ubytovny.',
                '📜 The Abbot approved the expansion of the Guesthouse.',
                '📜 Abbas hospitii ampliationem approbavit.');
            if (typeof Game !== 'undefined' && Game.save) Game.save();
            if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
        });
    },

    // Cechy — Privilegium schválení (cechy-a-prava-mrd.md §3.1, 16.8.2026).
    // Mirror checkUbytovnaPetitions přesně. Re-validace relation při
    // schválení (na rozdíl od Ubytovny) — cena (zlaty_prut) se strhla už
    // při odeslání, ale vztah teoreticky mohl mezitím klesnout.
    checkGuildPetitions: function () {
        this.checkGuildPhase0Petitions();
        if (!GameState.guildPetition) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const now = Date.now();
        // Iterace přes matterKey (ne přes seznam aktivních cechů) — Pekařský
        // má dvě samostatné věci, obě potřebují vlastní vyhodnocení (v0.6 bod 4).
        Object.keys(GameState.guildPetition).forEach(matterKey => {
            const pet = GameState.guildPetition[matterKey];
            if (!pet || pet.status !== 'pending') return;
            if (now < this.replyAt(pet)) return;

            const guildId = matterKey.split(':')[0];
            const g = GuildsDB[guildId];
            if (!g) return;
            const matter = (g.matters || []).find(m => m.key === matterKey);
            if (!matter) return;
            const guildName = lang === 'en' ? g.name_en : g.name;
            const matterLabel = lang === 'en' ? (matter.privilegeLabel_en || matter.privilegeLabel) : matter.privilegeLabel;
            const rel = (GameState.guildRelation && GameState.guildRelation[guildId]) || 0;

            if (rel < 50) {
                pet.status = 'none';
                GameState.guildPravo[matterKey] = { status: 'none', mechanism: null };
                if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('❌ ' + (lang === 'en'
                    ? `${guildName} withdrew — trust had faded before the Abbot could conclude the matter (${matterLabel}).`
                    : `${guildName} žádost stáhl — důvěra vyprchala dřív, než opat věc dojednal (${matterLabel}).`), 'system');
            } else {
                pet.status = 'approved';
                GameState.guildPravo[matterKey] = { status: 'granted', mechanism: 'privilegium' };
                if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('✅ ' + (lang === 'en'
                    ? `The Abbot secured a Privilege from ${guildName} (${matterLabel}).`
                    : `Opat vyjednal Privilegium od cechu: ${guildName} (${matterLabel}).`), 'success');
                if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
                    `📜 Opat vyjednal Privilegium — ${g.name} (${matter.privilegeLabel}).`,
                    `📜 The Abbot secured a Privilege — ${g.name_en} (${matter.privilegeLabel_en}).`,
                    `📜 Abbas privilegium impetravit.`);
            }
            if (typeof Game !== 'undefined' && Game.save) Game.save();
            if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
        });
    },

    // Pozemky — nákup parcely (pozemky-mrd.md §6, v1.3, 16.8.2026). Mirror
    // ubytovnaPetition/guildPetition vzoru, plně inline text. LandParcelsDB
    // je statická (mirror GuildsDB oprava) — mutable stav žije tady.
    LAND_DESKY_MS: 86400000, // 24h, "byrokracie ne fyzická práce" — mirror abbotPetition/guildPetition, ne Mola (4h)

    buyLandParcel: function (parcelId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!(GameState.flags && GameState.flags.pozemky_active)) {
            UI.notify(lang === 'en' ? '❌ Speak with the Abbot first.' : '❌ Nejdřív promluv s opatem.', true);
            return;
        }
        // dilny-pozemky-mrd.md v0.3 (25.8.2026) — parcely pro dílny mají
        // PŘÍSNĚJŠÍ bránu než obecné pozemky_active: vlastní opatova petice
        // (abbotPetition.land_<parcelId>), musí bejt 'approved', než jde
        // vůbec zaplatit. Kontrola generická — funguje pro libovolnou
        // parcelu, co takovou petici má; parcely bez ní (mlynsky_nahon,
        // navrsi, vinice) touhle podmínkou neprojdou vůbec (petice pro ně
        // neexistuje), takže se přeskočí beze změny chování.
        const landPetKey = 'land_' + parcelId;
        if (GameState.abbotPetition && GameState.abbotPetition[landPetKey]) {
            if (GameState.abbotPetition[landPetKey].status !== 'approved') {
                UI.notify(lang === 'en'
                    ? '❌ This parcel requires the Abbot\'s consent first — submit a petition.'
                    : '❌ Tahle parcela vyžaduje nejdřív souhlas opata — zašli žádost.', true);
                return;
            }
        }
        if (typeof LandParcelsDB === 'undefined' || !LandParcelsDB[parcelId]) return;
        const parcel = LandParcelsDB[parcelId];
        const name = lang === 'en' ? (parcel.name_en || parcel.name) : parcel.name;

        if (!GameState.landParcels) GameState.landParcels = {};
        const existing = GameState.landParcels[parcelId];
        if (existing && existing.status !== 'none') {
            UI.notify(lang === 'en' ? '❌ Already acquired (or in progress).' : '❌ Už koupeno (nebo se vyřizuje).', true);
            return;
        }
        if ((typeof CellariumSystem !== 'undefined' ? CellariumSystem.getGrose() : 0) < parcel.price) {
            UI.notify((lang === 'en' ? 'Not enough groats: ' : 'Nedostatek grošů: ') + parcel.price, true);
            return;
        }

        if (typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) CellariumSystem.addGrose(-parcel.price);
        if (typeof CellariumSystem !== 'undefined' && CellariumSystem.recordCommissionIncome) {
            // Reuse jako výdaj — recordCommissionIncome píše 'sell'/kladně,
            // tady chceme zápornou položku, proto přímej zápis do transactions.
            if (!GameState.treasury) GameState.treasury = {};
            if (!GameState.treasury.transactions) GameState.treasury.transactions = [];
            GameState.treasury.transactions.unshift({
                date: new Date().toLocaleDateString('cs-CZ', { day: '2-digit', month: '2-digit' }),
                type: 'buy', itemId: null, name: name, qty: 1, price: parcel.price,
                entity: 'land', entityName: 'Zemský pán', entityName_en: 'Lord of the Manor',
                total: parcel.price,
            });
        }

        GameState.landParcels[parcelId] = { status: 'pending', purchasedAt: Date.now(), deskyCompleteAt: Date.now() + PetitionManager.LAND_DESKY_MS };

        if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('📜 ' + (lang === 'en'
            ? `${name} purchased — awaiting entry into the Land Register (~24h).`
            : `${name} koupen — čeká na zápis do Zemských desek (~24h).`), 'system');
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
            `🏛️ Koupen pozemek — ${parcel.name}.`,
            `🏛️ Land purchased — ${parcel.name_en || parcel.name}.`,
            `🏛️ Fundus emptus est.`);
        if (typeof Game !== 'undefined' && Game.save) Game.save();
        if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
    },

    checkLandParcels: function () {
        if (!GameState.landParcels) return;
        if (typeof LandParcelsDB === 'undefined') return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const now = Date.now();
        Object.keys(GameState.landParcels).forEach(parcelId => {
            const p = GameState.landParcels[parcelId];
            if (!p || p.status !== 'pending') return;
            if (now < p.deskyCompleteAt) return;
            const parcel = LandParcelsDB[parcelId];
            if (!parcel) return;
            p.status = 'owned';
            const name = lang === 'en' ? (parcel.name_en || parcel.name) : parcel.name;
            if (typeof UI !== 'undefined' && UI.notifyPanel) UI.notifyPanel('✅ ' + (lang === 'en'
                ? `${name} entered into the Land Register — the parcel is now thine.`
                : `${name} zapsán do Zemských desek — parcela je teď tvoje.`), 'success');
            if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
                `🏛️ Zápis do Zemských desek dokončen — ${parcel.name}.`,
                `🏛️ Land Register entry complete — ${parcel.name_en || parcel.name}.`,
                `🏛️ Fundus in tabulas terrae inscriptus est.`);
            if (typeof Game !== 'undefined' && Game.save) Game.save();
            if (typeof UI !== 'undefined' && UI.renderAll) UI.renderAll();
        });
    },
};
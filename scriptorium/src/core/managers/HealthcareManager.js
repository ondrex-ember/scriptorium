// ═══ src/core/managers/HealthCareManager.js ═══
// Extrakce z game.js (Krok 2 / D13, refactoring-audit-mrd-19-8-2026.md §2),
// 19.8.2026. Domain: Valetudo/Infirmarium (NPC zdravi). Původně Game.* na
// řádcích 3774-3814 + 4802-4921 + 5594-5935 (tři nesouvislé bloky, HEAD po
// D1-D5+D9+D10+D12+cleanup). Chování beze změny — pouze přesun + přepsání
// this.removeItem -> Game.removeItem (D8) a this.DORMITORIUM_ROSTER_TRAIT_BONUS/
// this._konvrsTraits -> Game.* (D14, ještě needitováno).
// POZOR — poučení z bugu 19.8.2026 (Cellarium crash): _npcHealthTick je
// "privátní" (podtržítko), ale VOLá SE I MIMO tento blok (game.js:6084,
// D14 tick orchestrace, přes this._npcHealthTick()). Delegující stub v
// game.js proto MUSÍ existovat i pro tuhle "privátní" metodu — ověřeno
// systémovým gtřepem přes CELÝ game.js (ne jen původní blok), ne jen přes
// blínou Game.X( kontrolu jako u předchozích domén.
const HealthCareManager = {
    // infirmarium-dashboard-mirror (30.8.2026) — akce se dřív re-renderovaly
    // jen přes SaeculumSystem.switchEntity(), takže pokud je akce spuštěná
    // z NOVÉHO zrcadlenýho tlačítka v InfirmariumSystem tabu, ten zůstal
    // stale. Tenhle helper refreshne oba, kterej je zrovna v DOMu.
    _refreshInfirmariumTab: function () {
        const el = document.getElementById('home-infirmarium-content');
        if (el && typeof InfirmariumSystem !== 'undefined') el.innerHTML = InfirmariumSystem.renderInfirmariumTab();
    },

    healthConditionsDailyTick: function () {
        if (typeof HealthSystem === 'undefined') return;
        if (!GameState.healthTick) GameState.healthTick = { lastCheck: 0 };
        const DAY = 24 * 60 * 60 * 1000;
        if (Date.now() - (GameState.healthTick.lastCheck || 0) < DAY) return;
        GameState.healthTick.lastCheck = Date.now();

        const month = new Date().getMonth() + 1; // 1–12
        const isWinter = (month === 12 || month === 1 || month === 2);
        const isLateWinter = (month === 2 || month === 3); // scurvy

        // Revma z klečení — zima, mírná šance po Officiu/Kapitule
        if (isWinter && !HealthSystem.isActive('rheumatism') && Math.random() < 0.015) {
            HealthSystem.addCondition('rheumatism');
        }

        // Kurděje — pozdní zima, nedostatek ovoce v inventáři (méně než 3 kusy)
        if (isLateWinter && !HealthSystem.isActive('scurvy')) {
            const fruitStock = (GameState.inventory['berries'] || 0) + (GameState.inventory['dried_wild_fruit'] || 0)
                + (GameState.inventory['apple'] || 0) + (GameState.inventory['pear'] || 0);
            if (fruitStock < 3 && Math.random() < 0.03) {
                HealthSystem.addCondition('scurvy');
            }
        }

        // Vši/Svrab — vyšší šance, pokud je aktivní konvrš na Dvoře (kontakt
        // s laickými pracovníky a zvířaty)
        const hasDvurWorker = GameState.conversi && GameState.conversi.some(k => k.task === 'dvur');
        if (hasDvurWorker) {
            if (!HealthSystem.isActive('lice') && Math.random() < 0.01) HealthSystem.addCondition('lice');
            if (!HealthSystem.isActive('scabies') && Math.random() < 0.008) HealthSystem.addCondition('scabies');
        }

        // Dna — přemíra masa/vína za poslední týden
        if (!HealthSystem.isActive('gout') && typeof VigorSystem !== 'undefined' && VigorSystem.goutWeeklyScore) {
            const score = VigorSystem.goutWeeklyScore();
            if (score >= 8 && Math.random() < 0.05) {
                HealthSystem.addCondition('gout');
            }
        }
    },

    applySpongiaToInjured: function (entityId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const k = (GameState.conversi || []).find(x => x.id === entityId);
        if (!k) return;
        const now = Date.now();
        if (!k.injuredUntil || k.injuredUntil <= now) {
            UI.notify(lang === 'en' ? 'Not injured.' : 'Není zraněnej.', true); return;
        }
        if ((GameState.inventory['spongia_somnifera'] || 0) < 1) {
            UI.notify(lang === 'en' ? 'You have none in stock.' : 'Nemáš to na skladě.', true); return;
        }
        Game.removeItem('spongia_somnifera', 1);
        const shortened = now + 4 * 60 * 60 * 1000;
        if (shortened < k.injuredUntil) k.injuredUntil = shortened;
        UI.notifyPanel('🧽 ' + (lang === 'en' ? k.name + "'s pain is eased — back on his feet sooner." : k.name + 'ovi ulevila bolest — brzy na nohou.'), 'success');
        Game.save();
        if (typeof SaeculumSystem !== 'undefined') SaeculumSystem.switchEntity('conversi');
        HealthCareManager._refreshInfirmariumTab();
    },

    // Capellanus — duchovní útěcha pacientovi, jednou za pobyt. Jinej efekt než
    // Infirmarius (stress/temptation u bratra, mood u konvrše) — ne další
    // vrstva do infirmariumCareModifier, ať se role nescvaknou do jednoho čísla.
    // infirmarium-bugfix (31.8.2026, Pécuchet) — dřív `if (entity.confessedThisStay) return;`
    // bez hlášky = tichej no-op, přesně nahlášenej bug. Teď notify na
    // KAŽDÝ neúspěšnej krok + dialog (NotificationSystem.modal) místo
    // prchavýho toastu na úspěch, jak sis přál.
    hearConfession: function (entityId, isBrother) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const pool = isBrother ? ((GameState.dormitorium && GameState.dormitorium.brothers) || []) : (GameState.conversi || []);
        const entity = pool.find(x => x.id === entityId);
        if (!entity || !entity.admittedToInfirmarium) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(lang === 'en' ? 'Patient not found or not admitted.' : 'Pacient nenalezen nebo není uložen na lůžku.', true);
            return;
        }
        const hasCapellanus = ((GameState.dormitorium && GameState.dormitorium.brothers) || []).some(b => b.assignedTab === 'infirmarium_capellanus');
        if (!hasCapellanus) {
            UI.notify(lang === 'en' ? 'No Capellanus to hear confession.' : 'Není Capellanus, kdo by vyslechl zpověď.', true); return;
        }
        if (entity.confessedThisStay) {
            UI.notify(lang === 'en' ? entity.name + ' has already confessed during this stay.' : entity.name + ' se během tohoto pobytu už vyzpovídal.', true);
            return;
        }
        entity.confessedThisStay = true;
        if (isBrother) {
            entity.stress = Math.max(0, (entity.stress || 0) - 20);
            entity.temptation = Math.max(0, (entity.temptation || 0) - 20);
        } else {
            entity.mood = Math.min(100, (entity.mood || 0) + 15);
        }
        Game.save();
        if (typeof SaeculumSystem !== 'undefined') SaeculumSystem.switchEntity(isBrother ? 'dormitorium' : 'conversi');
        HealthCareManager._refreshInfirmariumTab();

        const quotes = lang === 'en' ? [
            '"Bless me, for I have sinned..." The Capellanus listens in silence, then absolves.',
            'The confession is heard behind a cupped hand. A quiet penance is set, and the shoulders visibly ease.',
            'Words spoken low find their way out at last. The Capellanus nods, and peace returns to a troubled face.'
        ] : [
            '„Zhřešil jsem, otče...“ Capellanus naslouchá mlčky a pak udílí rozhřešení.',
            'Zpověď zazní tiše za dlaní. Uloží se skromné pokání a ramena se viditelně uvolní.',
            'Slova, co dlouho tížila, konečně najdou cestu ven. Capellanus přikývne a do ustarané tváře se vrací klid.'
        ];
        const quote = quotes[Math.floor(Math.random() * quotes.length)];
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.modal) {
            NotificationSystem.modal({
                icon: '🙏',
                title: lang === 'en' ? 'Confession' : 'Zpověď',
                text: quote,
                choices: [{ label: lang === 'en' ? 'Amen' : 'Amen', type: 'primary', effect: () => {} }]
            });
        } else {
            UI.notifyPanel('🙏 ' + quote, 'success');
        }
    },

    // Coquus — posilující výživný bujón / ovesná polévka pro nemocného na lůžku
    serveNourishingBroth: function (entityId, isBrother) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const pool = isBrother ? ((GameState.dormitorium && GameState.dormitorium.brothers) || []) : (GameState.conversi || []);
        const entity = pool.find(x => x.id === entityId);
        if (!entity || !entity.admittedToInfirmarium) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(lang === 'en' ? 'Patient not found or not admitted.' : 'Pacient nenalezen nebo není uložen na lůžku.', true);
            return;
        }
        const hasCoquus = (GameState.conversi || []).some(k => k.task === 'coquus');
        if (!hasCoquus) {
            UI.notify(lang === 'en' ? 'No Coquus in the infirmary kitchen.' : 'V kuchyni ošetřovny není přiřazen žádný Coquus (kuchař).', true);
            return;
        }
        const now = Date.now();
        if (entity.lastBrothFed && now - entity.lastBrothFed < 8 * 3600000) {
            UI.notify(lang === 'en' ? 'Patient is full from the last bowl.' : 'Pacient je ještě plný z předchozí misky.', true);
            return;
        }
        entity.lastBrothFed = now;
        entity.fatigue = Math.max(0, (entity.fatigue || 0) - 10);
        if (typeof entity.mood === 'number') entity.mood = Math.min(100, entity.mood + 12);
        // Zkrátit trvání všech aktivních neduhů o 6 hodin
        if (entity.conditions) {
            Object.keys(entity.conditions).forEach(cid => {
                if (entity.conditions[cid] && entity.conditions[cid].expiresAt) {
                    entity.conditions[cid].expiresAt -= 6 * 3600000;
                }
            });
        }
        const quotes = lang === 'en' ? [
            "🍲 The Coquus served hot broth with lovage — the patient smacks his lips and color returns to his cheeks!",
            "🍲 A thick bowl of restorative barley porridge: 'God bless the kitchen, my strength returns!'",
            "🍲 Warm broth with herbs — warmth spreads into weary bones."
        ] : [
            "🍲 Kuchař Coquus podal horký bylinný vývar s libečkem — pacient zamlaskal a do tváří se mu vrací barva!",
            "🍲 Poctivá miska posilující ječné kaše: ‚Pánbůh zaplať kuchyni, hned je mi lépe!‘",
            "🍲 Horký mastný bujón prohřál zkoušené údy a zklidnil žaludek."
        ];
        const quote = quotes[Math.floor(Math.random() * quotes.length)];
        UI.notifyPanel(quote, 'success');
        Game.save();
        if (typeof SaeculumSystem !== 'undefined') SaeculumSystem.switchEntity(isBrother ? 'dormitorium' : 'conversi');
        HealthCareManager._refreshInfirmariumTab();
    },

    // Krátký odpočinek hráče na volném lůžku ošetřovny
    takeMonasticRest: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const now = Date.now();
        if (GameState.lastInfirmaryRest && now - GameState.lastInfirmaryRest < 4 * 3600000) {
            UI.notify(lang === 'en' ? 'You recently rested in the infirmary.' : 'Nedávno jsi už v ošetřovně odpočíval.', true);
            return;
        }
        GameState.lastInfirmaryRest = now;
        if (typeof GameState.fatigue === 'number') GameState.fatigue = Math.max(0, GameState.fatigue - 15);
        const quotes = lang === 'en' ? [
            "🛌 You lay on fresh straw scented with lavender. The quiet monastery ward restores your peace of mind.",
            "🛌 A brief rest on the infirmary cot. In the distance, Brother Medicus mutters over his herb vials.",
            "🛌 You rested your weary eyes. Clean sheets and peace grant +15 energy."
        ] : [
            "🛌 Ulehl jsi na čerstvou slámu provoněnou levandulí. Tichá síň ošetřovny ti vrátila klid v duši.",
            "🛌 Krátký odpočinek na lůžku. Z dálky slyšíš bublání odvarů a bratra kuchaře míchajícího polévku.",
            "🛌 Zavřel jsi na chvíli znavené oči. Čistá plachta a ticho ti dodaly novou sílu."
        ];
        const quote = quotes[Math.floor(Math.random() * quotes.length)];
        UI.notifyPanel(quote, 'success');
        Game.save();
        HealthCareManager._refreshInfirmariumTab();
    },

    // Aplikace kroku v minihře Vizity (Visitatio Medica)
    applyVisitatioTreatment: function (patientId, isBrother, treatmentKey) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const pool = isBrother ? ((GameState.dormitorium && GameState.dormitorium.brothers) || []) : (GameState.conversi || []);
        const entity = pool.find(x => x.id === patientId);
        if (!entity) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(lang === 'en' ? 'Patient not found.' : 'Pacient nenalezen.', true);
            return;
        }

        if (!InfirmariumSystem._minigameState || InfirmariumSystem._minigameState.patientId !== patientId) {
            InfirmariumSystem.initMinigame(entity.id, isBrother);
        }
        const state = InfirmariumSystem._minigameState;
        if (!state || state.finished) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(lang === 'en' ? 'The visit has already ended.' : 'Vizita už skončila.', true);
            return;
        }

        const treatments = InfirmariumSystem.TREATMENTS;
        const treat = treatments[treatmentKey];
        if (!treat) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(lang === 'en' ? 'Unknown treatment.' : 'Neznámý léčebný úkon.', true);
            return;
        }

        state.turnsUsed = (state.turnsUsed || 0) + 1;

        // Upravit humory
        Object.keys(treat.humorDeltas || {}).forEach(h => {
            if (typeof state.humors[h] === 'number') {
                state.humors[h] = Math.max(10, Math.min(90, state.humors[h] + treat.humorDeltas[h]));
            }
        });

        // Vybrat vtipnou hlášku
        const lines = lang === 'en' ? treat.responses_en : treat.responses_cs;
        const reaction = lines[Math.floor(Math.random() * lines.length)];
        state.lastReaction = reaction;
        state.lastTreatment = treat;

        // Zkontrolovat úspěch po 3 tazích nebo při dobré rovnováze
        const maxDev = Math.max(...Object.values(state.humors).map(v => Math.abs(v - 50)));
        const isBalanced = maxDev <= 20;

        if (state.turnsUsed >= 3 || isBalanced) {
            state.finished = true;
            // Odměna pro pacienta
            if (entity.conditions) {
                Object.keys(entity.conditions).forEach(cid => {
                    if (entity.conditions[cid] && entity.conditions[cid].expiresAt) {
                        entity.conditions[cid].expiresAt -= 18 * 3600000; // -18h z trvání
                    }
                });
            }
            if (typeof entity.mood === 'number') entity.mood = Math.min(100, (entity.mood || 50) + 15);
            entity.fatigue = Math.max(0, (entity.fatigue || 0) - 15);

            // Odměna pro klášter
            if (typeof GameState.inventory !== 'undefined') {
                GameState.inventory['research'] = (GameState.inventory['research'] || 0) + 2;
            }
            UI.notifyPanel(lang === 'en'
                ? `⚕️ Visitatio Medica complete! ${entity.name} feels much better (+2 Research notes, -18h illness).`
                : `⚕️ Vizita dokončena! ${entity.name} se cítí podstatně lépe (+2 Zápisky, -18h trvání nemoci).`, 'success');

            if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
                Game.addKronikaEntry('minor',
                    `🩺 Úspěšná vizita v Infirmariu u lůžka ${entity.name} — humory srovnány!`,
                    `🩺 Successful medical visit at ${entity.name}'s bedside — humors balanced!`,
                    `🩺 Visitatio medica feliciter peracta.`);
            }
            Game.save();
        }

        HealthCareManager._refreshInfirmariumTab();
    },

    hireChirurgus: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const relation = (GameState.contactRelation && GameState.contactRelation['chirurgus']) || 0;
        if (relation < 30) {
            UI.notify(lang === 'en' ? 'Not enough trust yet.' : 'Zatím nedostatečná důvěra.', true); return;
        }
        if (GameState.chirurgus && GameState.chirurgus.hired) return;
        GameState.chirurgus = { hired: true, wageOwed: 0, nextWage: Date.now() + 7 * 24 * 60 * 60 * 1000 };
        UI.notifyPanel('🩹 ' + (lang === 'en' ? 'The Chirurgus now serves the monastery.' : 'Chirurgus teď slouží klášteru.'), 'success');
        Game.addKronikaEntry('minor', '🩹 Chirurgus najat.', '🩹 Chirurgus hired.', '🩹 Chirurgus conductus est.');
        Game.save();
        if (typeof SaeculumSystem !== 'undefined') SaeculumSystem.render();
    },

    // Denní kontrola týdenní mzdy Chirurga — samostatná od Conversi mzdový smyčky
    // (Chirurgus není v GameState.conversi, je externí Clientela kontakt).
    checkChirurgusWage: function () {
        if (!GameState.chirurgus || !GameState.chirurgus.hired) return;
        if (Date.now() < GameState.chirurgus.nextWage) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const due = 3 + (GameState.chirurgus.wageOwed || 0);
        const grose = (typeof CellariumSystem !== 'undefined') ? CellariumSystem.getGrose() : 0;
        if (grose >= due) {
            CellariumSystem.addGrose(-due, { title: lang === 'en' ? 'Chirurgus wage' : 'Výplata Chirurga', source: 'Chirurgus', source_en: 'Chirurgus' });
            GameState.chirurgus.wageOwed = 0;
            UI.notifyPanel('💰 ' + (lang === 'en' ? 'Chirurgus paid: ' + due + ' g.' : 'Chirurgus vyplacen: ' + due + ' g.'), 'system');
        } else {
            GameState.chirurgus.hired = false;
            GameState.chirurgus.wageOwed = 0;
            UI.notifyPanel('🚪 ' + (lang === 'en' ? 'The Chirurgus left, unpaid.' : 'Chirurgus odešel, neplacen.'), 'warning');
            Game.addKronikaEntry('minor', '🚪 Chirurgus opustil klášter, neplacen.', '🚪 The Chirurgus left the monastery, unpaid.', '');
        }
        GameState.chirurgus.nextWage = Date.now() + 7 * 24 * 60 * 60 * 1000;
        Game.save();
    },

    // Flebotomie — pouštění žilou. Homo Signorum: nebezpečnej den = úplněk NEBO
    // měsíc ve vodním znamení (Rak/Štír/Ryby — přebytek vlhkosti). Cooldown 21
    // dní/osobu (dobově 4-5×/rok = zhruba jednou za ~10 týdnů, 21 dní je spodní hranice).
    performFlebotomie: function (entityId, isBrother) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.chirurgus || !GameState.chirurgus.hired) {
            UI.notify(lang === 'en' ? 'No Chirurgus hired.' : 'Chirurgus není najatej.', true); return;
        }
        const pool = isBrother ? ((GameState.dormitorium && GameState.dormitorium.brothers) || []) : (GameState.conversi || []);
        const entity = pool.find(x => x.id === entityId);
        if (!entity) return;
        const now = Date.now();
        const COOLDOWN = 21 * 24 * 60 * 60 * 1000;
        if (entity.lastFlebotomie && now - entity.lastFlebotomie < COOLDOWN) {
            const daysLeft = Math.ceil((COOLDOWN - (now - entity.lastFlebotomie)) / (24 * 60 * 60 * 1000));
            UI.notify(lang === 'en' ? 'Too soon — ' + daysLeft + 'd until safe again.' : 'Ještě brzy — bezpečný za ' + daysLeft + ' d.', true); return;
        }
        const d = new Date();
        const moonPhase = (typeof CalendarSystem !== 'undefined') ? CalendarSystem.getLunarForDay(d.getFullYear(), d.getMonth() + 1, d.getDate()) : '🌗';
        const zodiacIdx = (typeof CalendarSystem !== 'undefined' && CalendarSystem.getZodiacForMoonDay) ? CalendarSystem.getZodiacForMoonDay(d.getFullYear(), d.getMonth() + 1, d.getDate()) : 0;
        const zodiac = (typeof CalendarSystem !== 'undefined' && CalendarSystem.ZODIAC_SIGNS) ? CalendarSystem.ZODIAC_SIGNS[zodiacIdx] : null;
        const zodiacUnsafe = (typeof CalendarSystem !== 'undefined' && CalendarSystem.ZODIAC_UNSAFE_IDX) ? CalendarSystem.ZODIAC_UNSAFE_IDX.includes(zodiacIdx) : false;
        const unsafe = moonPhase === '🌕' || zodiacUnsafe;
        const zodiacName = zodiac ? (lang === 'en' ? zodiac.en : zodiac.cs) : '';
        const bodyPart = zodiac ? (lang === 'en' ? zodiac.bodyPart_en : zodiac.bodyPart_cs) : '';
        entity.lastFlebotomie = now;
        if (unsafe) {
            entity.fatigue = Math.min(100, (entity.fatigue || 0) + 15);
            UI.notifyPanel((zodiac ? zodiac.icon : '🌕') + ' ' + (lang === 'en'
                ? entity.name + ' was bled under ' + zodiacName + ' (' + bodyPart + ') — worse for it.'
                : entity.name + ' pouštěn žilou ve znamení ' + zodiacName + ' (' + bodyPart + ') — na škodu.'), 'warning');
        } else {
            entity.fatigue = Math.max(0, (entity.fatigue || 0) - 15);
            UI.notifyPanel('🩸 ' + (lang === 'en'
                ? entity.name + ' was bled under ' + zodiacName + ' — fatigue eased.'
                : entity.name + ' pouštěn žilou ve znamení ' + zodiacName + ' — únava ulevena.'), 'success');
        }
        Game.save();
        if (typeof SaeculumSystem !== 'undefined') SaeculumSystem.switchEntity(isBrother ? 'dormitorium' : 'conversi');
        HealthCareManager._refreshInfirmariumTab();
    },

    // ── Valetudo pro Conversi/Dormitorium ────────────────────────────────
    // Task/tab → nemoci, na které je ta práce riziková (skupina C).
    NPC_HEALTH_RISK: {
        zahony: 'cold', sad: 'cold', pole: 'cold', vinohrad: 'cold',
        apiarium: 'cold', piscina: 'cold',
        dvur: 'lice', hrbitov: 'lice',
        kostel: 'rheumatism',
        athanor: 'eye_strain', scriptorium: 'eye_strain',
    },
    // Sdílený zdroj (skupina B) — voda/úplavice škálují s GameState.well.purity
    // (stejný signál jako hráčova mouchová/nemocná mechanika ve WellSystem);
    // Oheň sv. Antonína/Kurděje zůstávají plochá aproximace (žádný centrální
    // čítač kvality žita/ovoce po ruce).
    NPC_SHARED_RISK: ['water_sickness', 'dysentery', 'ergot_fire', 'scurvy'],
    // Nákazlivé (skupina A) — šíří se uvnitř vlastního poolu (conversi mezi
    // sebou / bratři mezi sebou), sdílený dormitář a nářadí.
    NPC_CONTAGIOUS: ['scabies', 'lice'],

    // monk-hunger-mrd (14.8.2026) — hlad (unfedStreak z _runRefectory) jako
    // samostatný, přídavný zdroj rizika kurdějí/úplavice/malomyslnosti —
    // nezávislý na existujících task/shared-risk rollech výš, ne jejich úprava.
    HUNGER_ILLNESS: { threshold: 2, step: 0.02, cap: 0.10, ids: ['scurvy', 'dysentery', 'acedia'] },

    // Illness -> crisis -> death -> burial (MRD garth-causes-of-death, 2026-12-16).
    // When a dangerous illness runs out, the NPC may die; a remedy deletes the illness
    // first, so a cured patient never reaches the roll. brother / konvrs = base chance
    // (ergot_fire reads ERGOT_DEATH_CHANCE below, unchanged); winterBrother / winterKonvrs
    // replace the base in Dec-Feb; warn = onset and crisis notices for the player.
    NPC_DEATH_RISK: {
        ergot_fire:     { warn: true },
        dysentery:      { brother: 0.04,  konvrs: 0.08,  warn: true },
        scurvy:         { brother: 0.03,  konvrs: 0.05,  warn: true },
        saturnismus:    { brother: 0.03,  konvrs: 0.05,  warn: true },
        ague:           { brother: 0.02,  konvrs: 0.04,  warn: true },
        water_sickness: { brother: 0.01,  konvrs: 0.03,  warn: false },
        cold:           { brother: 0.001, konvrs: 0.002, winterBrother: 0.003, winterKonvrs: 0.006, warn: false },
    },
    // Hunger (unfedStreak) and exhaustion make the crisis worse.
    DEATH_FRAILTY: { perUnfedMeal: 0.25, unfedCap: 4, exhausted: 0.25, exhaustedFatigue: 80 },
    // Safety brake found by simulation: a neglected monastery (long hunger) would otherwise
    // lose someone every few days. At most this many deaths per rolling 7 days; a further
    // crisis in that week passes without a roll. Set to Infinity to switch the brake off.
    MAX_DEATHS_PER_WEEK: 1,
    DANGER_MODAL_COOLDOWN_MS: 12 * 60 * 60 * 1000, // crisis modal at most this often (panel and Kronika always)
    CRISIS_GRACE_MS: 12 * 60 * 60 * 1000,         // illness that ran out unwarned (player away) is kept this long; the roll waits for the next daily tick
    NOVICE_DELAY_MS: 3 * 24 * 60 * 60 * 1000,   // empty place until a new novice takes vows
    OFFICIUM_MS: 3 * 24 * 60 * 60 * 1000,       // Officium defunctorum
    OFFICIUM_MOOD_DROP: 10,                      // mood points, returned when the Officium ends

    _npcHealthTick: function () {
        const conversi = GameState.conversi || [];
        const brothers = (GameState.dormitorium && GameState.dormitorium.brothers) || [];
        const month = new Date().getMonth() + 1;
        const isSummer = month >= 5 && month <= 9;
        const isWinter = month === 12 || month <= 2;
        const isLateWinter = month === 2 || month === 3; // shodné s hráčovým healthConditionsDailyTick
        const lang = (GameState.settings && GameState.settings.language) || 'cs';

        const applyTick = (entity, isBrother) => {
            if (!entity.conditions) entity.conditions = {};
            Object.keys(entity.conditions).forEach(id => {
                if (entity._dead) return;
                const inst = entity.conditions[id];
                const def = HealthConditionsDB[id];
                if (!def || !inst) { delete entity.conditions[id]; return; }
                if (Date.now() >= inst.expiresAt) {
                    // Player was away: a dangerous illness ran out before any crisis warning.
                    // Give the warning first (once); the death roll waits for the next daily tick.
                    const lateRisk = this.NPC_DEATH_RISK[id];
                    if (lateRisk && lateRisk.warn && !inst.crisisWarned) {
                        inst.crisisWarned = true;
                        inst.expiresAt = Date.now() + this.CRISIS_GRACE_MS;
                        this._notifyDanger(entity, isBrother, id, 'crisis');
                        return;
                    }
                    delete entity.conditions[id];
                    // Nebezpečné neduhy (NPC_DEATH_RISK) — po vypršení krize hod na smrt;
                    // léčba (lék / Infirmarium) šanci snižuje, viz _deathChance.
                    if (this.NPC_DEATH_RISK[id] && this._checkIllnessDeath(entity, isBrother, id)) return;
                    // Uzdraven — pokud byl v péči Infirmaria a už nemá žádný neduh, propustit.
                    if (entity.admittedToInfirmarium && !Object.keys(entity.conditions).length) {
                        entity.admittedToInfirmarium = false;
                        if (GameState.infirmarium) {
                            GameState.infirmarium.patients = (GameState.infirmarium.patients || []).filter(p => p.entityId !== entity.id);
                        }
                    }
                    return;
                }
                // Krize — poslední tick před koncem nebezpečné nemoci: varování hráči (jednou).
                const risk = this.NPC_DEATH_RISK[id];
                if (risk && risk.warn && !inst.crisisWarned && inst.expiresAt - Date.now() <= 24 * 3600000) {
                    inst.crisisWarned = true;
                    this._notifyDanger(entity, isBrother, id, 'crisis');
                }
                // Denní tick = 24h najednou; NPC tlumeněji než hráč (0.3×),
                // ať se nerozpadnou po jednom dni smůly.
                // V péči Infirmaria (lůžko, teplo, strava) se dopad neduhu tlumí na polovinu.
                const careHalf = entity.admittedToInfirmarium ? 0.5 : 1;
                if (def.tickHour && typeof def.tickHour.fatigue === 'number') {
                    entity.fatigue = Math.min(100, (entity.fatigue || 0) + def.tickHour.fatigue * 24 * 0.3 * careHalf);
                }
                if (def.tickHour && typeof def.tickHour.satiety === 'number' && typeof entity.mood === 'number') {
                    entity.mood = Math.max(0, entity.mood - Math.abs(def.tickHour.satiety) * 24 * 0.1 * careHalf);
                }
            });
        };

        const tryInfect = (entity, id, chance) => {
            if (entity._dead) return false;
            if (!entity.conditions) entity.conditions = {};
            if (entity.conditions[id]) return false;
            if (Math.random() >= chance) return false;
            const def = HealthConditionsDB[id];
            if (!def) return false;
            entity.conditions[id] = { startedAt: Date.now(), expiresAt: Date.now() + def.durationHours * 3600000 };
            if (def.onApply) {
                if (typeof def.onApply.fatigue === 'number') entity.fatigue = Math.min(100, (entity.fatigue || 0) + def.onApply.fatigue);
                if (typeof def.onApply.satiety === 'number' && typeof entity.mood === 'number') entity.mood = Math.max(0, entity.mood + def.onApply.satiety * 0.5);
            }
            const name = lang === 'en' ? def.name_en : def.name;
            const dangerous = this.NPC_DEATH_RISK[id] && this.NPC_DEATH_RISK[id].warn;
            if (dangerous) {
                this._notifyDanger(entity, undefined, id, 'onset');
            } else if (typeof UI !== 'undefined' && UI.notifyPanel) {
                UI.notifyPanel('🤒 ' + entity.name + ' — ' + name + '.', 'warning');
            }
            return true;
        };

        [conversi, brothers].forEach(pool => {
            // Denní tick neduhů právě jednou na entitu (dřív byl uvnitř smyčky přes
            // NPC_CONTAGIOUS, takže únava a nálada z nemoci se započítaly dvakrát).
            pool.forEach(entity => applyTick(entity, pool === brothers));
            // Nákaza — pokud už v poolu někdo aktivní má, ostatní mají zvýšené riziko.
            this.NPC_CONTAGIOUS.forEach(id => {
                const infected = pool.filter(e => e.conditions && e.conditions[id]).length;
                pool.forEach(entity => {
                    const task = entity.task || entity.assignedTab;
                    const taskRisk = this.NPC_HEALTH_RISK[task] === id ? 0.02 : 0;
                    // Svrab nemá task-vazbu (na rozdíl od Vší/dvur) — "sdílený
                    // dormitář a nářadí" platí pro kohokoliv aktivního v poolu,
                    // proto malá základní šance, ne jen nákaza od nuly nikdy nevznikne.
                    const baseline = (id === 'scabies' && task) ? 0.004 : 0;
                    const contagionBonus = infected > 0 && !entity.conditions[id] ? 0.03 * infected : 0;
                    tryInfect(entity, id, Math.min(0.25, taskRisk + baseline + contagionBonus));
                });
            });
        });

        // Ostatní task-vázané (skupina C) — mimo nákazlivé, řešené výš
        [...conversi, ...brothers].forEach(entity => {
            const task = entity.task || entity.assignedTab;
            if (!task) return;
            const riskId = this.NPC_HEALTH_RISK[task];
            if (riskId && !this.NPC_CONTAGIOUS.includes(riskId)) {
                let chance = 0.02;
                if (riskId === 'cold' && isWinter) chance = 0.04;
                tryInfect(entity, riskId, chance);
            }
            if (task === 'apiarium' || task === 'piscina') {
                if (isSummer) tryInfect(entity, 'mosquito_bites', 0.03);
            }
            if (task === 'scriptorium') {
                tryInfect(entity, 'writers_cramp', 0.015);
                tryInfect(entity, 'saturnismus', 0.008);
                tryInfect(entity, 'acedia', 0.01);
            }
            if (task === 'piscina') tryInfect(entity, 'ague', isSummer ? 0.02 : 0.01);
        });

        // Nespavost — jen konvrši, zvýšená pokud je v partě 'chrapoun'.
        const snorerPresent = conversi.some(k => Game._konvrsTraits(k).includes('chrapoun'));
        conversi.forEach(k => {
            tryInfect(k, 'insomnia', snorerPresent ? 0.05 : 0.015);
        });

        // Dna — hráč to sleduje přes goutLog (jednotlivé konzumace), NPC
        // jednotlivě nejedí — proxy: jsou-li klášterní zásoby masa/vína
        // aktuálně bohaté, hodovalo se, riziko roste. Sdílí GOUT_*_ITEMS
        // seznam z VigorSystem, ať to není nezávislé číslo.
        {
            let meatStock = 0, wineStock = 0;
            if (typeof VigorSystem !== 'undefined') {
                (VigorSystem.GOUT_MEAT_ITEMS || []).forEach(id => { meatStock += (GameState.inventory[id] || 0); });
                (VigorSystem.GOUT_WINE_ITEMS || []).forEach(id => { wineStock += (GameState.inventory[id] || 0); });
            }
            const feasting = meatStock >= 10 && wineStock >= 5;
            [...conversi, ...brothers].forEach(entity => {
                tryInfect(entity, 'gout', feasting ? 0.03 : 0.005);
            });
        }

        // Sdílený zdroj (skupina B) — voda/úplavice škálují s purity studny.
        const wellPurity = (GameState.well && typeof GameState.well.purity === 'number') ? GameState.well.purity : 100;
        const fruitStock = (GameState.inventory['berries'] || 0) + (GameState.inventory['dried_wild_fruit'] || 0)
            + (GameState.inventory['apple'] || 0) + (GameState.inventory['pear'] || 0);
        [...conversi, ...brothers].forEach(entity => {
            const task = entity.task || entity.assignedTab;
            if (!task) return;
            const id = this.NPC_SHARED_RISK[Math.floor(Math.random() * this.NPC_SHARED_RISK.length)];
            // Kurděje: shodné okno s hráčem (pozdní zima + sklad ovoce <3 ks — sdílené
            // zásoby, funguje 1:1 i pro NPC na rozdíl od gutu, viz níž).
            if (id === 'scurvy' && (!isLateWinter || fruitStock >= 3)) return;
            let chance = 0.008;
            if (id === 'water_sickness' || id === 'dysentery') {
                chance = wellPurity < 30 ? 0.02 : wellPurity < 70 ? 0.01 : 0.002;
                if (id === 'dysentery') chance *= 0.4; // těžší varianta, vzácnější
            }
            tryInfect(entity, id, chance);
        });

        // monk-hunger-mrd (14.8.2026) — hlad (unfedStreak) zvyšuje riziko
        // kurdějí/úplavice/malomyslnosti, samostatně pro konvrše i mnichy.
        // Přídavné rolly, nezávislé na task/shared-risk blocích výš.
        {
            const hi = this.HUNGER_ILLNESS;
            [...conversi, ...brothers].forEach(entity => {
                const streak = entity.unfedStreak || 0;
                if (streak < hi.threshold) return;
                const bonus = Math.min(hi.cap, hi.step * (streak - 1));
                hi.ids.forEach(id => tryInfect(entity, id, bonus));
            });
        }

        Game.save();
    },

    // Riziko úmrtí na Oheň sv. Antonína — jediná neduhová bez léku (rare & dangerous).
    // Mnich má nižší riziko (teplo, lepší strava) než konvrš. Plochá čísla zatím —
    // Infirmarium (Medicus/Apothecarius péče) sem časem přidá modifikátor kvality.
    ERGOT_DEATH_CHANCE: { brother: 0.08, konvrs: 0.18 },

    // Chance of death when a dangerous illness runs out: base (brother / lay brother,
    // winter variant for cold) x frailty (hunger, exhaustion) x infirmary care.
    _deathChance: function (entity, isBrother, id) {
        const risk = this.NPC_DEATH_RISK[id];
        if (!risk) return 0;
        const month = new Date().getMonth() + 1;
        const winter = month === 12 || month <= 2;
        const key = isBrother ? 'brother' : 'konvrs';
        let chance;
        if (id === 'ergot_fire') chance = this.ERGOT_DEATH_CHANCE[key];
        else if (winter && typeof risk['winter' + (isBrother ? 'Brother' : 'Konvrs')] === 'number') chance = risk['winter' + (isBrother ? 'Brother' : 'Konvrs')];
        else chance = risk[key];
        const fr = this.DEATH_FRAILTY;
        chance *= 1 + fr.perUnfedMeal * Math.min(entity.unfedStreak || 0, fr.unfedCap)
            + ((entity.fatigue || 0) >= fr.exhaustedFatigue ? fr.exhausted : 0);
        if (entity.admittedToInfirmarium) chance *= this.infirmariumCareModifier();
        return Math.min(chance, 0.95);
    },

    // Returns true when the NPC died.
    _checkIllnessDeath: function (entity, isBrother, id) {
        if (!GameState.flags) GameState.flags = {};
        const now = Date.now();
        const recent = (GameState.flags.recentDeaths || []).filter(ts => now - ts < 7 * 24 * 60 * 60 * 1000);
        GameState.flags.recentDeaths = recent;
        if (recent.length >= this.MAX_DEATHS_PER_WEEK) return false;
        if (Math.random() >= this._deathChance(entity, isBrother, id)) return false;
        recent.push(now);
        this._npcDies(entity, isBrother, id);
        return true;
    },

    // Warning for a dangerous illness. phase 'onset': panel + toast. phase 'crisis'
    // (last daily tick before the illness runs out): panel + Kronika + modal with a
    // quick way to the infirmary (modal only when no other modal is open and the
    // patient is not yet admitted).
    _notifyDanger: function (entity, isBrother, id, phase) {
        const def = HealthConditionsDB[id];
        if (!def) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const fill = (key, l) => tIn(key, l).replace('{name}', entity.name).replace('{illness}', l === 'en' ? def.name_en : def.name);
        const key = phase === 'crisis' ? 'health.danger.crisis' : 'health.danger.onset';
        UI.notifyPanel('⚠️ ' + fill(key, lang), 'system');
        if (phase !== 'crisis') return;
        Game.addKronikaEntry('minor', '⚠️ ' + fill(key, 'cs'), '⚠️ ' + fill(key, 'en'), '⚠️ ' + entity.name + ' in periculo mortis.');
        if (entity.admittedToInfirmarium) return;
        if (typeof NotificationSystem === 'undefined' || !NotificationSystem.modal || document.getElementById('ns-modal-overlay')) return;
        if (!GameState.flags) GameState.flags = {};
        if (Date.now() - (GameState.flags.lastDangerModalAt || 0) < this.DANGER_MODAL_COOLDOWN_MS) return;
        GameState.flags.lastDangerModalAt = Date.now();
        const inf = GameState.infirmarium || { beds: 3, patients: [] };
        const choices = [];
        if ((inf.patients || []).length < (inf.beds || 3) && entity.id) {
            choices.push({ label: t('health.danger.admit'), type: 'primary', effect: () => HealthCareManager.admitToInfirmarium(entity.id, !!isBrother) });
        }
        choices.push({ label: t('health.danger.close'), type: 'default' });
        NotificationSystem.modal({ icon: '⚠️', title: t('health.danger.modalTitle'), text: fill('health.danger.modalText', lang), choices: choices });
    },

    // Kvalita péče Infirmaria — násobitel (nižší = lepší) na death chance
    // a další budoucí healing výpočty. Tři sčítající se vrstvy:
    // (1) samotné lůžko/teplo/klid, (2) obsazení Servitor/Coquus/Balneator
    // (Hortulanus se nepočítá — ten krmí až budoucí Apothecarius řetěz),
    // (3) CHRONICON — komunita se už dřív rozhodla bdít nad nemocnými.
    infirmariumCareModifier: function () {
        let mod = 1.0;
        mod -= 0.15; // lůžko samo o sobě
        ['servitor', 'coquus', 'balneator'].forEach(taskId => {
            if ((GameState.conversi || []).some(k => k.task === taskId)) mod -= 0.10;
        });
        // Infirmarius (mnišský dohled) — jediná ze 4 mnišských rolí s funkcí zatím;
        // Medicus/Apothecarius/Capellanus jsou vědomej stub, čekají na diagnostiku/
        // produkční řetězec/zpověď v dalších sprintech.
        if ((GameState.dormitorium && GameState.dormitorium.brothers || []).some(b => b.assignedTab === 'infirmarium_infirmarius')) mod -= 0.10;
        if (GameState.flags && GameState.flags.chroniconPlagueBolstered) mod -= 0.10;
        return Math.max(0.2, mod); // floor — nikdy úplně zadarmo
    },

    // Přijetí nemocného mnicha/konvrše do Infirmaria — stahuje z práce,
    // výměnou za lepší šanci na uzdravení (viz infirmariumCareModifier).
    admitToInfirmarium: function (entityId, isBrother) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.infirmarium) GameState.infirmarium = { beds: 3, patients: [] };
        const inf = GameState.infirmarium;
        if (inf.patients.length >= inf.beds) {
            UI.notify(lang === 'en' ? 'No free bed.' : 'Žádná volná postel.', true); return;
        }
        const pool = isBrother ? ((GameState.dormitorium && GameState.dormitorium.brothers) || []) : (GameState.conversi || []);
        const entity = pool.find(x => x.id === entityId);
        if (!entity) return;
        if (!entity.conditions || !Object.keys(entity.conditions).length) {
            UI.notify(lang === 'en' ? 'Nothing to treat.' : 'Není co léčit.', true); return;
        }
        if (entity.admittedToInfirmarium) return;
        entity.admittedToInfirmarium = true;
        entity.confessedThisStay = false;
        if (isBrother) entity.assignedTab = null; else entity.task = null;
        inf.patients.push({ entityId: entityId, isBrother: isBrother, admittedAt: Date.now() });
        UI.notifyPanel('🩺 ' + (lang === 'en' ? entity.name + ' admitted to the infirmary.' : entity.name + ' přijat do Infirmaria.'), 'system');
        Game.save();
        if (typeof SaeculumSystem !== 'undefined') SaeculumSystem.switchEntity(isBrother ? 'dormitorium' : 'conversi');
        HealthCareManager._refreshInfirmariumTab();
    },

    dischargeFromInfirmarium: function (entityId, isBrother) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.infirmarium) GameState.infirmarium = { beds: 3, patients: [] };
        const pool = isBrother ? ((GameState.dormitorium && GameState.dormitorium.brothers) || []) : (GameState.conversi || []);
        const entity = pool.find(x => x.id === entityId);
        if (!entity) {
            if (typeof UI !== 'undefined' && UI.notify) UI.notify(lang === 'en' ? 'Patient not found.' : 'Pacient nenalezen.', true);
            return;
        }
        entity.admittedToInfirmarium = false;
        GameState.infirmarium.patients = (GameState.infirmarium.patients || []).filter(p => p.entityId !== entityId);
        UI.notifyPanel('🩺 ' + (lang === 'en' ? entity.name + ' discharged from the infirmary.' : entity.name + ' propuštěn z Infirmaria.'), 'system');
        Game.save();
        if (typeof SaeculumSystem !== 'undefined') SaeculumSystem.switchEntity(isBrother ? 'dormitorium' : 'conversi');
        HealthCareManager._refreshInfirmariumTab();
    },

    // Apothecarius podá lék admitted pacientovi — spotřebuje 1× item z inventáře,
    // vyléčí přesně ten neduh, kterej ho v cures[] uvádí (viz health.js).
    // Bez přiřazenýho Apothecaria (mnišská role) tahle akce vůbec nejde spustit.
    administerCure: function (entityId, isBrother, itemId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const pool = isBrother ? ((GameState.dormitorium && GameState.dormitorium.brothers) || []) : (GameState.conversi || []);
        const entity = pool.find(x => x.id === entityId);
        if (!entity || !entity.conditions) return;
        const hasApothecarius = ((GameState.dormitorium && GameState.dormitorium.brothers) || []).some(b => b.assignedTab === 'infirmarium_apothecarius');
        if (!hasApothecarius) {
            UI.notify(lang === 'en' ? 'No Apothecarius to prepare the dose.' : 'Není Apothecarius, kdo by dávku připravil.', true); return;
        }
        const conditionId = Object.keys(entity.conditions).find(id => {
            const def = HealthConditionsDB[id];
            return def && def.cures && def.cures.includes(itemId);
        });
        if (!conditionId) {
            UI.notify(lang === 'en' ? 'This remedy does not match any ailment here.' : 'Tenhle lék na nic z toho nesedí.', true); return;
        }
        if ((GameState.inventory[itemId] || 0) < 1) {
            UI.notify(lang === 'en' ? 'You have none of this in stock.' : 'Nemáš to na skladě.', true); return;
        }
        Game.removeItem(itemId, 1);
        delete entity.conditions[conditionId];
        const condDef = HealthConditionsDB[conditionId];
        const condName = condDef ? (lang === 'en' ? condDef.name_en : condDef.name) : conditionId;
        UI.notifyPanel('⚕️ ' + (lang === 'en' ? entity.name + ' cured of ' + condName + '.' : entity.name + ' vyléčen z ' + condName + '.'), 'system');
        if (entity.admittedToInfirmarium && !Object.keys(entity.conditions).length) {
            entity.admittedToInfirmarium = false;
            if (GameState.infirmarium) {
                GameState.infirmarium.patients = (GameState.infirmarium.patients || []).filter(p => p.entityId !== entity.id);
            }
        }
        Game.save();
        if (typeof SaeculumSystem !== 'undefined') SaeculumSystem.switchEntity(isBrother ? 'dormitorium' : 'conversi');
        HealthCareManager._refreshInfirmariumTab();
    },

    // Trvalé úmrtí — Rajský dvůr (vnitřní pohřebiště komunity), NE farní Hřbitov
    // (ten je jen pro farní rodiny přes parishEventTick — historicky odlišené prostory).
    // Okamžitá náhrada stejnou postavou z rosteru (Bouvard: "vlastní variace do rosteru").
    _npcDies: function (entity, isBrother, cause) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const name = entity.name;
        const rosterId = entity.rosterId || null;
        entity._dead = true; // the health tick still holds this object; stops further rolls on it

        if (isBrother) {
            GameState.dormitorium.brothers = (GameState.dormitorium.brothers || []).filter(b => b !== entity);
        } else {
            GameState.conversi = (GameState.conversi || []).filter(k => k !== entity);
        }

        if (!GameState.rajskyDvur) GameState.rajskyDvur = { graves: [] };
        GameState.rajskyDvur.graves.push(NecrologySystem.recordDeath(entity, isBrother, cause));

        // Officium defunctorum — 3 dny; nálada ostatních -10 (vrátí se po skončení), viz _beginOfficium.
        if (!GameState.flags) GameState.flags = {};
        this._beginOfficium();

        // The place stays empty until the novice arrives (NOVICE_DELAY_MS).
        if (!GameState.flags.pendingNovices) GameState.flags.pendingNovices = [];
        GameState.flags.pendingNovices.push({ rosterId: rosterId, isBrother: !!isBrother, at: Date.now() + this.NOVICE_DELAY_MS });

        const causeOf = l => NecrologySystem._causeName({ cause: cause }, l);
        const fill = (key, l) => tIn(key, l).replace('{name}', name).replace('{cause}', causeOf(l));
        UI.notifyPanel('☦️ ' + fill('health.death.panel', lang), 'warning');
        Game.addKronikaEntry('important',
            '☦️ ' + fill('health.death.kronika', 'cs') + ' Requiescat in pace.',
            '☦️ ' + fill('health.death.kronika', 'en') + ' Requiescat in pace.',
            '☦️ Frater migravit ad Dominum.');
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.modal && !document.getElementById('ns-modal-overlay')) {
            NotificationSystem.modal({
                icon: '☦️', title: t('health.death.modalTitle'), text: fill('health.death.modalText', lang),
                choices: [{ label: t('health.death.close'), type: 'default' }],
            });
        }
        Game.save();
    },

    // Officium defunctorum: mood -OFFICIUM_MOOD_DROP for everyone for OFFICIUM_MS. Does not stack:
    // a second death inside the window only extends the end. The drop is remembered per NPC
    // (officiumMoodDrop) and returned in _processDeathAftermath.
    _beginOfficium: function () {
        const flags = GameState.flags;
        const active = (flags.officiumDefunctorumUntil || 0) > Date.now();
        flags.officiumDefunctorumUntil = Date.now() + this.OFFICIUM_MS;
        if (active) return;
        [...(GameState.conversi || []), ...((GameState.dormitorium && GameState.dormitorium.brothers) || [])].forEach(e => {
            if (typeof e.mood !== 'number') return;
            const before = e.mood;
            e.mood = Math.max(0, e.mood - this.OFFICIUM_MOOD_DROP);
            e.officiumMoodDrop = before - e.mood;
        });
    },

    // Called from the Conversi tick (cheap when nothing is pending): novices whose time has come
    // take their vows, and the Officium mood drop is returned when it ends.
    _processDeathAftermath: function () {
        const flags = GameState.flags;
        if (!flags) return;
        const now = Date.now();
        let changed = false;
        if (flags.pendingNovices && flags.pendingNovices.length) {
            const due = flags.pendingNovices.filter(p => p.at <= now);
            if (due.length) {
                flags.pendingNovices = flags.pendingNovices.filter(p => p.at > now);
                due.forEach(p => { if (p.isBrother) this._respawnBrother(p.rosterId); else this._respawnKonvrs(p.rosterId); });
                changed = true;
            }
        }
        if (flags.officiumDefunctorumUntil && flags.officiumDefunctorumUntil <= now) {
            delete flags.officiumDefunctorumUntil;
            [...(GameState.conversi || []), ...((GameState.dormitorium && GameState.dormitorium.brothers) || [])].forEach(e => {
                if (typeof e.officiumMoodDrop === 'number') {
                    e.mood = Math.min(100, (e.mood || 0) + e.officiumMoodDrop);
                    delete e.officiumMoodDrop;
                }
            });
            changed = true;
        }
        if (changed) Game.save();
    },

    _respawnBrother: function (rosterId) {
        if (!GameState.dormitorium) GameState.dormitorium = { brothers: [] };
        if (!GameState.dormitorium.brothers) GameState.dormitorium.brothers = [];
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const rec = (rosterId && typeof DormitoriumRosterDB !== 'undefined') ? DormitoriumRosterDB[rosterId] : null;
        const name = rec ? rec.name : (lang === 'en' ? 'Brother' : 'Bratr');
        const brother = {
            id: 'brother_' + Date.now(), rosterId: rosterId, name: name, hiredAt: Date.now(),
            assignedTab: null, xp: {}, fatigue: 0, mood: 60, loyalty: 30, stress: 0, temptation: 0,
            traits: { piety: 0, obedience: 0, asceticism: 0, erudition: 0, focus: 0, craftsmanship: 0, eloquence: 0, vigor: 0 },
        };
        const rosterBonus = Game.DORMITORIUM_ROSTER_TRAIT_BONUS[rosterId];
        if (rosterBonus) rosterBonus.forEach(key => { if (typeof brother.traits[key] === 'number') brother.traits[key] = Math.min(100, brother.traits[key] + 10); });
        GameState.dormitorium.brothers.push(brother);
        UI.notifyPanel('📿 ' + (lang === 'en' ? name + ' has taken his vows anew and joined the community.' : name + ' znovu složil sliby a připojil se ke komunitě.'), 'success');
    },

    _respawnKonvrs: function (rosterId) {
        if (!GameState.conversi) GameState.conversi = [];
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const rec = (rosterId && typeof ConversiRosterDB !== 'undefined') ? ConversiRosterDB[rosterId] : null;
        const name = rec ? rec.name : (lang === 'en' ? 'Lay brother' : 'Konvrš');
        const konvrs = { id: 'konvrs_' + Date.now(), rosterId: rosterId, name: name, hiredAt: Date.now(), fatigue: 0 };
        GameState.conversi.push(konvrs);
        UI.notifyPanel('✝️ ' + (lang === 'en' ? name + ' has taken his vows anew and joined the community.' : name + ' znovu složil sliby a připojil se ke komunitě.'), 'success');
    },
};

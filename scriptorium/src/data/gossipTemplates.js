// ─────────────────────────────────────────────────────────────────────────────
// gossipTemplates.js — GossipTemplatesDB: templates for GossipMill (Foculus banderole).
// MRD: claude/foculus-gossip-mill-mrd-2026-12-06.md
//
// Tiers: A = mirror (what the residents live through), C = world heard inside the
//        walls, D = calendar / season / weather.
// Rules (approved 2026-12-06):
//   - Tellers are only people INSIDE the monastery; outside people are only things heard.
//   - KERNEL OF TRUTH: the who/what comes from real game state; only the colour is invented.
//     Colour must never promise game mechanics.
//   - {subject} is NOMINATIVE ONLY (no declension in v0).
//   - Nothing about books, printing, literacy or science here. Such a template needs
//     `domain` + `source` fields and a separate review (validator enforces it).
// Fields:
//   fact      key of a matcher in GossipMill.MATCHERS
//   subject   'none' | 'conversus' | 'brother' | 'any'
//   lagMin    [min,max] REAL minutes before the fact is "ripe" (hearsay delay)
//   ttlH      real hours after which the fact is stale
//   cooldownH real hours before the same template may be told again
// ─────────────────────────────────────────────────────────────────────────────
const GossipTemplatesDB = (function () {
    const T = (o) => Object.assign({ subject: 'none', lagMin: [20, 60], ttlH: 48, cooldownH: 12, weight: 1 }, o);
    return [
        // ═══ A — mirror: refectory / hunger ═══
        T({ id: 'A01_unfed_once', tier: 'A', fact: 'unfed_once', subject: 'conversus',
            cs: '{subject} odešel z refektáře o hladu. Prý mu bratr u dveří vsunul kus chleba do rukávu, aby nikdo neviděl.',
            en: '{subject} left the refectory hungry. They say a brother at the door slipped bread into his sleeve where none could see.' }),
        T({ id: 'A02_unfed_streak', tier: 'A', fact: 'unfed_streak', subject: 'conversus', weight: 2, cooldownH: 8,
            cs: 'V refektáři je ticho jako o postu, a postní doba není. {subject} už několik dní hledí do prázdné misky.',
            en: 'The refectory is silent as in Lent, and it is not Lent. {subject} has stared into an empty bowl for days now.' }),

        // ═══ A — mirror: work, injuries, scavenge ═══
        T({ id: 'A04_injury_physical', tier: 'A', fact: 'injury_physical', subject: 'conversus',
            cs: '{subject} se při práci poranil a prý ani nepípl. Bratr lékárník kroutil hlavou, ale obvaz přece jen přiložil.',
            en: '{subject} hurt himself at work and, they say, never made a sound. The apothecary brother shook his head, but dressed the wound anyway.' }),
        T({ id: 'A05_injury_sting', tier: 'A', fact: 'injury_sting', subject: 'conversus',
            cs: '{subject} se vrátil od úlů oteklý jako pecen. Včely prý hříšníka poznají. Tři žihadla a žádné zlo, víc ode mne nečekejte.',
            en: '{subject} came back from the hives swollen like a loaf. Bees know a sinner, they say. Three stings and no harm, expect no more from me.' }),
        T({ id: 'A06_injury_illness', tier: 'A', fact: 'injury_illness', subject: 'conversus',
            cs: '{subject} leží v ošetřovně a bratři k němu chodí po špičkách. Někdo mu nechal u lůžka jablko. Nikdo se nepřiznal.',
            en: '{subject} lies in the infirmary and the brothers tiptoe past. Someone left an apple at his bed. Nobody owned up.' }),
        T({ id: 'A07_scavenge_ok', tier: 'A', fact: 'scavenge_ok', subject: 'conversus',
            cs: '{subject} se vrátil z lesa s plným košem a výrazem, jako by přišel o dobré houbové místo. Na nikoho se nedíval.',
            en: '{subject} came back from the wood with a full basket and the look of a man who has lost a good mushroom spot. He met no one\'s eye.' }),
        T({ id: 'A08_scavenge_robbed', tier: 'A', fact: 'scavenge_robbed', subject: 'conversus',
            cs: '{subject} se vrátil z cesty s prázdným košem a prý jen říká, že lapkové měli dobré boty. Víc z něj nedostanete.',
            en: '{subject} came back from the road with an empty basket and says only that the robbers had good boots. You will get no more out of him.' }),
        T({ id: 'A09_tired', tier: 'A', fact: 'conversus_tired', subject: 'conversus',
            cs: '{subject} usnul při práci ve stoje, opřený o násadu. Nikdo ho nebudil. Kdo ví, kdy naposledy pořádně spal.',
            en: '{subject} fell asleep at his work, standing, propped on a tool handle. No one woke him. Who knows when he last slept properly.' }),
        T({ id: 'A10_low_mood', tier: 'A', fact: 'conversus_low_mood', subject: 'conversus',
            cs: '{subject} už poslední dny skoro nemluví. Prý mu nic není, jen se mu stýská. Nikdo se nezeptal, po čem.',
            en: '{subject} has hardly spoken these last days. Nothing ails him, they say, he is only homesick. No one asked for what.' }),

        // ═══ A — mirror: the brothers ═══
        T({ id: 'A11_conversus_joined', tier: 'A', fact: 'conversus_joined', subject: 'conversus', ttlH: 72,
            cs: '{subject} je u nás teprve pár dní a už ví, v které části kuchyně se nechávají nejlepší kousky. Nikomu to neřekl. Zatím.',
            en: '{subject} has been here only a few days and already knows which end of the kitchen keeps the best portions. He has told no one. Yet.' }),
        T({ id: 'A12_brother_joined', tier: 'A', fact: 'brother_joined', subject: 'brother', ttlH: 72,
            cs: 'Nový bratr {subject} se v kapitulní síni posadil na opatovo místo. Nikdo nic neřekl. Dlouho s ním nikdo nepromluvil.',
            en: 'The new brother {subject} sat in the abbot\'s seat in the chapter house. No one said a word. No one spoke to him for a long while.' }),
        T({ id: 'A13_brother_stressed', tier: 'A', fact: 'brother_stressed', subject: 'brother',
            cs: '{subject} prý v noci chodí k bráně a hledí do tmy. Jedni říkají, že se modlí, druzí, že počítá, kolik je odtud kroků ke dveřím.',
            en: '{subject} is said to walk to the gate at night and stare into the dark. Some say he prays, others that he counts the steps from here to the door.' }),
        T({ id: 'A14_brother_assigned', tier: 'A', fact: 'brother_assigned', subject: 'brother',
            cs: '{subject} dostal na starost celou část domu. Prý už třetí den nespí a rozdává příkazy i vrabcům na střeše.',
            en: '{subject} was given charge of a whole part of the house. He has not slept for three days, they say, and gives orders even to the sparrows on the roof.' }),

        // ═══ C — world, heard inside the walls ═══
        T({ id: 'C01_abbot_traveling', tier: 'C', fact: 'abbot_traveling', ttlH: 72, cooldownH: 24,
            cs: 'Otec opat je na cestách. V kapitulní síni se o něm mluví méně, než kdyby seděl v křesle, a víc se tam smějí.',
            en: 'Father Abbot is away on the road. He is talked of less in the chapter house than if he sat in his chair, and there is more laughter.' }),
        T({ id: 'C02_abbot_returned', tier: 'C', fact: 'abbot_returned', ttlH: 48, cooldownH: 24,
            cs: 'Opat se vrátil. V kapitulní síni se hned víc šeptá o tom, co se dělo, než o tom, co se bude dít.',
            en: 'The abbot is back. In the chapter house there is at once more whispering of what has happened than of what will.' }),
        T({ id: 'C03_abbot_abbey', tier: 'C', fact: 'abbot_abbey', ttlH: 72, cooldownH: 24,
            cs: 'Opat prý sedí v opatství v Olomouci. Co tam dělá, nikdo neví. Hlavně ať odtud nepřiveze nová pravidla.',
            en: 'The abbot sits at the abbey in Olomouc, they say. What he does there, nobody knows. Let him not bring home new rules, at least.' }),
        T({ id: 'C04_guilds_noticed', tier: 'C', fact: 'guilds_noticed', ttlH: 120, cooldownH: 36,
            cs: 'Z města prý přišlo, že se cechmistři zajímají o naše mlýny a pece. Jedni z nás v tom slyší pochvalu. Bratr vrátný nikoli.',
            en: 'Word came from town that the guildmasters take an interest in our mills and ovens. Some of us hear praise in it. The porter brother does not.' }),
        T({ id: 'C05_tension_high', tier: 'C', fact: 'tension_high', ttlH: 72, cooldownH: 24,
            cs: 'Na cestě od Litovle se zas ukázali jezdci bez praporce. Bránu bych zavřel dřív. Nikdo se neptá.',
            en: 'Riders without a banner have shown on the Litovel road again. I would bar the gate early. No one asks me.' }),
        T({ id: 'C06_golden_age', tier: 'C', fact: 'golden_age', ttlH: 96, cooldownH: 48,
            cs: 'Starší bratři říkají, že takový klid po cestách nepamatují. Mladší mlčí, aby to nezakřikli.',
            en: 'The elder brothers say they cannot remember such peace on the roads. The younger ones keep quiet, lest they jinx it.' }),
        T({ id: 'C09_abbot_present', tier: 'C', fact: 'abbot_present', ttlH: 72, cooldownH: 24,
            cs: 'Otec opat prý ví o každé misce v refektáři dřív než kuchař. Nikdo neví, kdo mu to šeptá.',
            en: 'Father Abbot is said to know of every bowl in the refectory before the cook does. No one knows who whispers it to him.' }),
        T({ id: 'C10_abbot_traveling_chapter', tier: 'C', fact: 'abbot_traveling', ttlH: 72, cooldownH: 24,
            cs: 'Sotva opat odjel, v kapitulní síni najednou každý ví, co by měl udělat jinak. Do jeho návratu to ovšem do jednoho zapomenou.',
            en: 'No sooner had the abbot left than everyone in the chapter house knew what he ought to have done otherwise. By his return they will all have forgotten.' }),

        // ═══ D — calendar / season / weather (always available) ═══
        T({ id: 'D01_winter_cold', tier: 'D', fact: 'season_winter', subject: 'any', cooldownH: 6,
            cs: 'V dormitoriu je takový mráz, že {subject} spí v kutně i s botami. Opat prý nic nenamítá, zeptal se jen, zda to platí i o modlitbách.',
            en: 'The dormitory is so cold that {subject} sleeps in habit and boots. The abbot raised no objection, they say, only asked if that holds for prayers too.' }),
        T({ id: 'D02_spring', tier: 'D', fact: 'season_spring', cooldownH: 6,
            cs: 'Stromy v sadu pučí. Jen žádné chvály dopředu: zítřek je k jablkům vždycky přísnější než dnešek.',
            en: 'The orchard trees are budding. No praise in advance: tomorrow is always sterner to apples than today.' }),
        T({ id: 'D03_summer', tier: 'D', fact: 'season_summer', subject: 'any', cooldownH: 6,
            cs: 'V létě je klášter nejtišší, protože se nikomu nechce mluvit. Jen {subject} pořád něco vypráví a nikdo neví komu.',
            en: 'Summer is when the monastery is quietest, for nobody wants to talk. Only {subject} keeps on telling something, and no one knows to whom.' }),
        T({ id: 'D04_autumn', tier: 'D', fact: 'season_autumn', subject: 'any', cooldownH: 6,
            cs: 'Po žních je prý ve špýcharu víc krys než zrní, říká {subject}. Kočka je jiného názoru.',
            en: 'After harvest there are more rats in the granary than grain, says {subject}. The cat is of another opinion.' }),
        T({ id: 'D05_rain', tier: 'D', fact: 'weather_rain', cooldownH: 6,
            cs: 'Déšť bubnuje na střechu kostela tak, že se kněz při mši musel opakovat. Někdo říká, že to bylo nejlepší kázání roku.',
            en: 'The rain drums so on the church roof that the priest had to repeat himself at Mass. Some say it was the best sermon of the year.' }),
        T({ id: 'D07_night', tier: 'D', fact: 'hour_night', cooldownH: 6,
            cs: 'Po kompletáři se mlčí. A přesto je v klášteře po setmění slyšet víc než přes celý den.',
            en: 'After Compline, silence. And yet more can be heard in the monastery after dark than all day long.' }),
        T({ id: 'D08_dawn', tier: 'D', fact: 'hour_dawn', subject: 'any', cooldownH: 6,
            cs: 'Matutinum je ještě za tmy a {subject} už stojí v chóru. Prý ani nespal. Nebo spal ve stoje.',
            en: 'Matins is still in the dark and {subject} is already standing in the choir. He did not sleep, they say. Or he slept standing.' }),
        T({ id: 'D09_full_moon', tier: 'D', fact: 'moon_full', cooldownH: 12,
            cs: 'Za úplňku prý bratr hospodář špatně spí a počítá hvězdy. Ráno tvrdí, že se mýlily.',
            en: 'At the full moon the steward brother sleeps badly and counts stars, they say. By morning he swears they were wrong.' }),
        T({ id: 'D10_evergreen', tier: 'D', fact: 'always', subject: 'any', cooldownH: 6, weight: 0.6,
            cs: '{subject} prý tvrdí, že nejlepší rady v klášteře se dávají zadarmo a při práci. Nejhorší u stolu, s plnou pusou.',
            en: '{subject} claims the best advice in the monastery is given free and at work. The worst, at table, with a full mouth.' }),
    ];
})();

if (typeof module !== 'undefined' && module.exports) module.exports = { GossipTemplatesDB };

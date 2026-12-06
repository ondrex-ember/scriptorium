// ═══════════════════════════════════════════════════════════════════════════
// LettersDB — obsah Porty (P1, dávka 1: L1–L6 + 2 follow-upy).
// Zdroje: exempla (Vokabulář), anály, městská kniha olomoucká. MRD: templum-reference.md
// Texty inline (title_cs/en, text_cs/en) — vzor Chronicon; engine má fallback na i18n klíče.
// expiry_days: od prvního objevení ve frontě; urgent: ⚡ badge.
// ═══════════════════════════════════════════════════════════════════════════

const LettersDB = [

  // ── L1 — Farář: o falešné zpovědi (předehra Zpovědi) ──
  {
    id: 'l1_farar_zpoved',
    sender_cs: 'Farář Havel od Panny Marie', sender_en: 'Father Havel of Our Lady',
    seal: 'village',
    title_cs: 'List faráře Havla',
    title_en: 'A Letter from Father Havel',
    text_cs: '„Ctihodný bratře, doslechl jsem, že zpovídáš. Střez se vlažnosti — u nás vyprávějí o muži, jemuž sám ďábel v kněžském rouše uložil, aby se svého hříchu už nikdy nezpovídal. Váž slova pokání, jež ukládáš. Kraj si je pamatuje déle než ty. — Farář Havel od Panny Marie"',
    text_en: '"Venerable brother, I hear you now take confessions. Beware of laxity — here they tell of a man to whom the devil himself, robed as a priest, assigned the penance of never confessing his sin again. Weigh the penances you set. The countryside remembers them longer than you do. — Father Havel of Our Lady"',
    trigger: function () {
      return typeof TemplumSystem !== 'undefined' && TemplumSystem.isUnlocked();
    },
    choices: [
      {
        label_cs: '📜 Přečíst a uložit', label_en: '📜 Read and file',
        effect: function () {
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', 1);
        },
        notify_cs: 'Farářova slova zůstala v mysli. (Ecclesia +1)',
        notify_en: 'The priest\'s words linger. (Ecclesia +1)'
      }
    ]
  },

  // ── L2 — Křivě obviněná paní Ofka (⚡ 5 dní; první dvoudílný řetěz) ──
  {
    id: 'l2_ofka',
    sender_cs: 'Písař Jindřich', sender_en: 'Henry the Scribe',
    seal: 'village',
    urgent: true,
    expiry_days: 5,
    title_cs: 'Úpěnlivá prosba písaře Jindřicha',
    title_en: 'A Desperate Plea from Henry the Scribe',
    text_cs: '„Bratře v Kristu, píši za paní Ofku z Újezda. Nalezli u ní zavražděné dítě a krvavý nůž, ona však přísahá nevinu — a já jí věřím, neboť vrah měl důvod ji zničit. Pán ji chce upálit. Přimluvíš-li se, klášter si znepřátelí pána; mlčíš-li, shoří možná nevinná. — Písař Jindřich, v spěchu"',
    text_en: '"Brother in Christ, I write for Lady Ofka of Újezd. A murdered child and a bloody knife were found by her, yet she swears innocence — and I believe her, for the murderer had cause to ruin her. The lord means to burn her. Speak for her and the monastery earns the lord\'s enmity; stay silent and an innocent may burn. — Henry the scribe, in haste"',
    trigger: function () {
      if (typeof TemplumSystem === 'undefined' || !TemplumSystem.isUnlocked()) return false;
      const rel = GameState.contactRelation || {};
      return Object.keys(rel).some(k => (rel[k] || 0) >= 25);
    },
    onExpire: function () { GameState.flags.letterOfka = 'silent'; },
    choices: [
      {
        label_cs: '⚖️ Přimluvit se za paní Ofku', label_en: '⚖️ Speak for Lady Ofka',
        effect: function () {
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) {
            PersonaSystem.addInfluence('church', 4);
            PersonaSystem.addInfluence('village', 2);
          }
          GameState.flags.letterOfka = 'spoke';
          // TODO (šlechtic-řetěz): pán z Újezda si pamatuje — budoucí nepřítel
        },
        notify_cs: 'Klášter se přimluvil za paní Ofku. Pán z Újezda mlčí — zatím.',
        notify_en: 'The monastery spoke for Lady Ofka. The lord of Újezd says nothing — for now.'
      },
      {
        label_cs: '🤐 Mlčet', label_en: '🤐 Stay silent',
        effect: function () { GameState.flags.letterOfka = 'silent'; },
        notify_cs: 'Klášter mlčel. Někdy je i mlčení rozsudkem.',
        notify_en: 'The monastery stayed silent. Sometimes silence, too, is a verdict.'
      }
    ]
  },

  // ── L2b — rozuzlení (přimluvil ses): +7 dní po L2 ──
  {
    id: 'l2b_ofka_spoke',
    sender_cs: 'Písař Jindřich', sender_en: 'Henry the Scribe',
    seal: 'village',
    title_cs: 'Zpráva z Újezda: pravda vyšla najevo',
    title_en: 'News from Újezd: The Truth Comes Out',
    text_cs: '„Bratře — paní Ofka je volná! Tvá přímluva zdržela hranici a mezitím se bratr jejího muže opil a chvástal, že nůž vedl on, aby ji zničil. Kraj ví, kdo se zastal nevinné. Pán z Újezda ovšem neodpouští těm, kdo mu zkřížili vůli. — Jindřich"',
    text_en: '"Brother — Lady Ofka is free! Your intercession stayed the pyre, and meanwhile her husband\'s brother drank and boasted that he had guided the knife to ruin her. The countryside knows who stood up for the innocent. The lord of Újezd, however, does not forgive those who cross his will. — Henry"',
    trigger: function () {
      if (GameState.flags.letterOfka !== 'spoke') return false;
      const a = (GameState.letters && GameState.letters.archive || []).find(e => e.id === 'l2_ofka');
      return !!a && (Date.now() - a.ts) >= 7 * 24 * 60 * 60 * 1000;
    },
    choices: [
      {
        label_cs: '📜 Zaplaťpánbůh', label_en: '📜 Thanks be to God',
        effect: function () {
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('village', 2);
        },
        notify_cs: 'Paní Ofka je volná. Kraj si pamatuje. (vesnice +2)',
        notify_en: 'Lady Ofka is free. The countryside remembers. (village +2)'
      }
    ]
  },

  // ── L2c — rozuzlení (mlčel jsi / prošvihl): +7 dní po L2 ──
  {
    id: 'l2c_ofka_silent',
    sender_cs: 'Písař Jindřich', sender_en: 'Henry the Scribe',
    seal: 'village',
    title_cs: 'Zpráva z Újezda: po ohni',
    title_en: 'News from Újezd: After the Fire',
    text_cs: '„Bratře — paní Ofka shořela v pátek za úsvitu. O týden později se bratr jejího muže opil a chvástal, že nůž vedl on. Teď ho pán soudí, ale mrtvé to nohy nevrátí. Kraj se ptá, kde byl hlas kláštera. Nemám, co bych dodal. — Jindřich"',
    text_en: '"Brother — Lady Ofka burned on Friday at dawn. A week later her husband\'s brother drank and boasted that he had guided the knife. Now the lord tries him, but that returns no legs to the dead. The countryside asks where the monastery\'s voice was. I have nothing to add. — Henry"',
    trigger: function () {
      if (GameState.flags.letterOfka !== 'silent') return false;
      const a = (GameState.letters && GameState.letters.archive || []).find(e => e.id === 'l2_ofka');
      return !!a && (Date.now() - a.ts) >= 7 * 24 * 60 * 60 * 1000;
    },
    choices: [
      {
        label_cs: '🕯️ Odsloužit tichou modlitbu', label_en: '🕯️ Say a quiet prayer',
        effect: function () {
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('village', -2);
        },
        notify_cs: 'Kraj nezapomíná, kdo mlčel. (vesnice −2)',
        notify_en: 'The countryside does not forget who stayed silent. (village −2)'
      }
    ]
  },

  // ── L3 — Kupec Mikuláš: ceny a rada (anály 1342) ──
  {
    id: 'l3_kupec_ceny',
    sender_cs: 'Kupec Mikuláš', sender_en: 'Nicholas the Merchant',
    seal: 'village',
    title_cs: 'List kupce Mikuláše',
    title_en: 'A Letter from Nicholas the Merchant',
    text_cs: '„Bratře celeráři, na trhu se šeptá o slabé sklizni na Hané. Pamatuj léta MCCCXLII — strych žita za kopu! Kdo měl tehdy plnou sýpku, kupoval domy. Kdo prázdnou, prodával děti do služby. Radím: kupuj zrní teď, dokud mlynář prodává lacino. — Mikuláš, kupec od Dolního rynku"',
    text_en: '"Brother cellarer, the market whispers of a weak harvest in the Haná. Recall the year 1342 — a strych of rye for a threescore of groschen! Whoever had a full granary then bought houses. Whoever had an empty one sold his children into service. My counsel: buy grain now while the miller sells cheap. — Nicholas, merchant of the Lower Square"',
    trigger: function () {
      const r = GameState.researchedTechs || [];
      return r.includes('tech_numismatica')
          && typeof RankSystem !== 'undefined' && RankSystem.getSecularRankTier && RankSystem.getSecularRankTier() >= 2;
    },
    choices: [
      { label_cs: '📜 Vzít na vědomí', label_en: '📜 Take note',
        effect: function () {},
        notify_cs: 'Kupcova rada uložena v paměti celeráře.',
        notify_en: 'The merchant\'s counsel is filed in the cellarer\'s memory.' }
    ]
  },

  // ── L4 — Vdova Kačna: vosk za duši (první dopis s přílohou) ──
  {
    id: 'l4_vdova_vosk',
    sender_cs: 'Vdova Kačna z Chválkovic', sender_en: 'Widow Kačna of Chválkovice',
    seal: 'village',
    title_cs: 'Dar vdovy Kačny',
    title_en: 'The Widow Kačna\'s Gift',
    text_cs: '„Důstojný otče, posílám po čeledínovi hroudu vosku z úlů mého nebožtíka. Ať hoří za jeho duši při mši. Víc nemám — leda modlitbu, a tu si nechávám pro sebe, odpusťte. — Vdova Kačna z Chválkovic"',
    text_en: '"Reverend father, I send by my farmhand a lump of wax from my late husband\'s hives. Let it burn for his soul at mass. I have nothing more — save a prayer, and that one I keep for myself, forgive me. — Widow Kačna of Chválkovice"',
    trigger: function () {
      return !!(GameState.templum && GameState.templum.lastMass);
    },
    choices: [
      { label_cs: '🐝 Přijmout dar (3× vosk)', label_en: '🐝 Accept the gift (3× beeswax)',
        effect: function () {
          if (typeof Game !== 'undefined' && Game.addItem) Game.addItem('beeswax', 3);
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', 1);
        },
        notify_cs: 'Vosk vdovy Kačny uložen. Bude hořet při mši. (+3 vosk, Ecclesia +1)',
        notify_en: 'Widow Kačna\'s wax is stored. It will burn at mass. (+3 beeswax, Ecclesia +1)' }
    ]
  },

  // ── L5 — Bratr Prokop z Hradiska: mlýny (předehra vodních služeb) ──
  {
    id: 'l5_hradisko_mlyny',
    sender_cs: 'Bratr Prokop z Hradiska', sender_en: 'Brother Prokop of Hradisko',
    seal: 'abbot',
    title_cs: 'List bratra Prokopa z Hradiska',
    title_en: 'A Letter from Brother Prokop of Hradisko',
    text_cs: '„Bratře, náš klášter na Hradisku drží mlýny na rameni Moravy — a věz, že kolo nemele jen mouku. Pohání pilu, stoupu na tříslo i hamr. Váš mlynář má jen jedno kolo? Pak platí vodě daň z lenosti. Přijeď se podívat, než zamrzne řeka. — Bratr Prokop, Hradisko"',
    text_en: '"Brother, our monastery at Hradisko holds mills on a branch of the Morava — and know that the wheel grinds more than flour. It drives a saw, a tanbark stamp and a hammer-mill. Your miller has but one wheel? Then he pays the water a tax of idleness. Come and see before the river freezes. — Brother Prokop, Hradisko"',
    trigger: function () {
      return ((GameState.contactRelation || {}).mlynar || 0) >= 5;
    },
    choices: [
      { label_cs: '📜 Zajímavé…', label_en: '📜 Interesting…',
        effect: function () {},
        notify_cs: 'Hradiská kola se ti otiskla do mysli. Jednou možná…',
        notify_en: 'The Hradisko wheels turn in your mind. One day, perhaps…' }
    ]
  },

  // ── L6 — Biskupská kancelář: misál (14 dní; vstup vizitačního řetězu) ──
  {
    id: 'l6_biskup_misal',
    sender_cs: 'Kancelář biskupství olomouckého', sender_en: 'Chancery of the Bishopric of Olomouc',
    seal: 'abbot',
    expiry_days: 14,
    title_cs: 'List biskupské kanceláře',
    title_en: 'A Letter from the Bishop\'s Chancery',
    text_cs: '„Bratře, Jeho Milost biskup olomoucký doslechl se o vašem skriptoriu. Táže se, zda by vaše dílna svedla opis misálu hodný katedrálního oltáře. Odpověz po tomto poslu, leč važ slova: co slíbíš, to bude čteno nahlas. — Kancelář biskupství olomouckého"',
    text_en: '"Brother, His Grace the Bishop of Olomouc has heard of your scriptorium. He asks whether your workshop could produce a missal copy worthy of the cathedral altar. Reply by this messenger, but weigh your words: what you promise will be read aloud. — Chancery of the Bishopric of Olomouc"',
    trigger: function () {
      const m = GameState.rank && GameState.rank.monastic;
      return ['frater', 'armarius', 'prior'].includes(m)
          && (GameState.researchedTechs || []).includes('tech_codex_luxury');
    },
    onExpire: function () { GameState.flags.bishopMissal = 'ignored'; },
    choices: [
      { label_cs: '📜 Přijmout zakázku', label_en: '📜 Accept the commission',
        effect: function () { GameState.flags.bishopMissal = 'accepted'; GameState.flags.bishopMissalAcceptedAt = Date.now(); },
        notify_cs: 'Slíbil jsi biskupovi misál. Kancelář odpoví — a bude to čteno nahlas. (řetěz pokračuje)',
        notify_en: 'You promised the bishop a missal. The chancery will reply — and it will be read aloud. (the chain continues)' },
      { label_cs: '🙏 Pokorně odmítnout', label_en: '🙏 Humbly decline',
        effect: function () {
          GameState.flags.bishopMissal = 'declined';
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', -1);
        },
        notify_cs: 'Odmítl jsi. Kancelář mlčí — biskupové ale nezapomínají. (Ecclesia −1)',
        notify_en: 'You declined. The chancery is silent — but bishops do not forget. (Ecclesia −1)' }
    ]
  },

  // ═══ P2: BISKUPSKÝ ŘETĚZ (pokračování L6) — flags.bishopMissal řídí větvení ═══

  // ── L7 — Zadání: podmínky misálu (accepted + 3 dny) ──
  {
    id: 'l7_biskup_zadani',
    sender_cs: 'Kancelář biskupství olomouckého', sender_en: 'Chancery of the Bishopric of Olomouc',
    seal: 'abbot',
    title_cs: 'Podmínky biskupské kanceláře',
    title_en: 'Terms from the Bishop\'s Chancery',
    text_cs: '„Bratře, Jeho Milost přijímá tvůj slib. Žádá misál v podobě luxusního kodexu — pergamen čistý, iniciály zlacené, vazba pevná. Lhůta: tři týdny ode dneška. Odměna: sto dvacet grošů z biskupské pokladny. Kancelář počítá dny pečlivěji než modlitby. — Kancelář biskupství olomouckého"',
    text_en: '"Brother, His Grace accepts your promise. He requires the missal as a luxury codex — clean parchment, gilded initials, firm binding. Term: three weeks from today. Reward: one hundred and twenty groschen from the episcopal treasury. The chancery counts days more carefully than prayers. — Chancery of the Bishopric of Olomouc"',
    trigger: function () {
      if (GameState.flags.bishopMissal !== 'accepted') return false;
      const t0 = GameState.flags.bishopMissalAcceptedAt
        || (((GameState.letters && GameState.letters.archive) || []).find(e => e.id === 'l6_biskup_misal' || e.id === 'l10_biskup_druha_sance') || {}).ts;
      return !!t0 && (Date.now() - t0) >= 3 * 24 * 60 * 60 * 1000;
    },
    commitment: {
      flagKey: 'bishopMissal',
      deadlineFlagKey: 'bishopMissalDeadline',
      activeStatuses: ['commissioned'],
      forWhom_cs: 'Biskup olomoucký', forWhom_en: 'Bishop of Olomouc',
      what_cs: 'Luxusní kodex (misál pro katedrálu)', what_en: 'Luxury codex (missal for the cathedral)',
      reward_cs: '120 grošů + Ecclesia +8', reward_en: '120 groschen + Ecclesia +8',
      risk_cs: 'Ecclesia −3 při zmeškání lhůty', risk_en: 'Ecclesia −3 if the deadline is missed',
      // zakazky-centralizace-mrd, Fáze 1 (26.7.2026) — strukturovaná pole
      // pro CommitmentsSystem.fulfill(), nahrazuje skrytý L8 dopis
      requiredItem: { id: 'luxury_codex', qty: 1 },
      reward: { grose: 120, influenceKey: 'church', influenceAmt: 8 },
      penalty: { influenceKey: 'church', influenceAmt: -3 },
      deliveredValue: 'delivered',
    },
    choices: [
      { label_cs: '📜 Přijímám podmínky', label_en: '📜 I accept the terms',
        effect: function () {
          GameState.flags.bishopMissal = 'commissioned';
          GameState.flags.bishopMissalDeadline = Date.now() + 21 * 24 * 60 * 60 * 1000;
        },
        notify_cs: 'Zakázka běží: luxusní kodex pro biskupa, 21 dní. Kancelář počítá.',
        notify_en: 'The commission runs: a luxury codex for the bishop, 21 days. The chancery is counting.' }
    ]
  },

  // ── L9 — Zmeškaná lhůta (commissioned + po deadline) ──
  {
    id: 'l9_biskup_zmeskani',
    sender_cs: 'Kancelář biskupství olomouckého', sender_en: 'Chancery of the Bishopric of Olomouc',
    seal: 'abbot',
    title_cs: 'Chladný list kanceláře',
    title_en: 'A Cold Letter from the Chancery',
    text_cs: '„Bratře, lhůta minula a misál nepřišel. Jeho Milost slova nekomentuje — pouze si je zapisuje. Katedrála si opis pořídí jinde. — Kancelář biskupství olomouckého"',
    text_en: '"Brother, the term has passed and no missal has come. His Grace makes no comment on words — he merely writes them down. The cathedral will have its copy made elsewhere. — Chancery of the Bishopric of Olomouc"',
    trigger: function () {
      return GameState.flags.bishopMissal === 'commissioned'
        && (GameState.flags.bishopMissalDeadline || 0) > 0
        && Date.now() > GameState.flags.bishopMissalDeadline;
    },
    choices: [
      { label_cs: '🕯️ Sklopit hlavu', label_en: '🕯️ Bow the head',
        effect: function () {
          GameState.flags.bishopMissal = 'failed';
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', -3);
        },
        notify_cs: 'Slib nesplněn. Kancelář mlčí, ale pamatuje. (Ecclesia −3)',
        notify_en: 'A promise unkept. The chancery is silent, but it remembers. (Ecclesia −3)' }
    ]
  },

  // ── L10 — Druhá šance (declined/ignored + 14 dní) ──
  {
    id: 'l10_biskup_druha_sance',
    sender_cs: 'Kancelář biskupství olomouckého', sender_en: 'Chancery of the Bishopric of Olomouc',
    seal: 'abbot',
    title_cs: 'Kancelář píše podruhé',
    title_en: 'The Chancery Writes a Second Time',
    text_cs: '„Bratře, Jeho Milost se táže podruhé — a biskupové se dvakrát táží zřídka. Misál pro katedrální oltář: ano, či ne? Tentokrát postačí jedno slovo. — Kancelář biskupství olomouckého"',
    text_en: '"Brother, His Grace asks a second time — and bishops seldom ask twice. The missal for the cathedral altar: yes, or no? This time a single word will suffice. — Chancery of the Bishopric of Olomouc"',
    trigger: function () {
      if (!['declined', 'ignored'].includes(GameState.flags.bishopMissal)) return false;
      const a = ((GameState.letters && GameState.letters.archive) || []).find(e => e.id === 'l6_biskup_misal');
      return !!a && (Date.now() - a.ts) >= 14 * 24 * 60 * 60 * 1000;
    },
    choices: [
      { label_cs: '📜 Ano — přijímám', label_en: '📜 Yes — I accept',
        effect: function () {
          GameState.flags.bishopMissal = 'accepted';
          GameState.flags.bishopMissalAcceptedAt = Date.now();
        },
        notify_cs: 'Slíbil jsi biskupovi misál. Podmínky přijdou po poslu.',
        notify_en: 'You promised the bishop a missal. Terms will follow by messenger.' },
      { label_cs: '🚪 Ne — podruhé a naposledy', label_en: '🚪 No — a second and final time',
        effect: function () {
          GameState.flags.bishopMissal = 'refused_final';
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', -2);
        },
        notify_cs: 'Odmítl jsi podruhé. Biskupové se dvakrát táží zřídka — a potřetí nikdy. (Ecclesia −2)',
        notify_en: 'You refused a second time. Bishops seldom ask twice — and never a third. (Ecclesia −2)' }
    ]
  },

  // ═══ VISITATIO V1: ohlašovací dopis (MRD visitatio-reference.md) ═══
  {
    id: 'l11_visitatio_ohlaseni',
    sender_cs: 'Kancelář biskupství olomouckého', sender_en: 'Chancery of the Bishopric of Olomouc',
    seal: 'abbot',
    urgent: true,
    title_cs: 'Ohlášení vizitace',
    title_en: 'Notice of Visitation',
    get text_cs() {
      const warm = GameState.flags.bishopMissal === 'delivered';
      return warm
        ? '„Bratře, Jeho Milost biskup olomoucký zamýšlí navštívit váš dům, o němž slyšel dobré — i misál na katedrálním oltáři mluví ve váš prospěch. Za sedm dní stane u vaší brány. Ať dům svědčí o svém řádu. — Kancelář biskupství olomouckého"'
        : '„Bratře, Jeho Milost biskup olomoucký navštíví váš dům za sedm dní. Kancelář nepřipomíná, co bylo — Jeho Milost si to pamatuje sama. Ať dům svědčí o svém řádu lépe než dosavadní sliby. — Kancelář biskupství olomouckého"';
    },
    get text_en() {
      const warm = GameState.flags.bishopMissal === 'delivered';
      return warm
        ? '"Brother, His Grace the Bishop of Olomouc intends to visit your house, of which he has heard good things — the missal on the cathedral altar speaks in your favour too. In seven days he will stand at your gate. Let the house bear witness to its order. — Chancery of the Bishopric of Olomouc"'
        : '"Brother, His Grace the Bishop of Olomouc will visit your house in seven days. The chancery does not recall what has passed — His Grace remembers it himself. Let the house bear witness to its order better than promises have. — Chancery of the Bishopric of Olomouc"';
    },
    trigger: function () {
      if (GameState.flags.visitatioAt) return false;
      const m = GameState.rank && GameState.rank.monastic;
      if (!['armarius', 'prior'].includes(m)) return false;
      // V3-B: GM mimořádná vizitace (Chronicon unlock_flag "visitatio_force") — přeskočí misál i odstup
      if (GameState.flags.visitatio_force === true) return true;
      if (!['delivered', 'failed', 'refused_final'].includes(GameState.flags.bishopMissal)) return false;
      // V3-A: opakování — další vizitace nejdřív 60 dní po poslední
      if (GameState.flags.visitatioDone) {
        return (Date.now() - GameState.flags.visitatioDone) >= 60 * 24 * 60 * 60 * 1000;
      }
      // první vizitace: 10 dní od uzavření misálového řetězu
      // (zakazky-centralizace-mrd, 26.7.2026: L8 zrušen, odevzdání teď jde
      // přes tlačítko v Zakázkách — bishopMissalDeliveredAt je jeho náhrada
      // za archivovaný timestamp L8 dopisu)
      if (GameState.flags.bishopMissalDeliveredAt) {
        return (Date.now() - GameState.flags.bishopMissalDeliveredAt) >= 10 * 24 * 60 * 60 * 1000;
      }
      const arch = (GameState.letters && GameState.letters.archive) || [];
      const closer = arch.filter(e => ['l9_biskup_zmeskani', 'l10_biskup_druha_sance'].includes(e.id))
                         .sort((a, b) => b.ts - a.ts)[0];
      return !!closer && (Date.now() - closer.ts) >= 10 * 24 * 60 * 60 * 1000;
    },
    choices: [
      { label_cs: '🔔 Připravíme dům', label_en: '🔔 We shall prepare the house',
        effect: function () {
          GameState.flags.visitatioAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
          if (GameState.flags.visitatio_force) GameState.flags.visitatio_force = false; // GM flag spotřebován
        },
        notify_cs: 'Vizitace za 7 dní. Kostel ať svítí, mše ať zní, zásoby ať jsou plné.',
        notify_en: 'Visitation in 7 days. Let the church be lit, the mass be sung, the stores be full.' }
    ]
  },

  // ── L12 — Opat: nabídka holubího hejna (Porta) ──
  {
    id: 'l12_opat_holubi',
    sender_cs: 'Opat', sender_en: 'The Abbot',
    seal: 'abbot',
    title_cs: 'List opatův o holubech',
    title_en: "A Letter from the Abbot on Pigeons",
    text_cs: '„Bratře, žiji daleko a na váš dům zajíždím jen na návštěvu — cesta je dlouhá a zprávy k vám dochází pozdě, nebo vůbec. Mám pro vás hejno holubů z výcviku v opatství, zvyklých na let domů. Postavíte-li jim věž, pošlu je — a od té chvíle budeme mluvit rychleji než kůň dokáže jet. — Opat"',
    text_en: '"Brother, I live far away and visit your house only occasionally — the road is long, and word reaches you late, or not at all. I have a flock of pigeons, trained at the abbey, accustomed to flying home. Build them a tower, and I shall send them — and from that day we shall speak faster than any horse can ride. — The Abbot"',
    trigger: function () {
      if (GameState.flags && GameState.flags.porta_letter_received) return false;
      // GM/CHRONICON — Ondrex ručně nastaví GameState.flags.porta_offer = true,
      // až bude chtít tenhle dopis pustit hráčům (mirror vzoru visitatio_force).
      return !!(GameState.flags && GameState.flags.porta_offer);
    },
    choices: [
      {
        label_cs: '🕊️ Rádi je přivítáme', label_en: '🕊️ We shall gladly welcome them',
        effect: function () {
          if (!GameState.flags) GameState.flags = {};
          GameState.flags.porta_letter_received = true;
        },
        notify_cs: 'Opatova nabídka zapsána. Studium Porta — Holubí pošty čeká na svou chvíli.',
        notify_en: "The Abbot's offer is noted. The study of Porta — Pigeon Post awaits its time."
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════
  // VRSTVA 1 — pojmenované dopisy (25. 7. 2026, audit + rozšíření Porty)
  // ═══════════════════════════════════════════════════════════════════════

  // ── L13 — Giacomo: zvěst o tisku (předehra Knihtisk větve) ──
  {
    id: 'l13_giacomo_tisk',
    sender_cs: 'Giacomo Foscari', sender_en: 'Giacomo Foscari',
    seal: 'scholars',
    title_cs: 'Zvěst Giacoma Foscariho o Norimberku',
    title_en: 'Giacomo Foscari\'s News from Nuremberg',
    text_cs: '„Bratře, z Norimberku doletěla zvěst k podivu: muž jménem Gutenberg prý taví olovo do liter a otiskuje z nich stránky, jednu jako druhou, rychleji než deset písařů dohromady. Kupci tomu nevěří, mniši prý ještě míň. Já vidím jen jedno — kdo bude první s tímhle uměním na Moravě, ten bude bohatý. — Giacomo Foscari“',
    text_en: '"Brother, a strange rumor has flown from Nuremberg: a man named Gutenberg is said to cast lead into letters and print pages from them, one just like another, faster than ten scribes together. The merchants do not believe it — the monks, they say, even less. I see only one thing — whoever is first with this craft in Moravia will be rich. — Giacomo Foscari"',
    trigger: function () {
      const rel = (GameState.contactRelation && GameState.contactRelation.giacomo) || 0;
      const hasTech = (GameState.researchedTechs || []).includes('tech_printing_basics');
      return rel >= 15 && !hasTech;
    },
    choices: [
      {
        label_cs: '📜 Zapamatovat si jméno Gutenberg', label_en: '📜 Remember the name Gutenberg',
        effect: function () {
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('scholars', 2);
        },
        notify_cs: 'Zvěst uložena v paměti skriptoria. Norimberk si pamatuje jméno Gutenberg. (Scholars +2)',
        notify_en: 'The rumor is filed away in the scriptorium\'s memory. Nuremberg — the name Gutenberg. (Scholars +2)'
      }
    ]
  },

  // ── L14 — Student v knihovně (Universita hák, přes Stationaria) ──
  {
    id: 'l14_student_knihovna',
    sender_cs: 'Žák Ambrož', sender_en: 'The Pupil Ambrož',
    seal: 'scholars',
    title_cs: 'Prosba žáka Ambrože',
    title_en: 'A Plea from the Pupil Ambrož',
    text_cs: '„Ctihodný bratře, Stationarius mi řekl, že vaše skriptorium občas dovolí žáku nahlédnout do svých knih, nemá-li na vlastní opis. Studuji trivium a chybí mi text, o němž mistr jen mluví, ale žádný výtisk nemá. Prosím o hodinu ve vaší knihovně — víc nežádám. — Žák Ambrož“',
    text_en: '"Venerable brother, the Stationarius told me your scriptorium sometimes allows a pupil to look into its books, if he cannot afford his own copy. I study the trivium and lack a text of which my master only speaks, having no copy himself. I ask for an hour in your library — no more. — The Pupil Ambrož"',
    trigger: function () {
      const rel = (GameState.contactRelation && GameState.contactRelation.stationarius) || 0;
      return (GameState.researchedTechs || []).includes('tech_writing_basics') && rel >= 10;
    },
    choices: [
      {
        label_cs: '📚 Pustit ho do knihovny', label_en: '📚 Let him into the library',
        effect: function () {
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('scholars', 4);
          if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('stationarius', 2);
        },
        notify_cs: 'Ambrož odešel s poznámkami a vděkem. (Scholars +4, Stationarius +2)',
        notify_en: 'Ambrož left with his notes and his thanks. (Scholars +4, Stationarius +2)'
      },
      {
        label_cs: '🚪 Odmítnout, klauzura není pro žáky', label_en: '🚪 Refuse — the cloister is not for pupils',
        effect: function () {},
        notify_cs: 'Ambrož odešel zklamaný, ale beze zloby.',
        notify_en: 'Ambrož left disappointed, but without resentment.'
      }
    ]
  },

  // ── L15 — Šlechtic: ochrana, nebo stín z Újezda (dokončuje TODO hák z L2) ──
  {
    id: 'l15_slechtic_ochrana',
    sender_cs: 'Pán z Bystřice', sender_en: 'The Lord of Bystřice',
    seal: 'noble',
    title_cs: 'Nabídka pána z Bystřice',
    title_en: 'An Offer from the Lord of Bystřice',
    text_cs: '„Ctihodný otče, doslechl jsem se, jak jste se přimluvili za paní Ofku proti vůli pána z Újezda — muže, s nímž já sám mám staré účty. Kdo zkřížil jeho cestu, má u mě otevřené dveře. Nabízím klášteru ochranu na cestách přes mé pozemky. Za to bych rád, aby se na mě u vás vzpomnělo v modlitbách. — Pán z Bystřice“',
    text_en: '"Venerable father, I have heard how you spoke for Lady Ofka against the will of the lord of Újezd — a man with whom I myself have old scores. Whoever has crossed his path has an open door with me. I offer the monastery protection on the roads through my lands. In return, I would ask to be remembered in your prayers. — The Lord of Bystřice"',
    trigger: function () {
      return GameState.flags.letterOfka === 'spoke';
    },
    choices: [
      {
        label_cs: '🛡️ Přijmout ochranu', label_en: '🛡️ Accept the protection',
        effect: function () {
          if (!GameState.flags) GameState.flags = {};
          GameState.flags.nobleProtection = 'bystrice';
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('village', 2);
        },
        notify_cs: 'Klášter přijal ochranu pána z Bystřice. Pán z Újezda o tom jistě uslyší.',
        notify_en: 'The monastery accepted the Lord of Bystřice\'s protection. The lord of Újezd will surely hear of it.'
      },
      {
        label_cs: '🙏 Zdvořile odmítnout, klášter nechce spory', label_en: '🙏 Politely decline — the monastery wants no quarrels',
        effect: function () {
          if (!GameState.flags) GameState.flags = {};
          GameState.flags.nobleProtection = 'declined';
        },
        notify_cs: 'Nabídka odmítnuta. Pán z Bystřice to přijal s pochopením — tentokrát.',
        notify_en: 'The offer is declined. The Lord of Bystřice accepted it with understanding — this time.'
      }
    ]
  },

  // ── L16 — Dominikán: zdvořilé otázky (eskalace před inq_raid) ──
  {
    id: 'l16_dominikan_otazky',
    sender_cs: 'Bratr Sever, řádu kazatelského', sender_en: 'Brother Sever, of the Order of Preachers',
    seal: 'abbot',
    title_cs: 'Zdvořilé otázky bratra Severa',
    title_en: 'Brother Sever\'s Polite Questions',
    text_cs: '„Bratře v Kristu, putuji krajem a doslechl jsem se o podivných vůních a světlech z vaší dílny po nocích. Nemyslím si nic zlého — alchymie má i své počestné meze, jak učí i Albert Veliký. Přesto se ptám, co přesně se tam vaří, prostě z bratrské zvědavosti. Odpověz mi, prosím, ať mám co psát do své zprávy. — Bratr Sever, řádu kazatelského“',
    text_en: '"Brother in Christ, I travel the countryside and have heard of strange scents and lights from your workshop at night. I think no ill of it — alchemy has its honest limits too, as even Albert the Great teaches. Yet I ask what exactly is brewed there, from simple brotherly curiosity. Answer me, please, that I may have something to write in my report. — Brother Sever, of the Order of Preachers"',
    trigger: function () {
      const heat = (GameState.secrets && GameState.secrets.inquisitionHeat) || 0;
      return heat >= 30 && heat < 80;
    },
    choices: [
      {
        label_cs: '📜 Odpovědět uklidňujícím listem', label_en: '📜 Reply with a reassuring letter',
        effect: function () {
          if (GameState.secrets) GameState.secrets.inquisitionHeat = Math.max(0, (GameState.secrets.inquisitionHeat || 0) - 8);
        },
        notify_cs: 'Bratr Sever odpověď přijal, zatím spokojen. (Podezření mírně kleslo)',
        notify_en: 'Brother Sever accepted the reply, satisfied for now. (Suspicion eased slightly)'
      },
      {
        label_cs: '🤐 Neodpovídat', label_en: '🤐 Do not reply',
        effect: function () {},
        notify_cs: 'Mlčení bratr Sever zapsal — tichá odpověď je taky odpověď.',
        notify_en: 'Brother Sever noted the silence — a quiet answer is an answer too.'
      }
    ]
  },

  // ── L17 — CHRONICON: sdílená zvěst z kraje (GM flag, mirror l12) ──
  {
    id: 'l17_chronicon_zprava',
    sender_cs: 'Posel z kraje', sender_en: 'A Messenger from the Region',
    seal: 'abbot',
    get title_cs() { return (GameState.flags && GameState.flags.porta_chronicon_title_cs) || 'Zpráva z kraje'; },
    get title_en() { return (GameState.flags && GameState.flags.porta_chronicon_title_en) || 'News from the Region'; },
    get text_cs() { return (GameState.flags && GameState.flags.porta_chronicon_text_cs) || ''; },
    get text_en() { return (GameState.flags && GameState.flags.porta_chronicon_text_en) || ''; },
    trigger: function () {
      // GM (Ondrex) nastaví přes CHRONICON unlockFlags: porta_chronicon_rumor
      // + volitelně porta_chronicon_title_cs/en, porta_chronicon_text_cs/en.
      // Bez textu se dopis nezobrazí (prázdný text_cs === falsy trigger).
      return !!(GameState.flags && GameState.flags.porta_chronicon_rumor && GameState.flags.porta_chronicon_text_cs);
    },
    choices: [
      {
        label_cs: '📜 Vzít na vědomí', label_en: '📜 Take note',
        effect: function () {},
        notify_cs: 'Zvěst z kraje uložena v kronice.',
        notify_en: 'The rumor from the region is filed in the chronicle.'
      }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════
  // VRSTVA 2 — Clientela ambientní dopisy (25. 7. 2026)
  // Jeden dopis na kontakt z ContactsDB (mimo Giacoma — ten má L13).
  // Trigger: stejný gate jako unlockTech daného kontaktu v contacts.js.
  // Efekt: SaeculumSystem.addContactRelation — žádný nový engine.
  // ═══════════════════════════════════════════════════════════════════════

  {
    id: 'l18_chirurgus',
    sender_cs: 'Chirurgus', sender_en: 'The Surgeon',
    seal: 'village',
    title_cs: 'List ranhojičův', title_en: 'A Letter from the Surgeon',
    text_cs: '„Bratře, slyšel jsem, že váš infirmář nemá dost dobrou břitvu na pouštění žilou. Mám jednu navíc, po mistru, co mě to učil. Prodám ji lacino — starý nástroj potřebuje ruku, co ho ocení, ne prach na polici. — Chirurgus“',
    text_en: '"Brother, I hear your infirmarian lacks a good enough razor for bloodletting. I have a spare, from the master who taught me. I shall sell it cheap — an old tool needs a hand that appreciates it, not dust on a shelf. — The Surgeon"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_infirmarium'); },
    choices: [
      { label_cs: '🩹 Koupit břitvu (−5 grošů)', label_en: '🩹 Buy the razor (−5 groschen)',
        effect: function () {
          if (typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) CellariumSystem.addGrose(-5, { title: 'Břitva', source: 'Chirurgus', source_en: 'Surgeon' });
          if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('chirurgus', 3);
          if (typeof Game !== 'undefined' && Game.addItem) Game.addItem('britva_chirurgus', 1);
        },
        notify_cs: 'Břitva koupena. (−5 grošů, Chirurgus +3, 🪒 Břitva ranhojiče)', notify_en: 'The razor is bought. (−5 groschen, Surgeon +3, 🪒 The Surgeon\'s Razor)' },
      { label_cs: '🙏 Poděkovat, ale odmítnout', label_en: '🙏 Thank him, but decline',
        effect: function () {}, notify_cs: 'Chirurgus pokrčil rameny.', notify_en: 'The surgeon shrugged.' }
    ]
  },
  {
    id: 'l19_syrar',
    sender_cs: 'Sýrař', sender_en: 'The Cheesemaker',
    seal: 'village',
    title_cs: 'List sýrařův o formě', title_en: 'The Cheesemaker\'s Letter about a Mould',
    text_cs: '„Bratře, moje sýrařská forma popraskala po letech služby. Slyšel jsem, že váš klášter má proutěné koše, co by se hodily jako náhrada. Vyměním za ně dobrý kus zrajícího sýra — poctivý obchod, řekl bych. — Sýrař“',
    text_en: '"Brother, my cheese mould has cracked after years of service. I hear your monastery has wicker baskets that would serve as a replacement. I shall trade a fine piece of aging cheese for one — an honest exchange, I\'d say. — The Cheesemaker"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_caseus'); },
    choices: [
      { label_cs: '🧀 Vyměnit proutí za sýr (−1 proutí, +2 sýr)', label_en: '🧀 Trade wicker for cheese (−1 wicker, +2 cheese)',
        canAfford: function () { return (GameState.inventory['wicker'] || 0) >= 1; },
        effect: function () {
          if (typeof Game !== 'undefined' && Game.removeItem) Game.removeItem('wicker', 1);
          if (typeof Game !== 'undefined' && Game.addItem) Game.addItem('cheese', 2);
          if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('syrar', 3);
        },
        notify_cs: 'Výměna proběhla ke spokojenosti obou. (−1 proutí, +2 sýr, Sýrař +3)', notify_en: 'The trade pleased both sides. (−1 wicker, +2 cheese, Cheesemaker +3)' }
    ]
  },
  {
    id: 'l20_mlynar',
    sender_cs: 'Mlynář', sender_en: 'The Miller',
    seal: 'village',
    title_cs: 'List mlynářův na uvítanou', title_en: 'The Miller\'s Letter of Welcome',
    text_cs: '„Bratře celeráři, mlýn stojí, jak stál za mého otce, a mele pro každého, kdo platí poctivě. Slyšel jsem, že klášter začal počítat groše pečlivěji. Přijďte se podívat — první pytel semele zdarma, ať víte, komu svěřujete obilí. — Mlynář“',
    text_en: '"Brother cellarer, the mill stands as it stood in my father\'s day, and grinds for whoever pays honestly. I hear the monastery has taken to counting its groschen more carefully. Come and see — the first sack ground free, that you may know to whom you entrust your grain. — The Miller"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_numismatica'); },
    choices: [
      { label_cs: '🌾 Přijmout pozvání', label_en: '🌾 Accept the invitation',
        effect: function () { if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('mlynar', 3); },
        notify_cs: 'Návštěva mlýna se vydařila. (Mlynář +3)', notify_en: 'The visit to the mill went well. (Miller +3)' }
    ]
  },
  {
    id: 'l21_vinar',
    sender_cs: 'Vinař', sender_en: 'The Winemaker',
    seal: 'village',
    title_cs: 'List vinařův o mešním víně', title_en: 'The Winemaker\'s Letter about Mass Wine',
    text_cs: '„Ctihodný otče, dodávám mešní víno i biskupství, ale klášter by mě mrzel jako zákazník, kterého bych ztratil. Nabízím vám první sud z letošní sklizně, dřív než ho ochutná katedrála. — Vinař z jižních strání“',
    text_en: '"Reverend father, I supply mass wine to the bishopric too, but I should be sorry to lose the monastery as a customer. I offer you the first barrel of this year\'s harvest, before the cathedral tastes it. — The Winemaker of the Southern Slopes"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_vinifikace'); },
    choices: [
      { label_cs: '🍷 Přijmout nabídku', label_en: '🍷 Accept the offer',
        effect: function () {
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', 1);
          if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('vinar', 3);
        },
        notify_cs: 'Sud přijat. (Vinař +3, Ecclesia +1)', notify_en: 'The barrel is accepted. (Winemaker +3, Ecclesia +1)' }
    ]
  },
  {
    id: 'l22_kovar',
    sender_cs: 'Kovář', sender_en: 'The Blacksmith',
    seal: 'village',
    title_cs: 'List kovářův o výhni', title_en: 'The Blacksmith\'s Letter about the Forge',
    text_cs: '„Bratře, výheň mi žere víc uhlí, než by měla — komín táhne špatně. Než ho spravím, budu mít méně času na drobné zakázky. Kdo přijde první s rudou, toho vyřídím první. — Kovář“',
    text_en: '"Brother, the forge eats more coal than it should — the chimney draws poorly. Until I mend it, I shall have less time for small commissions. Whoever brings ore first, I shall serve first. — The Blacksmith"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_kovarina'); },
    choices: [
      { label_cs: '🔨 Poslat rudu přednostně (−4 iron_ore)', label_en: '🔨 Send ore first (−4 iron ore)',
        effect: function () {
          if (typeof Game !== 'undefined' && Game.removeItem) Game.removeItem('iron_ore', 4);
          if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('kovar', 3);
        },
        notify_cs: 'Ruda odeslána. Kovář si klášter zapamatuje. (Kovář +3)', notify_en: 'The ore is sent. The smith will remember the monastery. (Blacksmith +3)' },
      { label_cs: '⏳ Počkat, až komín spraví', label_en: '⏳ Wait until the chimney is mended',
        effect: function () {}, notify_cs: 'Kovář přikývl, žádná újma.', notify_en: 'The smith nodded — no harm done.' }
    ]
  },
  {
    id: 'l23_tkadlec',
    sender_cs: 'Tkadlec', sender_en: 'The Weaver',
    seal: 'village',
    title_cs: 'List tkadlecův o rouchu', title_en: 'The Weaver\'s Letter about a Vestment',
    text_cs: '„Bratře, utkal jsem plátno, které by slušelo oltáři víc než pytlovině, na niž jsem zvyklý. Kdyby měl kostel zájem o nové roucho, rád bych tkal pro dům, který svou práci ocení, ne jen zaplatí. — Tkadlec z podhradí“',
    text_en: '"Brother, I have woven cloth that would suit an altar better than the sackcloth I am used to. If the church has interest in a new vestment, I would gladly weave for a house that appreciates the work, not merely pays for it. — The Weaver from below the Castle"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_de_re_rustica'); },
    choices: [
      { label_cs: '🧵 Objednat roucho (−10 grošů)', label_en: '🧵 Order the vestment (−10 groschen)',
        effect: function () {
          if (typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) CellariumSystem.addGrose(-10, { title: 'Roucho', source: 'Tkadlec', source_en: 'Weaver' });
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', 2);
          if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('tkadlec', 3);
          if (typeof Game !== 'undefined' && Game.addItem) Game.addItem('roucho_zelene', 1);
        },
        notify_cs: 'Roucho objednáno. (−10 grošů, Ecclesia +2, Tkadlec +3, 🟢 Roucho — zelené)', notify_en: 'The vestment is ordered. (−10 groschen, Ecclesia +2, Weaver +3, 🟢 Vestment — Green)' }
    ]
  },
  {
    id: 'l24_voskar',
    sender_cs: 'Voskař', sender_en: 'The Wax Chandler',
    seal: 'church',
    title_cs: 'List voskařův na uvítanou', title_en: 'The Wax Chandler\'s Letter of Welcome',
    text_cs: '„Bratře, slyšel jsem, že klášter už zapaluje svíce vlastní výroby. Přesto — u kostela vždycky uvítám dalšího odběratele vosku, i kdyby jen jako pojistku pro léta, kdy vlastní úly zklamou. — Voskař u kostela“',
    text_en: '"Brother, I hear the monastery already lights candles of its own making. Still — by the church I always welcome another taker of wax, if only as insurance for years when your own hives disappoint. — The Wax Chandler by the Church"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_candle'); },
    choices: [
      { label_cs: '🕯️ Odpovědět přátelsky', label_en: '🕯️ Reply in friendship',
        effect: function () { if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('voskar', 2); },
        notify_cs: 'Voskař potěšen odpovědí. (Voskař +2)', notify_en: 'The chandler is pleased by the reply. (Wax Chandler +2)' }
    ]
  },
  {
    id: 'l25_lovec',
    sender_cs: 'Lovec', sender_en: 'The Hunter',
    seal: 'village',
    title_cs: 'List lovcův o stopách', title_en: 'The Hunter\'s Letter about Tracks',
    text_cs: '„Bratře, v lese za mokřady jsem viděl stopy zvěře, jakou jsem tam léta nezahlédl. Bude-li klášter chtít maso na hostinu, vím, kde hledat — jen ať vím dřív, kdy hostina bude, zvěř nečeká na pozvánky. — Lovec“',
    text_en: '"Brother, in the forest beyond the wetlands I saw tracks of game I have not seen there in years. Should the monastery want meat for a feast, I know where to look — only let me know beforehand when the feast shall be, for game does not wait on invitations. — The Hunter"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_de_animalibus'); },
    choices: [
      { label_cs: '🏹 Objednat maso předem', label_en: '🏹 Order meat in advance',
        effect: function () { if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('lovec', 3); },
        notify_cs: 'Lovec si poznamenal objednávku. (Lovec +3)', notify_en: 'The hunter noted the order. (Hunter +3)' }
    ]
  },
  {
    id: 'l26_sklar',
    sender_cs: 'Sklář', sender_en: 'The Glassmaker',
    seal: 'scholars',
    title_cs: 'List sklářův o benátských zrcadlech', title_en: 'The Glassmaker\'s Letter about Venetian Mirrors',
    text_cs: '„Bratře, závidím Benátčanům jejich zrcadla, ale co umím, umím poctivě — křivule a alembiky, co nepraskají při prvním ohřevu. Kdyby skriptorium potřebovalo sklo pro laboratoř, dejte vědět, dřív než pec vychladne na zimu. — Sklář z hutě v lesích“',
    text_en: '"Brother, I envy the Venetians their mirrors, but what I know, I know honestly — retorts and alembics that do not crack at first heating. Should the scriptorium need glass for its laboratory, let me know before the furnace cools for winter. — The Glassmaker from the Forest Works"',
    trigger: function () {
      return (GameState.researchedTechs || []).includes('tech_czech_glass')
          && (GameState.library && GameState.library.readBooks || []).includes('book_czech_glass');
    },
    choices: [
      { label_cs: '🔮 Odpovědět se zájmem', label_en: '🔮 Reply with interest',
        effect: function () { if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('sklar', 3); },
        notify_cs: 'Sklář potěšen zájmem skriptoria. (Sklář +3)', notify_en: 'The glassmaker is pleased by the scriptorium\'s interest. (Glassmaker +3)' }
    ]
  },
  {
    id: 'l27_kamenik',
    sender_cs: 'Kameník', sender_en: 'The Stonemason',
    seal: 'village',
    title_cs: 'List kameníkův od lomu', title_en: 'The Stonemason\'s Letter from the Quarry',
    text_cs: '„Bratře, lom mi dal pěkný kus kamene, rovný a bez puklin — škoda by bylo dát ho na obyčejnou zeď. Kdyby kostel potřeboval něco důstojnějšího, nahrobek nebo chrlič, mám na to ruce i kámen zrovna teď. — Kameník od lomu“',
    text_en: '"Brother, the quarry has given me a fine block of stone, straight and without cracks — a shame to put it in an ordinary wall. Should the church need something more dignified, a gravestone or a gargoyle, I have both the hands and the stone for it right now. — The Stonemason from the Quarry"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_carpentaria'); },
    choices: [
      { label_cs: '🪨 Odpovědět se zájmem', label_en: '🪨 Reply with interest',
        effect: function () { if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('kamenik', 3); },
        notify_cs: 'Kameník si poznamenal zájem kláštera. (Kameník +3)', notify_en: 'The stonemason noted the monastery\'s interest. (Stonemason +3)' }
    ]
  },
  {
    id: 'l28_rybar',
    sender_cs: 'Rybář', sender_en: 'The Fisherman',
    seal: 'village',
    title_cs: 'List rybářův o úhořích', title_en: 'The Fisherman\'s Letter about Eels',
    text_cs: '„Bratře, síť mi dnes přinesla víc úhořů, než unesu domů. Ve vašem rybníce prý úhoře nechováte — škoda, na postní den nemá ryba lepšího souseda na talíři. První nabídka patří vám, než je odnesu na trh. — Rybář od říčky“',
    text_en: '"Brother, my net brought in more eels today than I can carry home. Your pond, I hear, keeps none — a pity, for on a fasting day no fish has a better companion on the plate. The first offer is yours, before I carry them to market. — The Fisherman by the Stream"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_piscina_administratio'); },
    choices: [
      { label_cs: '🎣 Koupit úhoře (−9 grošů, +3 uhor)', label_en: '🎣 Buy the eels (−9 groschen, +3 eel)',
        effect: function () {
          if (typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) CellariumSystem.addGrose(-9, { title: 'Úhoři', source: 'Rybář', source_en: 'Fisherman' });
          if (typeof Game !== 'undefined' && Game.addItem) Game.addItem('uhor', 3);
          if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('rybar', 2);
        },
        notify_cs: 'Úhoři koupeni. (−9 grošů, +3 úhoř, Rybář +2)', notify_en: 'The eels are bought. (−9 groschen, +3 eel, Fisherman +2)' }
    ]
  },
  {
    id: 'l29_stationarius',
    sender_cs: 'Stationarius', sender_en: 'The Stationarius',
    seal: 'scholars',
    title_cs: 'List stationaria o pecii', title_en: 'The Stationarius\'s Letter about the Pecia',
    text_cs: '„Bratře, po jarním knižním veletrhu mi zbylo pár složek (pecií) z rozpůjčeného exempláře — žáci si je opsali a vrátili. Prodám je lacino tomu, kdo o ně požádá první. Skriptorium jistě ví, k čemu jsou dobré. — Stationarius“',
    text_en: '"Brother, after the spring book fair I have a few peciae left from a rented-out exemplar — the students copied them and returned them. I shall sell them cheap to whoever asks first. The scriptorium surely knows their worth. — The Stationarius"',
    trigger: function () { return (GameState.researchedTechs || []).includes('tech_writing_basics'); },
    choices: [
      { label_cs: '📚 Koupit pecie (−7 grošů)', label_en: '📚 Buy the peciae (−7 groschen)',
        effect: function () {
          if (typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) CellariumSystem.addGrose(-7, { title: 'Pecie', source: 'Stationarius', source_en: 'Stationarius' });
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('scholars', 2);
          if (typeof SaeculumSystem !== 'undefined' && SaeculumSystem.addContactRelation) SaeculumSystem.addContactRelation('stationarius', 3);
        },
        notify_cs: 'Pecie koupeny. (−7 grošů, Scholars +2, Stationarius +3)', notify_en: 'The peciae are bought. (−7 groschen, Scholars +2, Stationarius +3)' }
    ]
  },

  {
    id: 'l30_zatoulana_krava',
    sender_cs: 'Ze vsi', sender_en: 'From the Village',
    seal: 'village',
    title_cs: 'Zpráva o zatoulané krávě', title_en: 'News of a Stray Cow',
    text_cs: '„Bratře, po mezích u lesa běhá kráva bez pána — nikdo se k ní nehlásí, nikdo ji nekrmí. Konvrši ji viděli dvakrát, ale je plachá. Jestli ji chce klášter, ať si pro ni pošle, než ji dostane vlk. — Ze vsi“',
    text_en: '\"Brother, a cow with no owner has been wandering the meadows by the forest — no one claims her, no one feeds her. The lay brothers have seen her twice, but she is skittish. If the monastery wants her, send for her before the wolf does. — From the village\"',
    trigger: function () {
      return (GameState.researchedTechs || []).includes('tech_armentum')
        && !(GameState.strayCow && GameState.strayCow.resolved);
    },
    choices: [
      { label_cs: '🏠 Umístit (do inventáře, potřebuje chlév)', label_en: '🏠 Take her in (to inventory, needs a byre)',
        effect: function () { FarmyardSystem._strayCowResolve('place'); },
        notify_cs: 'Kráva čeká v inventáři na chlév.', notify_en: 'The cow waits in the inventory for a byre.' },
      { label_cs: '🔪 Utratit — je zmožená', label_en: '🔪 Put her down — she is too weak',
        effect: function () { FarmyardSystem._strayCowResolve('slaughter'); },
        notify_cs: 'Utracena. Maso a kůže do spižírny.', notify_en: 'Put down. Meat and hide go to the larder.' },
      { label_cs: '💰 Prodat pryč (50g)', label_en: '💰 Sell her off (50g)',
        effect: function () { FarmyardSystem._strayCowResolve('sell'); },
        notify_cs: 'Prodána za 50 grošů.', notify_en: 'Sold for 50 groschen.' }
    ]
  },

  // ═══ ZAKÁZKY — Kategorie D: církevní postava mimo biskupa ═══
  // zakazky-rozsireni-ctyri-kategorie-mrd.md §5. Jen Přijmout (žádné
  // Odmítnout — mirror biskupský vzor, viz MRD §7).

  // ── D1 — Opat kláštera v Rajhradě: opis kodexu pro bratrskou knihovnu ──
  {
    id: 'd1_opat_exemplar',
    sender_cs: 'Opat kláštera v Rajhradě', sender_en: 'Abbot of Rajhrad Abbey',
    seal: 'scholars',
    title_cs: 'Prosba bratrského domu',
    title_en: 'A Plea from a Brother House',
    text_cs: '„Ctihodný bratře, dozvěděli jsme se o pilnosti vašeho skriptoria. Náš dům postrádá jistý spis, jejž prý chováte. Prosíme o opis k rozšíření naší knihovny — výměnou nabízíme totéž, přijde-li kdy potřeba. Mezi domy řádu budiž vědění sdíleno, ne žárlivě střeženo. — Opat kláštera v Rajhradě\"',
    text_en: '\"Venerable brother, we have heard of your scriptorium\'s diligence. Our house lacks a certain work said to be in your keeping. We ask for a copy to enrich our library — in exchange we offer the same, should the need ever arise. Between houses of the order, let knowledge be shared, not jealously guarded. — Abbot of Rajhrad Abbey\"',
    trigger: function () {
      const m = GameState.rank && GameState.rank.monastic;
      return ['frater', 'armarius', 'prior'].includes(m)
        && (GameState.researchedTechs || []).includes('tech_studovna')
        && !GameState.flags.opatExemplar;
    },
    commitment: {
      flagKey: 'opatExemplar',
      deadlineFlagKey: 'opatExemplarDeadline',
      activeStatuses: ['commissioned'],
      forWhom_cs: 'Opat kláštera v Rajhradě', forWhom_en: 'Abbot of Rajhrad Abbey',
      what_cs: 'Opis kodexu pro klášterní knihovnu', what_en: 'A codex copy for the abbey library',
      reward_cs: '60 grošů + Učenci +6 + Církevní pověst +2', reward_en: '60 groschen + Scholars +6 + Clergy reputation +2',
      risk_cs: 'Učenci −4 při zmeškání lhůty', risk_en: 'Scholars −4 if the deadline is missed',
      requiredItem: { id: 'common_codex', qty: 1 },
      reward: { grose: 60, influenceKey: 'scholars', influenceAmt: 6, reputationKey: 'cirkev', reputationAmt: 2 },
      penalty: { influenceKey: 'scholars', influenceAmt: -4 },
      deliveredValue: 'delivered',
    },
    choices: [
      { label_cs: '📜 Přijímám prosbu', label_en: '📜 I accept the request',
        effect: function () {
          GameState.flags.opatExemplar = 'commissioned';
          GameState.flags.opatExemplarDeadline = Date.now() + 21 * 24 * 60 * 60 * 1000;
        },
        notify_cs: 'Zakázka běží: opis kodexu pro Rajhrad, 21 dní.',
        notify_en: 'The commission runs: a codex copy for Rajhrad, 21 days.' }
    ]
  },

  // ── D1b — Zmeškaná lhůta (opatExemplar: commissioned + po deadline) ──
  {
    id: 'd1b_opat_zmeskani',
    sender_cs: 'Opat kláštera v Rajhradě', sender_en: 'Abbot of Rajhrad Abbey',
    seal: 'scholars',
    title_cs: 'Zklamaná odpověď',
    title_en: 'A Disappointed Reply',
    text_cs: '„Bratře, čekali jsme. Kodex nepřišel. Snad jindy — bratrská trpělivost má i své meze. — Opat kláštera v Rajhradě\"',
    text_en: '\"Brother, we waited. The codex did not come. Perhaps another time — even brotherly patience has its limits. — Abbot of Rajhrad Abbey\"',
    trigger: function () {
      return GameState.flags.opatExemplar === 'commissioned'
        && (GameState.flags.opatExemplarDeadline || 0) > 0
        && Date.now() > GameState.flags.opatExemplarDeadline;
    },
    choices: [
      { label_cs: '🕯️ Sklopit hlavu', label_en: '🕯️ Bow the head',
        effect: function () {
          GameState.flags.opatExemplar = 'failed';
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('scholars', -4);
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addReputation) PersonaSystem.addReputation('cirkev', -1);
        },
        notify_cs: 'Slib nesplněn. (Učenci −4, Církevní pověst −1)',
        notify_en: 'A promise unkept. (Scholars −4, Clergy reputation −1)' }
    ]
  },

  // ── L31 — Opat: chmelová sáď z Olomouce (hop-rhizome-sourcing-mrd, 6.12.2026) ──
  // Dar čtyř prověřených oddenků na jaře; na oplátku po první sklizni chmel NEBO pivo (dvě alternativní podmínky).
  // Lhůta (60 dní) začíná první sklizní chmele — viz GardenSystem._hopDebtStart.
  {
    id: 'l31_opat_chmelova_sad',
    sender_cs: 'Opat', sender_en: 'The Abbot',
    seal: 'abbot',
    title_cs: 'List opatův o chmelové sádi',
    title_en: 'A Letter from the Abbot on Hop Cuttings',
    text_cs: '„Bratře, slyšel jsem o tvé chmelnici. Sáď se neřeže v zimě, ale na jaře, až se kořen probudí. V Olomouci má naši chmelnici na starosti bratr Řehoř a po řezu mu vždy zbude víc, než potřebuje. Pošlu ti čtyři oddenky zabalené ve vlhkém mechu, z keřů, o nichž víme, že nesou plod. Dům, který přijal, má také vracet: až budeš chmel poprvé sklízet, pošli do Olomouce tři míry chmele, nebo sud svého piva — do šedesáti dnů po první sklizni. Nesplněný dluh se pamatuje. — Bernard“',
    text_en: '"Brother, I have heard of your hop yard. Cuttings are not cut in winter but in spring, when the root wakes. In Olomouc Brother Řehoř keeps our hop yard, and after the cut there is always more than he needs. I shall send you four rhizomes wrapped in damp moss, from bushes we know bear cones. A house that has received should also give back: when you first harvest hops, send to Olomouc three measures of hops, or a cask of your ale — within sixty days of the first harvest. An unpaid debt is remembered. — Bernard"',
    trigger: function () {
      const f = GameState.flags || {};
      if (f.hopSadDebt) return false; // already answered
      const pet = GameState.abbotPetition && GameState.abbotPetition.chmelnice;
      if (!(pet && pet.status === 'approved')) return false;
      const m = new Date().getMonth() + 1;
      const released = !!(GameState.letters && GameState.letters.firstSeen && GameState.letters.firstSeen['l31_opat_chmelova_sad']);
      return (m >= 3 && m <= 4) || released; // a released letter stays until it is answered
    },
    commitment: {
      flagKey: 'hopSadDebt',
      deadlineFlagKey: 'hopSadDebtDeadline',
      activeStatuses: ['promised', 'commissioned'],
      forWhom_cs: 'Opat (Olomouc)', forWhom_en: 'The Abbot (Olomouc)',
      what_cs: 'Odvod za chmelovou sáď po první sklizni', what_en: 'Return for the hop cuttings after the first harvest',
      noDeadline_cs: 'Lhůta začne první sklizní chmele', noDeadline_en: 'The deadline starts with the first hop harvest',
      reward_cs: 'Ecclesia +2', reward_en: 'Ecclesia +2',
      risk_cs: 'Ecclesia −2 a Církevní pověst −1 při zmeškání lhůty', risk_en: 'Ecclesia −2 and Clergy reputation −1 if the deadline is missed',
      alternatives: [
        { id: 'hops', qty: 3, label_cs: 'Chmel', label_en: 'Hops' },
        { id: 'prima_cervisia', qty: 6, label_cs: 'Sud piva', label_en: 'A cask of ale' }
      ],
      reward: { influenceKey: 'church', influenceAmt: 2 },
      penalty: { influenceKey: 'church', influenceAmt: -2 },
      deliveredValue: 'delivered',
    },
    choices: [
      { label_cs: '🌱 Přijmout sáď i závazek', label_en: '🌱 Accept the cuttings and the debt',
        effect: function () {
          if (!GameState.flags) GameState.flags = {};
          GameState.flags.hopSadDebt = 'promised';
          if (typeof Game !== 'undefined' && Game.addItem) Game.addItem('hop_rhizome', 4);
          if (typeof Game !== 'undefined' && Game.addKronikaEntry) Game.addKronikaEntry('important',
            '🌱 Z Olomouce dorazily čtyři oddenky chmele. Za ně se po první sklizni dluží tři míry chmele, nebo sud piva.',
            '🌱 Four hop rhizomes arrived from Olomouc. After the first harvest, three measures of hops or a cask of ale are owed for them.',
            '🌱 Quattuor rhizomata lupuli Olomucio advenerunt.');
        },
        notify_cs: 'Čtyři oddenky v inventáři: zasaď je v březnu–dubnu. Po první sklizni odevzdej tři míry chmele, nebo sud piva (šest piv), v záložce Zakázky. Lhůta: 60 dní od první sklizně.',
        notify_en: 'Four rhizomes in your inventory: plant them in March–April. After the first harvest, deliver three measures of hops or a cask of ale (six ales) in the Commissions tab. Deadline: 60 days from the first harvest.' },
      { label_cs: '🙏 S díky odmítnout', label_en: '🙏 Decline with thanks',
        effect: function () {
          if (!GameState.flags) GameState.flags = {};
          GameState.flags.hopSadDebt = 'declined';
        },
        notify_cs: 'Opat chápe. Oddenky si obstaráš jinak: z Trhu, z lužního lesa, nebo vlastním řezem.',
        notify_en: 'The Abbot understands. You will find rhizomes elsewhere: the market, the floodplain wood, or your own cuttings.' }
    ]
  },

  // ── L31b — Zmeškaná lhůta (hopSadDebt: commissioned + po deadline) ──
  {
    id: 'l31b_opat_sad_zmeskani',
    sender_cs: 'Opat', sender_en: 'The Abbot',
    seal: 'abbot',
    title_cs: 'List opatův o nesplněném dluhu',
    title_en: 'A Letter from the Abbot on an Unpaid Debt',
    text_cs: '„Bratře, v Olomouci jsme čekali. Chmel ani pivo nedošlo. Sáď jsem ti dal ochotně, příště budu rozvážnější. — Bernard“',
    text_en: '"Brother, we waited in Olomouc. Neither hops nor ale arrived. I gave you the cuttings gladly; next time I shall be more careful. — Bernard"',
    trigger: function () {
      const f = GameState.flags || {};
      return f.hopSadDebt === 'commissioned' && (f.hopSadDebtDeadline || 0) > 0 && Date.now() > f.hopSadDebtDeadline;
    },
    choices: [
      { label_cs: '🕯️ Sklopit hlavu', label_en: '🕯️ Bow the head',
        effect: function () {
          GameState.flags.hopSadDebt = 'failed';
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', -2);
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addReputation) PersonaSystem.addReputation('cirkev', -1);
        },
        notify_cs: 'Dluh nesplněn. (Ecclesia −2, Církevní pověst −1)',
        notify_en: 'The debt went unpaid. (Ecclesia −2, Clergy reputation −1)' }
    ]
  },

  // ── D2 — Farář ze sousední vsi: kancionál pro chudou farnost ──
  {
    id: 'd2_farar_kancional',
    sender_cs: 'Farář ze sousední vsi', sender_en: 'The Priest of the Neighbouring Village',
    seal: 'church',
    title_cs: 'Prosba chudé fary',
    title_en: 'A Plea from a Poor Parish',
    text_cs: '„Ctihodný bratře, naše fara nemá než jeden ošlapaný kancionál a ten už sotva drží hřbet. Prosíme skriptorium o nový opis — ne pro slávu, jen aby lid měl podle čeho zpívat. Farnost je chudá, víc než pár grošů nabídnout nemůže, ale modlitby za vaši dílnu budou upřímné. — Farář ze sousední vsi\"',
    text_en: '\"Venerable brother, our parish has but one worn hymnal, and its spine barely holds. We ask the scriptorium for a fresh copy — not for glory, only so the people may have words to sing by. The parish is poor and can offer little beyond a few groschen, but the prayers for your workshop will be sincere. — The Priest of the Neighbouring Village\"',
    trigger: function () {
      const m = GameState.rank && GameState.rank.monastic;
      return ['frater', 'armarius', 'prior'].includes(m)
        && typeof TemplumSystem !== 'undefined' && TemplumSystem.isUnlocked()
        && !GameState.flags.fararKancional;
    },
    commitment: {
      flagKey: 'fararKancional',
      deadlineFlagKey: 'fararKancionalDeadline',
      activeStatuses: ['commissioned'],
      forWhom_cs: 'Farář ze sousední vsi', forWhom_en: 'The Priest of the Neighbouring Village',
      what_cs: 'Kancionál pro chudou farnost', what_en: 'A hymnal for a poor parish',
      reward_cs: '25 grošů + Ecclesia +4 + Církevní pověst +2', reward_en: '25 groschen + Ecclesia +4 + Clergy reputation +2',
      risk_cs: 'Ecclesia −2 při zmeškání lhůty', risk_en: 'Ecclesia −2 if the deadline is missed',
      requiredItem: { id: 'common_codex', qty: 1 },
      reward: { grose: 25, influenceKey: 'church', influenceAmt: 4, reputationKey: 'cirkev', reputationAmt: 2 },
      penalty: { influenceKey: 'church', influenceAmt: -2 },
      deliveredValue: 'delivered',
    },
    choices: [
      { label_cs: '📜 Přijímám prosbu', label_en: '📜 I accept the request',
        effect: function () {
          GameState.flags.fararKancional = 'commissioned';
          GameState.flags.fararKancionalDeadline = Date.now() + 14 * 24 * 60 * 60 * 1000;
        },
        notify_cs: 'Zakázka běží: kancionál pro faru, 14 dní.',
        notify_en: 'The commission runs: a hymnal for the parish, 14 days.' }
    ]
  },

  // ── D2b — Zmeškaná lhůta (fararKancional: commissioned + po deadline) ──
  {
    id: 'd2b_farar_zmeskani',
    sender_cs: 'Farář ze sousední vsi', sender_en: 'The Priest of the Neighbouring Village',
    seal: 'church',
    title_cs: 'Tichý povzdech fary',
    title_en: 'A Quiet Sigh from the Parish',
    text_cs: '„Bratře, kancionál nepřišel. Lid zpívá dál, jak umí, ze staré ošoupané knihy. Bůh odpouští — fara si to jen tiše pamatuje. — Farář ze sousední vsi\"',
    text_en: '\"Brother, the hymnal did not come. The people still sing as best they can, from the old worn book. God forgives — the parish only quietly remembers. — The Priest of the Neighbouring Village\"',
    trigger: function () {
      return GameState.flags.fararKancional === 'commissioned'
        && (GameState.flags.fararKancionalDeadline || 0) > 0
        && Date.now() > GameState.flags.fararKancionalDeadline;
    },
    choices: [
      { label_cs: '🕯️ Sklopit hlavu', label_en: '🕯️ Bow the head',
        effect: function () {
          GameState.flags.fararKancional = 'failed';
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) PersonaSystem.addInfluence('church', -2);
          if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addReputation) PersonaSystem.addReputation('lidovost', -1);
        },
        notify_cs: 'Slib nesplněn. (Ecclesia −2, Lid (Pověst) −1)',
        notify_en: 'A promise unkept. (Ecclesia −2, Common folk reputation −1)' }
    ]
  },

  // ═══════════════════════════════════════════════════════════════════════
  // KATEGORIE C — kacířská/hříšná zakázka (13. 8. 2026)
  // Zvyšuje GameState.secrets.inquisitionHeat přímo v effect (mirror l16).
  // Historicky zakotveno k roku 1465 — MRD: zakazky-rozsireni-ctyri-kategorie-mrd.md §4
  // ═══════════════════════════════════════════════════════════════════════

  // ── H1 — Neznámý sympatizant: opis kompaktátního spisu ──
  {
    id: 'h1_sympatizant_kompaktata',
    sender_cs: 'Neznámý sympatizant', sender_en: 'An Unknown Sympathizer',
    seal: 'village',
    title_cs: 'Tichá prosba neznámého', title_en: 'A Quiet Plea from a Stranger',
    text_cs: '„Bratře, slyšel jsem o zručnosti tvého pera i o mlčenlivosti tvého srdce. Papež Pavel II. povolal našeho krále před svůj tribunál do Říma — lhůta plyne a mnozí se ptají, komu vlastně náleží pravda basilejských kompaktát. Potřebuji tichý opis starého spisu, jenž je hájí, pro vlastní potřebu, ne pro rozruch. Zaplatím dobře a jméno tvé nikdo nezná. Važ ale dobře, komu otvíráš dveře skriptoria — ne každý posel je tím, za koho se vydává. — muž, jenž své jméno tají\"',
    text_en: '\"Brother, I have heard of the skill of your pen and the discretion of your heart. Pope Paul II has summoned our king before his tribunal in Rome — the term runs, and many now ask to whom the truth of the Basel compacts truly belongs. I need a quiet copy of an old text defending them, for my own use, not for stir. I will pay well, and your name will stay unknown to me. But weigh carefully whose door you open — not every messenger is what he claims. — a man who hides his name\"',
    trigger: function () {
      const m = GameState.rank && GameState.rank.monastic;
      return ['frater', 'armarius', 'prior'].includes(m)
        && typeof TemplumSystem !== 'undefined' && TemplumSystem.isUnlocked()
        && !GameState.flags.h1SympatizantKompaktata;
    },
    commitment: {
      flagKey: 'h1SympatizantKompaktata',
      deadlineFlagKey: 'h1SympatizantKompaktataDeadline',
      activeStatuses: ['commissioned'],
      forWhom_cs: 'Neznámý sympatizant', forWhom_en: 'An Unknown Sympathizer',
      what_cs: 'Tichý opis kompaktátního spisu', what_en: 'A quiet copy of a compactata text',
      reward_cs: '50 grošů', reward_en: '50 groschen',
      risk_cs: 'Podezření inkvizice ihned +15; při zmeškání lhůty +5 navíc', risk_en: 'Inquisition suspicion +15 immediately; +5 more if the deadline is missed',
      requiredItem: { id: 'common_codex', qty: 1 },
      reward: { grose: 50 },
      deliveredValue: 'delivered',
    },
    choices: [
      { label_cs: '📜 Přijímám prosbu', label_en: '📜 I accept the request',
        effect: function () {
          GameState.flags.h1SympatizantKompaktata = 'commissioned';
          GameState.flags.h1SympatizantKompaktataDeadline = Date.now() + 18 * 24 * 60 * 60 * 1000;
          if (GameState.secrets) GameState.secrets.inquisitionHeat = Math.min(100, (GameState.secrets.inquisitionHeat || 0) + 15);
        },
        notify_cs: 'Zakázka běží: tichý opis, 18 dní. (Podezření inkvizice vzrostlo)',
        notify_en: 'The commission runs: a quiet copy, 18 days. (Inquisition suspicion has risen)' },
      { label_cs: '🚪 Zdvořile odmítnout', label_en: '🚪 Politely refuse',
        effect: function () {},
        notify_cs: 'Odmítl jsi. Nikdo se nedozví, že jsi byl žádán.',
        notify_en: 'You refused. No one will know you were asked.' }
    ]
  },

  // ── H1b — Zmeškaná lhůta (h1SympatizantKompaktata: commissioned + po deadline) ──
  {
    id: 'h1b_sympatizant_zmeskani',
    sender_cs: 'Neznámý sympatizant', sender_en: 'An Unknown Sympathizer',
    seal: 'village',
    title_cs: 'Ticho místo odpovědi', title_en: 'Silence Instead of an Answer',
    text_cs: '„Bratře, čekal jsem. Spis nepřišel. Snad je to znamení, že jsi moudřejší než já. — muž, jenž své jméno tají\"',
    text_en: '\"Brother, I waited. The text did not come. Perhaps it is a sign that you are wiser than I. — a man who hides his name\"',
    trigger: function () {
      return GameState.flags.h1SympatizantKompaktata === 'commissioned'
        && (GameState.flags.h1SympatizantKompaktataDeadline || 0) > 0
        && Date.now() > GameState.flags.h1SympatizantKompaktataDeadline;
    },
    choices: [
      { label_cs: '🕯️ Sklopit hlavu', label_en: '🕯️ Bow the head',
        effect: function () {
          GameState.flags.h1SympatizantKompaktata = 'failed';
          if (GameState.secrets) GameState.secrets.inquisitionHeat = Math.min(100, (GameState.secrets.inquisitionHeat || 0) + 5);
        },
        notify_cs: 'Zakázka propadla. (Podezření mírně vzrostlo)',
        notify_en: 'The commission has lapsed. (Suspicion has risen slightly)' }
    ]
  },

  // ── H2 — Drobný zeman: opis provolání Zelenohorské jednoty (gate: po 28. 11. 1465) ──
  {
    id: 'h2_zelenohorska_provolani',
    sender_cs: 'Drobný zeman z okolí', sender_en: 'A Minor Nobleman from the Region',
    seal: 'noble',
    title_cs: 'Žádost zemanova', title_en: "A Nobleman's Request",
    text_cs: '„Ctihodný bratře, zajisté se i k vám donesla zvěst, že se na Zelené Hoře sešli páni v čele se Zdeňkem ze Šternberka a ustavili jednotu proti králi. Mnozí z nás žádají opis jejich provolání, aby se slovo šířilo mezi věrnými domy. Tvé skriptorium má pověst zručnosti — žádám opis, a nabízím za něj slušnou odměnu. Věz ale, že kdo takový spis chová, nese na sobě stín podezření z obou stran sporu. — zeman, jenž službu králi ani jednotě otevřeně nepřiznává\"',
    text_en: '\"Venerable brother, surely news has reached you too that the lords gathered at Zelená Hora under Zdeněk ze Šternberka and formed a union against the king. Many of us ask for a copy of their proclamation, that the word may spread among loyal houses. Your scriptorium has a name for skill — I ask for a copy, and offer fair payment for it. But know that whoever keeps such a text bears the shadow of suspicion from both sides of the dispute. — a nobleman who openly declares loyalty to neither king nor union\"',
    trigger: function () {
      const m = GameState.rank && GameState.rank.monastic;
      const now = new Date();
      const afterNov28 = (now.getMonth() > 10) || (now.getMonth() === 10 && now.getDate() >= 28); // reálný kalendář = 1465
      return afterNov28
        && ['frater', 'armarius', 'prior'].includes(m)
        && typeof TemplumSystem !== 'undefined' && TemplumSystem.isUnlocked()
        && !GameState.flags.h2ZelenohorskaProvolani;
    },
    commitment: {
      flagKey: 'h2ZelenohorskaProvolani',
      deadlineFlagKey: 'h2ZelenohorskaProvolaniDeadline',
      activeStatuses: ['commissioned'],
      forWhom_cs: 'Drobný zeman z okolí', forWhom_en: 'A Minor Nobleman from the Region',
      what_cs: 'Opis provolání Zelenohorské jednoty', what_en: 'A copy of the Zelenohorská Union proclamation',
      reward_cs: '55 grošů', reward_en: '55 groschen',
      risk_cs: 'Podezření inkvizice ihned +12; při zmeškání lhůty +5 navíc', risk_en: 'Inquisition suspicion +12 immediately; +5 more if the deadline is missed',
      requiredItem: { id: 'common_codex', qty: 1 },
      reward: { grose: 55 },
      deliveredValue: 'delivered',
    },
    choices: [
      { label_cs: '📜 Přijímám prosbu', label_en: '📜 I accept the request',
        effect: function () {
          GameState.flags.h2ZelenohorskaProvolani = 'commissioned';
          GameState.flags.h2ZelenohorskaProvolaniDeadline = Date.now() + 16 * 24 * 60 * 60 * 1000;
          if (GameState.secrets) GameState.secrets.inquisitionHeat = Math.min(100, (GameState.secrets.inquisitionHeat || 0) + 12);
        },
        notify_cs: 'Zakázka běží: opis provolání, 16 dní. (Podezření inkvizice vzrostlo)',
        notify_en: 'The commission runs: a copy of the proclamation, 16 days. (Inquisition suspicion has risen)' },
      { label_cs: '🚪 Zdvořile odmítnout', label_en: '🚪 Politely refuse',
        effect: function () {},
        notify_cs: 'Odmítl jsi. Zeman odešel bez odpovědi.',
        notify_en: 'You refused. The nobleman left without an answer.' }
    ]
  },

  // ── H2b — Zmeškaná lhůta (h2ZelenohorskaProvolani: commissioned + po deadline) ──
  {
    id: 'h2b_zelenohorska_zmeskani',
    sender_cs: 'Drobný zeman z okolí', sender_en: 'A Minor Nobleman from the Region',
    seal: 'noble',
    title_cs: 'Chladná zpráva zemanova', title_en: 'A Cold Word from the Nobleman',
    text_cs: '„Bratře, opis nepřišel. Snad je opatrnost víc ctností než ochota. Nezapomenu na to, ale nebudu se ani zlobit. — zeman\"',
    text_en: '\"Brother, the copy did not come. Perhaps caution is more a virtue than willingness. I will not forget it, but neither will I be angry. — the nobleman\"',
    trigger: function () {
      return GameState.flags.h2ZelenohorskaProvolani === 'commissioned'
        && (GameState.flags.h2ZelenohorskaProvolaniDeadline || 0) > 0
        && Date.now() > GameState.flags.h2ZelenohorskaProvolaniDeadline;
    },
    choices: [
      { label_cs: '🕯️ Sklopit hlavu', label_en: '🕯️ Bow the head',
        effect: function () {
          GameState.flags.h2ZelenohorskaProvolani = 'failed';
          if (GameState.secrets) GameState.secrets.inquisitionHeat = Math.min(100, (GameState.secrets.inquisitionHeat || 0) + 5);
        },
        notify_cs: 'Zakázka propadla. (Podezření mírně vzrostlo)',
        notify_en: 'The commission has lapsed. (Suspicion has risen slightly)' }
    ]
  },
];
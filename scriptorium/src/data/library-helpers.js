const EasterEggsDB = {
    achievements: [
        {
            id: 'faust_pact',
            name: 'Faustova smlouva s temnotami',
            desc: 'Zaprodej svůj čas. Nasbírej a drž přesně 666 bodů výzkumu (research).',
            icon: '😈',
            condition: () => (GameState.inventory.research || 0) >= 666,
            reward: { book: 'book_faust_secret' },
            secret: true
        },
        {
            id: 'complete_library',
            name: 'Absolutní Bibliofil',
            desc: 'Přečti každičkou stranu všech dostupných knih ve Velké knihovně.',
            icon: '📚',
            condition: () => GameState.library && GameState.library.readBooks.length === LibraryDB.books.length,
            reward: { research: 10 },
            secret: false
        },
        {
            id: 'scholar_praha',
            name: 'Mistr pražských uliček',
            desc: 'Rozpleť všechna tajemství přečtením všech knih z kategorie Praha & Čechy.',
            icon: '🏰',
            condition: () => {
                if (!GameState.library) return false;
                const pragueBooks = LibraryDB.books.filter(b => b.category === 'local').map(b => b.id);
                return pragueBooks.every(id => GameState.library.readBooks.includes(id));
            },
            reward: { research: 5 },
            secret: false
        },
        {
            // Rota Libraria easter egg (cluster-A/knihovna-rozsireni-mrd §3,
            // rozhodnuto 27.8.2026) — Ramelliho knižní kolo je z roku 1588,
            // 123 let po naší hře. Nikdy neexistuje jako reálný předmět —
            // jen jako pověst, co se skládá dohromady z technických knih.
            // Mirror scholar_praha vzoru, jiná kategorie.
            id: 'rota_libraria_legend',
            name: 'Pověst o kole, které čte',
            desc: 'Slož si z technických spisů fondu tu podivnou italskou pověst.',
            icon: '🎡',
            condition: () => {
                if (!GameState.library) return false;
                const techBooks = LibraryDB.books.filter(b => b.category === 'technical').map(b => b.id);
                return techBooks.every(id => GameState.library.readBooks.includes(id));
            },
            reward: { book: 'book_rota_libraria_legend' },
            secret: true
        },
        {
            id: 'defenestrace_detective',
            name: 'Pravda padá z okna',
            desc: 'Zjisti, co se skutečně stalo na Pražském hradě. (Přečti knihu: Apologie stavův)',
            icon: '🪟',
            condition: () => GameState.library && GameState.library.readBooks.includes('book_defenestrace'),
            reward: { research: 15, coins: 50 },
            secret: false
        },
        {
            id: 'master_of_herbs',
            name: 'Křišťanův učeň',
            desc: 'Kombinuj bylinářství z Mattioliho a Křišťana z Prachatic a poraz mor.',
            icon: '🌿',
            condition: () => {
                if (!GameState.library) return false;
                const required = ['book_mattioli_herbar', 'book_cerny_herbar', 'book_kristan_mor'];
                return required.every(id => GameState.library.readBooks.includes(id));
            },
            reward: { item: 'mattioli_woodcut' }, // Dropne speciální item z předchozího kódu
            secret: true
        },
        {
            id: 'codex_gigas_summon',
            name: 'Osamělá noc v Podlažicích',
            desc: 'Napiš Codex Gigas. (Hraj hru nepřetržitě v kuse mezi půlnocí a 3:00 ráno reálného času).',
            icon: '👹',
            condition: () => {
                // Tento achievement kontroluje reálný čas hráče!
                const hour = new Date().getHours();
                return hour >= 0 && hour < 3 && (GameState.inventory.research || 0) > 1000;
            },
            reward: { book: 'book_voynich' }, // Odměnou je samotný Voynichův rukopis!
            secret: true
        },
        {
            id: 'koldin_lawyer',
            name: 'Kancléř Starého Města',
            desc: 'Nastol řád a právo. Přečti všechny právní kodexy v knihovně.',
            icon: '⚖️',
            condition: () => {
                if (!GameState.library) return false;
                const lawBooks = ['book_rozmberk', 'book_majestas', 'book_koldin'];
                return lawBooks.every(id => GameState.library.readBooks.includes(id));
            },
            reward: { coins: 300 }, // Peníze z daní a soudních poplatků
            secret: false
        }
    ],

    specialItems: {
        'mattioli_woodcut': {
            name: 'Mattioliho dřevořez',
            icon: '🪵',
            type: 'lore',
            desc: 'Původní tiskařský štoček z tvrdého hruškového dřeva k Mattioliho herbáři.',
            rarity: 0.005,
            lore: `Když toto staré, zčernalé dřevo otočíš proti světlu, uvidíš mistrovskou práci. Je na něm neuvěřitelně detailně vyřezán kořen mandragory. Zbytky zaschlé, drolící se tiskařské černě z roku 1562 se stále paličatě drží v těch nejjemnějších rýhách vyrytých dlátkem. 
Kolikrát asi tento kousek dřeva tvrdě projel pod obrovským tlakem lisu Jiřího Melantricha, než byl pro své opotřebení odhozen do zaprášeného rohu dílny?`
        },

        'netolicky_legacy': {
            name: 'Netolického hořká pozůstalost',
            icon: '📜',
            type: 'lore',
            desc: 'Prastarý, napůl sežehlý dokument, nalezený pod podlahou staré tiskárny.',
            rarity: 0.001, // 0.1% chance drop z nature akcí
            lore: `Když rozlomíš starou, ztvrdlou voskovou pečeť, ucítíš zatuchlinu šestnáctého století. Písmo je roztřesené, psané v obrovském spěchu a stresu.

*"Bratře Bartoloměji Netolický! Probůh, vzpamatuj se! Dnešní pochmurný den je tvou naprosto poslední šancí, kdy ještě můžeš legálně zastavit toho chladnokrevného plaza Melantricha. Pokud dnes nepodepíšeš ten ochranný glejt s městskou radou, ten mladík ti zítra vyrve z rukou celou dílnu i s tvým jménem! Zítra už bude pozdě a ty umřeš s prázdnou kapsou."*

Podpis dole je nečitelný, zřejmě rozmazaný slzou nebo dešťovou kapkou. Letopočet: Mrazivý podzim 1551.

Starý a kdysi pyšný Netolický nedbal. Bral Melantricha jen jako schopného poskoka. O rok později (1552) přišel naprosto o vše, přesně jak list varoval. Melantrich převzal tiskárnu a stal se králem trhu. A tento varovný dopis? Zůstal ignorován pod prkny podlahy na půl tisíciletí.`
        }
    }
};

// Secret kniha odemčená přes Faustovu smlouvu
LibraryDB.books.push({
    id: 'book_faust_secret',
    title: 'Faustova smlouva: Mýtus obalený olovem',
    category: 'history',
    unlockDay: 0, // Neodemkne se časem, pouze skrytým eventem!
    icon: '😈',
    author: 'Neznámý heretik a alchymista',
    year: 'L.P. 1580',
    year_en: 'A.D. 1580',
    content: `**Kdo byl skutečný doktor Faust?**

Historická legenda s hrůzou vypráví, že učenec a astrolog Johann Georg Faust (1480–1540), reálná postava putující renesančním Německem, upsal svou nesmrtelnou duši mocnému démonu Mefistofelovi. Výměnou za to získal 24 let absolutního pozemského vědění, bohatství a nadpřirozené moci, než si ho čerti odnesli do pekel.

**Ale pravda je mnohem pragmatičtější a temnější...**

Uvědomte si časovou shodu! Johann **Fust**, onen bohatý finančník a tiskař, který okradl Gutenberga, vydával své tištěné svazky v nevídaných objemech. Knihy se objevovaly na trzích tak bleskově a ve stovkách na chlup identických, bezchybných kopií, že pověrčiví a negramotní lidé jednoduše odmítali uvěřit, že to dokázaly vytvořit lidské ruce. Jak by mohl obyčejný smrtelník opsat obří Bibli dvěstěkrát bez jediné chyby?

**Smyčka jmen (Fust ~ Faust)**

Jména těchto dvou naprosto odlišných mužů – tiskaře Fusta a okultisty Fausta – zněla na ulicích natolik podobně, že v ústním podání brzy splynula v jedno. Z reálných událostí vzniku knihtisku a šarlatánských kousků astrologa se zrodil ultimátní mýtus.

**Goethe a strojní démonie**

O více než 200 let později velký německý dramatik Johann Wolfgang von Goethe napsal své životní, obří dílo **Faust** (1808). Brilantně v něm použil tuto starou legendu jako metaforu. Faustův pakt s ďáblem byl ztělesněním lidské neukojitelné touhy po božském poznání, vědeckém pokroku za každou cenu, ale i nebezpečí nově vznikající strojové a průmyslové doby, která hrozila požírat lidské duše. Tiskařský lis byl v tomto pojetí prvním "pekelným strojem".

**Existovala vůbec smlouva s ďáblem?**

Ne, pokud nevěříte na rohaté bytosti se sirným zápachem. Ale obchodník Johann Fust přesto jednu smlouvu sepsal – velmi reálnou, notářsky ověřenou smlouvu s Johannesem Gutenbergem. A v honbě za penězi ho bez milosti zradil a sociálně zničil. Mnozí badatelé tvrdí, že zničit život geniálního mistra a ukrást jeho celoživotní dílo pro vlastní zisk je možná mnohem hroznější a reálnější hřích, než sepsat imaginární pakt s démonem vlastní krví.

*"Někdy je samotná skutečnost, psaná černou tiskařskou černí a účetními knihami, mnohem temnější a chladnější než prastará legenda."*

---

**Easter Egg:** Tato prastará kniha plná kacířských myšlenek se v knihovně odemkne pouze těm otrlým jedincům, kteří shromáždili a podrželi přesně 666 bodů zakázaného výzkumu. 
Gratulujeme, právě jsi pohlédl do temné propasti historie a objevil jedno z největších tajemství hry! Nyní jsi skutečným mistrem Scriptorium.`
});

// Rota Libraria easter egg — pověst, nikdy reálný předmět (Ramelliho
// kolo je z 1588, 123 let po naší hře). Odemyká se přečtením celé
// kategorie 'technical', ne časem.
LibraryDB.books.push({
    id: 'book_rota_libraria_legend',
    title: 'Pověst o kole, které čte',
    title_en: 'The Legend of the Reading Wheel',
    category: 'technical',
    unlockDay: 0, // Neodemkne se časem, jen easter eggem (rota_libraria_legend)
    icon: '🎡',
    author: 'Vyprávěno u fortny, zapsal bratr, co tomu nevěřil',
    author_en: 'Told at the gatehouse, written down by a brother who did not believe it',
    year: 'bez datace — jen řeč lidí',
    year_en: 'undated — only what people say',
    year_en: 'undated — mere talk',
    content: `**Co přinesl ten kramář z jihu**

Přišel na fortnu s ranci plnými jehel a stužek, jaké kupci nosívají, ale co ho živilo doopravdy, byly řeči. Vyprávěl o mistrech někde v Lombardii — v Sieně, říkal, možná v Miláně, sám si nebyl jistý —, co prý kreslí na pergamen stroje, jaké svět neviděl. Kola, co čerpají vodu sama od sebe. Mosty, co se složí a zase rozloží. A jedno kolo prý zvláštní ze všech: **kolo, na němž člověk čte mnoho knih najednou, aniž by vstal ze židle.**

Nikdo z bratří to kolo neviděl. Ani sám kramář ne — slyšel o něm od jiného kramáře, ten zas od písaře, co prý ty kresby držel v ruce jen chvíli, na trhu, než mu je vzali zpátky.

**Co na to Bartoloměj**

Když se mu to vyprávělo, odfrkl si nad inkoustem. *"Kolo, co čte za tebe? Ať mi radši někdo vymyslí kolo, co za mě píše — to bych ocenil víc. Italové mají hlavu plnou strojů a prázdnou almaru na chleba, slyšel jsem."* Přesto se druhý den ptal znovu, jestli si kramář nevzpomněl na víc podrobností. Nevzpomněl.

**Proč o tom tenhle spis vůbec mluví**

Klášterní fond má knihy o řemeslech a přírodě — Theofilův spis o barvách a kovech, Lullovy kruhy, Cenniniho barvy, spis o přírodě samé. Kdo je všechny přečte, uslyší v nich ozvěnu stejné horečky: že se dá vymyslet stroj na cokoliv, i na čtení. Possešto se ta pověst do klášterní kroniky vůbec zapsala — ne proto, že by ji někdo viděl, ale proto, že se objevovala pořád dokola, z úst do úst, roky.

---

**Easter Egg:** Tahle "kniha" není opravdová kniha — je to pověst, poskládaná z toho, co zbytek fondu o řemeslech a strojích už říká. Historicky vzato: opravdové "knižní kolo" nakreslil až italský inženýr Agostino Ramelli, a to roku **1588** — celých 123 let po naší 1465. Nikdy v naší hře žádné takové kolo nestojí, nikdo ho nepostavil, nikdo ho neviděl. Jen fáma, co běžela po cestách o sto let dřív, než se cokoliv podobného vůbec nakreslilo.`,
    content_en: `**What the peddler from the south brought**

He came to the gatehouse with packs full of needles and ribbons, as peddlers carry, but what truly fed him was talk. He spoke of masters somewhere in Lombardy — in Siena, he said, perhaps Milan, he was not certain himself — who draw on parchment machines the like of which the world has not seen. Wheels that draw water by themselves. Bridges that fold and unfold. And one wheel stranger than the rest: **a wheel on which a man reads many books at once, without rising from his chair.**

None of the brothers had seen this wheel. Nor had the peddler himself — he had heard of it from another peddler, who had it from a scribe who supposedly held the drawings in his hand for a moment, at a fair, before they were taken from him again.

**What Bartoloměj made of it**

When told, he snorted over his ink. *"A wheel that reads for you? Better someone invent a wheel that writes for me — that I'd thank them for. The Italians have their heads full of machines and their larders empty of bread, I hear."* Yet the next day he asked again whether the peddler had recalled any more of it. He had not.

**Why this account belongs here at all**

The monastery's holdings include books of craft and nature — Theophilus on colours and metals, Llull's circles, Cennini on pigments, a book on nature itself. Whoever reads them all hears in them the same fever echoed back: that a machine can be devised for anything, even for reading. Perhaps that is why this rumour found its way into the chronicle at all — not because anyone saw it, but because it kept returning, mouth to mouth, year after year.

---

**Easter Egg:** This "book" is no real book — it is a legend, pieced together from what the rest of the craft-and-machine holdings already say. Historically: the real "book wheel" was not drawn until the Italian engineer Agostino Ramelli did so in **1588** — a full 123 years after our 1465. No such wheel ever stands anywhere in this game, built or seen by anyone. Only a rumour that ran the roads a century before anything like it was ever drawn at all.`
});

// ================================================
// 4. NPC PÍSAŘ - Interaktivní postava v Scriptorium
// ================================================

// Until a press stands in the monastery, Bartoloměj does not speak of printing. Every text about it
// stays here unchanged and returns by itself once the letterpress step sets GameState.flags.pressBuilt.
//   beforePress: { … }  — wording used until then (replaces the given fields)
//   beforePress: null   — left out until then
const ScribeNPC = {
    name: 'Mistr Bartoloměj, Starý Písař',
    icon: '🖋️',

    pressStands: function () { return !!(GameState.flags && GameState.flags.pressBuilt); },

    // The entry as he would say it now, or null when he keeps it to himself.
    resolve: function (entry) {
        if (this.pressStands() || entry.beforePress === undefined) return entry;
        return entry.beforePress && { ...entry, ...entry.beforePress };
    },

    wisdom: function (lang) {
        const lines = lang === 'en' ? this.dialogues.random_wisdom_en : this.dialogues.random_wisdom;
        if (this.pressStands()) return lines;
        const before = this.dialogues.random_wisdom_before_press;
        return before.keep.map(i => lines[i]).concat(before[lang === 'en' ? 'en' : 'cs']);
    },

    // A topic heard in its earlier wording can be asked again once the press stands.
    topicKey: function (topic) {
        return topic.beforePress && !this.pressStands() ? topic.id + '_before' : topic.id;
    },
    wasAsked: function (askedTopics, topic) {
        return askedTopics.includes(topic.id) || (!this.pressStands() && askedTopics.includes(topic.id + '_before'));
    },

    dialogues: {
        first_visit: {
            text: `*Starý muž s hlubokými vráskami a prsty navždy zčernalými od duběnkového inkoustu pomalu zvedne zrak od svého pulpitu. Ve vzduchu je cítit těžká, starobylá vůně pergamenu a včelího vosku.*

"Ah... slyším ty tvé kroky. Další z těch takzvaných 'tiskařů', že? Další z těch, co si ve své pýše myslí, že mechanický lis dokáže nahradit lidskou duši. Pamatuji si časy, chlapče, kdy se knihy psaly **rukou**. Kdy jedna jediná kniha stála tolik, co celá usedlost. Každé slovo, každý tah perem byl tehdy posvátnou modlitbou. Každá stránka byla absolutní, neopakovatelný unikát.

A teď? Klak-klak-klak... ty vaše pekelné železné a dřevěné lisy chrlí kopie jako starý mlýn mouku. Rychlé. Levné. Všechny do jedné bezcitně identické. Znesvěcujete texty tím, že je na tržištích prodáváte chátře a opilcům!

Ale... ačkoliv tvé řemeslo ze srdce opovrhuji, v tvých očích vidím stejný hlad po vědění, jaký jsem měl já, když jsem před padesáti lety poprvé vzal do ruky brkové pero. Mám pro tebe příběhy, mladý tiskaři. Příběhy krve, zrady, inkoustu a tajemství o těch, kdo u lisu stáli dávno před tebou. Příběhy, které v žádné z těch vašich tištěných knih nenajdeš. Máš vůbec dost trpělivosti poslouchat starce?"`,
            text_en: `*An old man, deep-furrowed of brow and fingers forever blackened with oak-gall ink, slowly lifteth his gaze from his writing-desk. Upon the air hangeth a heavy, ancient scent of parchment and beeswax.*

"Ah... I hear thy footfall. Another of these so-called 'printers,' is it not? Another who, in his pride, believeth a mechanical press may stand in the stead of a human soul. I remember well the days, lad, when books were written by **hand**. When a single volume cost as much as an entire farmstead. Every word, every stroke of the pen was a sacred prayer then. Every page was absolute, unrepeatable, unique.

And now? Clack-clack-clack... thy infernal presses of iron and wood spew forth copies as an old mill spews forth flour. Swift. Cheap. Every last one coldly identical to the next. Thou defilest the written word by hawking it in the marketplace to rabble and drunkards!

But... though I hold thy craft in contempt from the very depths of my heart, I see in thine eyes the same hunger for knowledge I myself once bore, fifty years past, when first I took a quill-pen in hand. I have tales for thee, young printer. Tales of blood, betrayal, ink, and secrets of those who stood at the press long before thee. Tales thou shalt find in none of thy printed books. Hast thou patience enough to hear an old man speak?"`,
            options: ['Ano, mistře. Vypravuj!', 'Možná později, lisy nepočkají.'],
            options_en: ['Aye, master. Speak on!', 'Perhaps another time — the presses wait not.'],
            beforePress: {
                text: `*Starý muž s hlubokými vráskami a prsty navždy zčernalými od duběnkového inkoustu pomalu zvedne zrak od svého pulpitu. Ve vzduchu je cítit těžká, starobylá vůně pergamenu a včelího vosku.*

"Ah... slyším ty tvé kroky. Zase někdo mladý. Přišel sis pro knihu, nebo si jen ohřát ruce u mé svíčky? Vzal jsem do ruky brk před padesáti lety, chlapče, a od té doby jsem ho skoro neodložil. Jedna jediná kniha stojí tolik, co celá usedlost. Každé slovo, každý tah perem je modlitba. Každá stránka je neopakovatelný unikát.

Mnozí to berou jako námezdní práci: tolik listů, tolik grošů. Já ne. A v tvých očích vidím stejný hlad po vědění, jaký jsem měl tehdy já. Mám pro tebe příběhy. Příběhy krve, zrady, inkoustu a tajemství o těch, kdo u pulpitu seděli dávno před tebou. Máš vůbec dost trpělivosti poslouchat starce?"`,
                text_en: `*An old man, deep-furrowed of brow and fingers forever blackened with oak-gall ink, slowly lifteth his gaze from his writing-desk. Upon the air hangeth a heavy, ancient scent of parchment and beeswax.*

"Ah... I hear thy footfall. Another young one. Art thou come for a book, or only to warm thy hands at my candle? Fifty years past I took a quill in hand, lad, and scarce have I laid it down since. A single volume costeth as much as an entire farmstead. Every word, every stroke of the pen is a prayer. Every page is unrepeatable, unique.

Many take it for hired labour: so many leaves, so many groats. Not I. And in thine eyes I see the same hunger for knowledge I myself once bore. I have tales for thee. Tales of blood, betrayal, ink, and secrets of those who sat at the desk long before thee. Hast thou patience enough to hear an old man speak?"`,
                options: ['Ano, mistře. Vypravuj!', 'Možná později, práce nepočká.'],
                options_en: ['Aye, master. Speak on!', 'Perhaps another time — the work waits not.']
            }
        },

        trade_info: {
            text: `*Písař se na tebe upřeně zadívá, jeho oči jsou kalné věkem, ale mysl zůstává ostrá jako břitva.*

"Nic na tomto světě není zadarmo. Ani slova, ani čas. Za příběh chci příběh. Za materiál chci materiál. Dones mi **3 čisté listy toho vašeho slavného tiskařského papíru** – a já ti na oplatku ukážu, jak se na ně dá napsat skutečná, nefalšovaná pravda. Ne ta polovičatá, kterou sázíte z olověných liter.

Výměnou ti odhalím tajemství jedné z knih z tvé vlastní knihovny mnohem dříve, než bys na ni sám narazil. Čas je velmi relativní pojem pro ty z nás, kdo strávili celý život sledováním usychajícího inkoustu a pamatují historii, kterou vy teprve tisknete..."`,
            text_en: `*The scribe fixeth thee with a steady stare; his eyes are clouded with age, yet his mind remaineth sharp as a blade.*

"Nothing in this world cometh free. Not words, not time. For a tale, I ask a tale. For a material, I ask a material. Bring me **three clean sheets of that famed printer's paper of thine** — and in return I shall show thee how true, unadulterated truth may be set upon it. Not the half-truth thou settest in leaden type.

In exchange, I shall reveal to thee the secret of one book from thine own library, long ere thou wouldst have stumbled upon it thyself. Time is a most relative notion to those of us who have spent a whole life watching ink dry, and who remember the history thou hast only now begun to print..."`,
            cost: { paper: 3 },
            options: ['Vyměnit (3x Papír)', 'Ne, děkuji, papír je drahý.'],
            options_en: ['Trade (3x Paper)', 'No, thank thee — paper is dear.']
        },

        random_wisdom: [
            `"Slavný pan Johannes Gutenberg sice změnil svět, ale zemřel v bídě a zapomnění, obrán o své vlastní dílo. Zrádný Fust naopak zemřel pohádkově bohatý, obklopen luxusem. Ptáš se, kdo z nich byl úspěšnější? Záleží na tom, čím ten úspěch měříš. Penězi? Nebo historickým odkazem?"`,
            `"Dnešní hořká ironie: Většina vašich drahých tiskařů sází a tiskne tisíce Biblí a učené traktáty v latině, ale sami neumí přečíst jediné slovo! Byli to zpočátku jen hrubí řemeslníci od kovu a lisu, kováři slov, ne skuteční učenci. Skutečná vzdělanost za tiskařským lisem přišla až mnohem, mnohem později."`,
            `"Víš z čeho byl můj inkoust? Vyráběli jsme ho pečlivě z dubových duběnek, zelené skalice a arabské gumy. Reagoval přímo s pergamenem a vpaloval se hluboko do něj. Vydrží ostrý a černý tisíc let! Tvůj moderní, levný tiskařský inkoust ze sazí a lněného oleje? Ten vybledne a rozmaže se za padesát let, pokud budeš mít velké štěstí."`,
            `"Když se v Mohuči objevily úplně první tištěné kopie, prostý lid a dokonce i někteří mniši s hrůzou křičeli, že jde o temnou magii a čarodějnictví. Jak jinak by logicky dokázal jeden člověk vyrobit sto naprosto identických stránek za jediný den, s každým písmenem na chlup stejným? Upalování tehdy viselo ve vzduchu..."`,
            `"Praha... ach, Praha přišla k fenoménu tisku hrozně pozdě, opatrně a z dálky přešlapovala. Ale když už tamější mistři konečně začali lisy stavět a tisknout, předběhli svou řemeslnou kvalitou a inovacemi polovinu Evropy. To je prostě typická česká nátura – dlouho čekat v ústraní, a pak nečekaně zazářit."`,
            `"Pan Jiří Melantrich, to nebyl obyčejný tiskař v zástěře, to byl nelítostný obchodní dravec s čichem na krev a peníze. Ale pamatuj, že jen takoví dravci v historii přežívají a tvoří mocné dynastie. Ti slabí a příliš poctiví prostě beze stopy mizí v prachu a bezejmenných archivech."`,
            `"Rychlost. Pořád se honíte jen za rychlostí a efektivitou. Víš, kolik vám reálně zabere vytisknout jednu stranu? Odhadem pět minut práce. Víš, kolik trvalo mně ji krasopisně opsat a složitě iluminovat? Tři čisté hodiny bez jediného mrknutí oka. Přesně proto jsme tuhle válku prohráli. Ale ztratili jsme při tom umění."`,
            `"Mnozí z mých bratrů písařů nedokázali unést chudobu. Zradili své celoživotní přesvědčení a skončili u vás, v těch hlučných dílnách páchnoucích olejem, jako prachobyčejní sazeči. Museli jsme se přizpůsobit nové dravé době, nebo zemřít hlady. Já jsem se sice fyzicky přizpůsobil... ale uvnitř, ve své duši, jsem nikdy nepřestal vzpomínat na ticho scriptoria."`,
            `"Víš, kdo vynalezl pohyblivé litery jako první? Ne Gutenberg. Číňan Pi Šeng, přes čtyři sta let před ním, z pálené hlíny. A Korejci odlévali litery z kovu ještě dřív, než se Mohuč vůbec probudila. Evropa si jen myslí, že vynalézá. Většinou jen dohání."`,
            `"Vidím, žes objednal u Skláře čočky na nos. Oculi, říkáte tomu. My starci jsme si vystačili s berylem položeným na stránku — beryllus, kámen ke čtení. Fungovalo to sto let předtím, než někoho napadlo dát dvě čočky do rámu a pověsit si je na uši jako kozel zvonec."`,
            `"Kniha v mé mladosti nebyla připoutána ke stolu jen tak pro nic za nic. Řetěz, catena, byl dražší než leckterý svazek, co držel. Kdo krade knihu, krade statek. Vaše tištěné kopie? Ty jsou tak levné, že se nikomu nevyplatí je ani ukrást."`,
            `"Nikdy jsme neměli titulní listy, chlapče. Kniha začínala rovnou textem. Jak jsme je od sebe rozeznali, když jich v jedné truhle leželo sto stejně začínajících? Podle druhého listu — secundo folio. Každý opis se lišil už na druhé straně. Vaše tištěné výtisky jsou stejné do posledního puntíku. Žádné druhé folio vám nepomůže."`,
            `"Pergamen se nevyhazuje, ani když je kniha k ničemu. Seškrábeš starý text pemzou, umyješ mlékem, a píšeš znovu. Palimpsest. Pod žaltářem, co dnes čteš, možná leží zapomenutá antika. Váš papír? Shoří a je z něj popel. Nic pod ním nezůstane pro vnuky ke čtení."`,
            `"Anglický král dal roku 1476 kejklíři jménem Caxton povolení stavět lis ve Westminsteru. První v celém království. Zajímavé, jak i ostrované na kraji světa dřív pochopili, že kdo ovládá lis, ovládá i to, co si lidé myslí."`,
            `"Slyšel jsem o rybím tahu vyz na Piscině — prý až sem, k Olomouci, jako za starých časů. To je novinka, co v mých letech ještě potěší: aspoň řeka si pamatuje, jak to bylo, i když lidé zapomínají rychleji než voda teče."`,
            `"Ve vašem Athanoru prý teď vaříte barvy a laky, o kterých starý Theofilus psal v klášterním rukopisu před staletími. Kdo by řekl, že se k němu vrátíte přes kelímek a měchy, místo přes brk a inkoust. Cesty k témuž poznání bývají klikaté."`,
            `"Blázni z jihu prý teď vaří lektvary, co církev nazývá kacířskými, a inkvizitor už čenichá po klášteře. Za mých časů stačilo přepsat špatnou glosu na okraj a shořel jsi za to i s knihou. Buď opatrný, chlapče — plamen se od mého inkoustu k vaší síře nese rychleji, než myslíš."`,
            `"Univerzitní studenti si dřív nekupovali knihu vcelku — najali si arch, opsali ho, vrátili, půjčili si další. Pecie, říkalo se tomu. Stacionář si hlídal každý list jako oko v hlavě. Vaše tiskárny prodávají rovnou celé svazky. Rychlejší, ano. Ale ten student, co si sám přepsal každé slovo, ho znal nazpaměť. Ten váš, co si knihu koupil, ji možná ani nepřečte."`
        ],
        random_wisdom_en: [
            `"The famed Master Johannes Gutenberg did change the world, aye — yet he died in poverty and forgetting, stripped of his own life's work. Treacherous Fust, by contrast, died richer than in any fable, surrounded by luxury. Thou askest which of the twain was the more successful? That dependeth on how thou measurest success. In coin? Or in the legacy history remembers?"`,
            `"Here is bitter irony for thee: most of thy precious printers set and print a thousand Bibles and learned Latin tracts, yet cannot themselves read a single word of them! At the first they were naught but rough craftsmen of metal and press, smiths of words, not true scholars. True learning came to stand behind the printing press only much, much later."`,
            `"Knowest thou of what my ink was made? We wrought it with great care from oak-galls, green vitriol, and gum arabic. It bound itself unto the parchment and burned deep within it. It shall remain sharp and black a thousand years! Thy modern, cheap printer's ink of soot and linseed oil? That shall fade and smear within fifty years, shouldst thou be greatly fortunate."`,
            `"When the very first printed copies appeared in Mainz, the common folk — aye, and even certain monks — cried out in horror that this was dark magic and witchcraft. How else, by reason, could one man produce a hundred wholly identical pages in a single day, every letter matched to the hair? The burning-stake hung heavy in the air in those days..."`,
            `"Prague... ah, Prague came to this phenomenon of printing most tardily, hanging back and shuffling its feet from afar. Yet when at last her masters began to build their presses and set their type, they outstripped half of Europe in craft and cunning. Such is the true Bohemian nature — to wait long in the shadows, and then, unlooked-for, to shine."`,
            `"Master Jiří Melantrich was no common printer in an apron — he was a merciless beast of commerce, with a nose for blood and for coin. But mark thou well: only such beasts survive in history and found mighty dynasties. The weak, and those too honest by half, simply vanish without trace into the dust of nameless archives."`,
            `"Speed. Ever dost thou chase after speed and efficiency alone. Knowest thou how long it truly taketh thee to print a single page? Some five minutes' labour, I would reckon. Knowest thou how long it took me to copy it fair and illuminate it with care? Three full hours, without so much as a blink. This, precisely, is why we lost that war. Yet in the losing of it, we lost also an art."`,
            `"Many of my brother-scribes could not bear the weight of poverty. They betrayed the conviction of a whole lifetime and ended up among you, in those clamorous workshops reeking of oil, as common compositors of type. We were forced to bend to this new, ravenous age, or else to starve. I myself bent, in body... but within, in my very soul, I never ceased to remember the silence of the scriptorium."`,
            `"Knowest thou who first invented movable type? Not Gutenberg. The Chinaman Bi Sheng, some four hundred years before him, out of fired clay. And the Koreans were casting letters of metal ere Mainz had even woken. Europe believeth it invents. Most often, it merely catches up."`,
            `"I see thou hast ordered lenses for thy nose from the Glassmaker. Oculi, you call them. We old men made do with a beryl laid upon the page — beryllus, the reading-stone. It served a hundred years before any thought to set two lenses in a frame and hang them from the ears like a bell on a goat."`,
            `"A book in my youth was not chained to the desk for nothing. The catena, the chain, cost dearer than many a volume it held. He who steals a book steals a farmstead. Thy printed copies? They are so cheap that none troubles even to steal them."`,
            `"We never had title pages, lad. A book began straightway with the text. How did we tell one from another, when a hundred lay in one chest, all beginning alike? By the second leaf — secundo folio. Every copy differed by the second page. Thy printed volumes are alike unto the last dot. No second folio shall aid thee."`,
            `"Parchment is never thrown away, not even when the book is worthless. Thou scrapest the old text off with pumice, washest it with milk, and writest anew. A palimpsest. Beneath the psalter thou readest today may lie some forgotten antiquity. Thy paper? It burns to ash. Nothing remains beneath it for thy grandsons to read."`,
            `"In the year 1476 the English king gave leave to a fellow named Caxton to raise a press at Westminster. The first in the whole kingdom. Curious, how even islanders at the edge of the world grasped early that who commands the press commands also what men think."`,
            `"I have heard of the sturgeon run at the Piscina — as far as Olomouc, they say, as in the old days. That is news to gladden even a man of my years: at least the river remembers how things were, though men forget faster than the water flows."`,
            `"In thy Athanor, they say, thou now brewest colours and varnishes that old Theophilus wrote of in a monastic manuscript centuries past. Who would have said thou wouldst return to him through crucible and bellows, rather than quill and ink. The roads to the selfsame knowledge are ever crooked."`,
            `"Fools from the south, they say, now brew potions the Church calls heretical, and an inquisitor already sniffs about the cloister. In my day, it sufficed to copy one ill-worded gloss into the margin, and thou didst burn for it, book and all. Be wary, lad — the flame travels from my ink to your brimstone faster than thou thinkest."`,
            `"University students of old did not buy a book whole — they hired a quire, copied it, returned it, hired the next. Pecie, it was called. The stationer watched over every leaf as over the apple of his eye. Thy presses sell whole volumes outright. Faster, aye. But the student who copied every word himself knew it by heart. Thine, who merely bought the book, may never even read it."`
        ],

        // keep: indexes of the lines above that do not speak of printing (the same in both languages)
        random_wisdom_before_press: {
            keep: [9, 12, 14, 15, 16],
            cs: [
                `"Víš z čeho je můj inkoust? Vyrábíme ho pečlivě z dubových duběnek, zelené skalice a arabské gumy. Reaguje přímo s pergamenem a vpaluje se hluboko do něj. Vydrží ostrý a černý tisíc let!"`,
                `"Rychlost. Pořád se honíte jen za rychlostí. Víš, kolik trvá mně jednu stranu krasopisně opsat a složitě iluminovat? Tři čisté hodiny bez jediného mrknutí oka. Kdo spěchá, ten škrábe. Kdo nespěchá, ten píše."`,
                `"Kniha není připoutána ke stolu jen tak pro nic za nic. Řetěz, catena, bývá dražší než leckterý svazek, co drží. Kdo krade knihu, krade statek."`,
                `"Titulní listy nemáme, chlapče. Kniha začíná rovnou textem. Jak je od sebe rozeznat, když jich v jedné truhle leží sto stejně začínajících? Podle druhého listu — secundo folio. Každý opis se liší už na druhé straně."`,
                `"Univerzitní studenti si nekupují knihu vcelku — najmou si arch, opíší ho, vrátí, půjčí si další. Pecie, říká se tomu. Stacionář si hlídá každý list jako oko v hlavě. A student, co si sám přepsal každé slovo, ho zná nazpaměť."`
            ],
            en: [
                `"Knowest thou of what my ink is made? We make it with great care from oak-galls, green vitriol, and gum arabic. It bindeth itself unto the parchment and burneth deep within it. It shall remain sharp and black a thousand years!"`,
                `"Speed. Ever dost thou chase after speed alone. Knowest thou how long it taketh me to copy a single page fair and illuminate it with care? Three full hours, without so much as a blink. He who hasteth, scratcheth. He who hasteth not, writeth."`,
                `"A book is not chained to the desk for nothing. The catena, the chain, oft costeth dearer than many a volume it holdeth. He who steals a book steals a farmstead."`,
                `"Title pages we have none, lad. A book beginneth straightway with the text. How to tell one from another, when a hundred lie in one chest, all beginning alike? By the second leaf — secundo folio. Every copy differeth by the second page."`,
                `"University students buy not a book whole — they hire a quire, copy it, return it, hire the next. Pecie, it is called. The stationer watcheth over every leaf as over the apple of his eye. And the student who copied every word himself knoweth it by heart."`
            ]
        },

        after_trade: {
            text: `*Starý písař se třesoucí rukou převezme tvůj papír. Opatrně ho pohladí bříšky prstů, jako by hodnotil jeho samotnou duši, a zkoumá ho proti mihotavému světlu svíčky.*

"Je tak... neuvěřitelně hladký. Až nepřirozeně dokonalý a jemný. Ale cítíš to? Je naprosto bez duše a bez života. Pravý zvířecí pergamen, ten měl svou hrubou texturu, měl svou specifickou vůni, měl nezaměnitelnou individualitu v každém odřezku. Tisíce jich prošly mýma rukama.

Ale splnil jsi bez okolků svůj slib a tvá touha po vědění je zjevně upřímná, ne jen hnaná vidinou rychlých grošů. Tady, vezmi si tuto starou, ohmatanou knihu. Strážil jsem ji velmi dlouho a tajně. Je to prastarý příběh o tom, jak se formoval náš svět, a možná ti pomůže pochopit, kam směřuje..."

*Zvedne ze spodní zaprášené přihrádky těžký svazek s koženou vazbou a masivními mosaznými sponami a s nejhlubší úctou ti ho předá do rukou.*`,
            text_en: `*The old scribe taketh thy paper with a trembling hand. Gently he strokes it with the pads of his fingers, as though weighing its very soul, and holds it up against the flickering candlelight.*

"It is so... unnaturally smooth. Perfect and fine past all nature's making. But dost thou feel it? It is utterly without soul, without life. True animal parchment — that had its own rough texture, its own particular scent, an individuality unmistakable in every scrap. Thousands of such have passed through these hands of mine.

Yet thou hast kept thy word without complaint, and thy hunger for knowledge is plainly sincere, not merely a chasing after quick coin. Here — take this old, well-worn book. I have guarded it long, and in secret. It is an ancient tale of how our world was shaped, and perchance it shall help thee understand whither it now tends..."

*From a dusty lower shelf he lifts a heavy tome, bound in leather with massive brass clasps, and with the deepest reverence, places it into thy hands.*`,
            options: ['Děkuji za tvou neocenitelnou moudrost a tvůj čas, mistře.'],
            options_en: ['My thanks for thy priceless wisdom, and for thy time, master.']
        }
    },

    // ================================================
    // TÉMATA K ROZHOVORU — 30 témat, 6 pásem podle vztahu (MRD krok 4/5)
    // Každé téma lze položit jen jednou (checklist), denní limit 1 téma/den.
    // ================================================
    topics: [
        // ── PÁSMO A (vztah 0) — obecné řemeslo ───────────────────────────────
        {
            id: 't01', minRelation: 0,
            title: 'Jak se dělal pergamen', title_en: 'How parchment was made',
            text: `"Kůže, chlapče. Ovčí, kozí, telecí. Namočená do vápna, aby pustila srst, napjatá na rám a škrábaná půlměsícovým nožem, dokud není tenká jako tvé svědomí. Pak se leští pemzou. Trvá to týdny. Žádný stroj ti nedá pergamen za den."`,
            text_en: `"Hide, lad. Sheep, goat, calf. Soaked in lime till the hair lets go, stretched on a frame, and scraped with a half-moon knife till it's thin as thy conscience. Then polished with pumice. It taketh weeks. No machine shall give thee parchment in a day."`,
            beforePress: {
                text: `"Kůže, chlapče. Ovčí, kozí, telecí. Namočená do vápna, aby pustila srst, napjatá na rám a škrábaná půlměsícovým nožem, dokud není tenká jako tvé svědomí. Pak se leští pemzou. Trvá to týdny. Pergamen za den ti nedá nikdo na světě."`,
                text_en: `"Hide, lad. Sheep, goat, calf. Soaked in lime till the hair lets go, stretched on a frame, and scraped with a half-moon knife till it's thin as thy conscience. Then polished with pumice. It taketh weeks. No man alive shall give thee parchment in a day."`
            }
        },

        {
            id: 't02', minRelation: 0,
            title: 'Jak se dělal inkoust', title_en: 'How the ink was made',
            text: `"Duběnky z dubu, zelená skalice, arabská guma a voda. Necháš to stát, procedíš, a máš inkoust, co se zakousne do kůže a zčerná navěky. Tvůj tiskařský inkoust ze sazí? Ten leží na povrchu jako lež. Můj se stal součástí stránky."`,
            text_en: `"Oak-galls, green vitriol, gum arabic, and water. Let it stand, strain it, and thou hast ink that bites into the skin and blackens forever. Thy printer's ink of soot? That lieth upon the surface like a falsehood. Mine became part of the page itself."`,
            beforePress: {
                text: `"Duběnky z dubu, zelená skalice, arabská guma a voda. Necháš to stát, procedíš, a máš inkoust, co se zakousne do kůže a zčerná navěky. Obyčejné saze s gumou? Ty leží na povrchu jako lež. Můj inkoust se stane součástí stránky."`,
                text_en: `"Oak-galls, green vitriol, gum arabic, and water. Let it stand, strain it, and thou hast ink that bites into the skin and blackens forever. Common soot and gum? That lieth upon the surface like a falsehood. Mine becometh part of the page itself."`
            }
        },

        {
            id: 't03', minRelation: 0,
            title: 'Co je iniciála a rubrikace', title_en: 'What is an initial and rubrication',
            text: `"Rubrica — červená hlinka nebo rumělka. Prvá litera na stránce se maluje tou barvou, aby oko vědělo: tady začíná nová myšlenka. My tomu říkáme rubrikace. Tvůj lis to všechno tiskne černě, jednotvárně, jako by na začátku nezáleželo."`,
            text_en: `"Rubrica — red ochre, or cinnabar. The first letter on a page is painted in that colour, so the eye knoweth: here beginneth a new thought. We call it rubrication. Thy press printeth it all in black, monotonous, as though beginnings mattered not at all."`,
            beforePress: {
                text: `"Rubrica — červená hlinka nebo rumělka. Prvá litera na stránce se maluje tou barvou, aby oko vědělo: tady začíná nová myšlenka. My tomu říkáme rubrikace. Bez ní je stránka jako pole bez mezí — oko neví, kde začít."`,
                text_en: `"Rubrica — red ochre, or cinnabar. The first letter on a page is painted in that colour, so the eye knoweth: here beginneth a new thought. We call it rubrication. Without it a page is as a field without balks — the eye knoweth not where to begin."`
            }
        },

        {
            id: 't04', minRelation: 0,
            title: 'Jak dlouho trvá opsat Bibli', title_en: 'How long it takes to copy a Bible',
            text: `"Dobrý rok, chlapče. Někdy déle, má-li být zdobená. Ruka bolí, oči slzí, ale každé slovo je tvoje, protože jsi ho sám napsal. Tvůj lis to udělá za pár týdnů a nikdo, kdo to vytiskl, přitom nepřečetl jediný verš."`,
            text_en: `"A good year, lad. Longer, should it be adorned. The hand aches, the eyes weep, but every word is thine own, for thou hast written it thyself. Thy press doth it in a few weeks, and not one who printed it hath read a single verse thereof."`,
            beforePress: {
                text: `"Dobrý rok, chlapče. Někdy déle, má-li být zdobená. Ruka bolí, oči slzí, ale každé slovo je tvoje, protože jsi ho sám napsal. A kdo ji celou opsal, ten ji taky celou přečetl. To o sobě nemůže říct leckterý kněz."`,
                text_en: `"A good year, lad. Longer, should it be adorned. The hand aches, the eyes weep, but every word is thine own, for thou hast written it thyself. And he who hath copied it whole hath read it whole. Many a priest cannot say as much."`
            }
        },

        {
            id: 't05', minRelation: 0,
            title: 'Kdo byl Johannes Gutenberg', title_en: 'Who was Johannes Gutenberg',
            text: `"Muž z Mohuče, co spojil kov, olej a lis do jedné pekelné mašiny. Kolem roku 1450. Jeho čtyřicetidvouřádková Bible ukázala světu, co tvůj cech dovede. A přesto zemřel v bídě, obraný o vlastní dílo tím zrádcem Fustem. Zapamatuj si to jméno — Fust, ne Faust."`,
            text_en: `"A man of Mainz who bound metal, oil, and press into one infernal machine. Round about 1450. His forty-two-line Bible showed the world what thy guild could do. And yet he died in poverty, stripped of his own life's work by that traitor Fust. Remember the name well — Fust, not Faust."`,
            beforePress: null
        },

        {
            id: 't06', minRelation: 0,
            title: 'Co je inkunábule', title_en: 'What is an incunable',
            text: `"Latinsky 'in cunabulis' — v kolébce. Tak se říká každé knize vytištěné před rokem 1501. Vaše řemeslo je ještě v plenkách, chlapče. Jestli přežije padesát let, uvidíme, jaké z toho vyroste dítě."`,
            text_en: `"Latin — 'in cunabulis.' In the cradle. So is called every book printed before the year 1501. Thy craft is yet in its swaddling clothes, lad. Should it survive fifty years, we shall see what manner of child grows from it."`,
            beforePress: null
        },

        // ── PÁSMO B (vztah 15) — hlubší řemeslo ──────────────────────────────
        {
            id: 't07', minRelation: 15,
            title: 'Iluminace a zlacení', title_en: 'Illumination and gilding',
            text: `"Zlatý plátek, vaječný bílek jako pojivo, a modř z tlučeného lazuritu — dražší než samo zlato, dovážená až z Persie. Znal jsem jeptišku, co si štětec s lazuritem olizovala, aby nezplýtvala ani zrnkem. Tvůj lis neumí ani ždibec téhle barvy."`,
            text_en: `"Gold leaf, egg-white for a binder, and blue from crushed lapis lazuli — dearer than gold itself, brought all the way from Persia. I knew a nun who licked her brush clean of lapis so as not to waste a single grain. Thy press knoweth not so much as a speck of that colour."`,
            beforePress: {
                text: `"Zlatý plátek, vaječný bílek jako pojivo, a modř z tlučeného lazuritu — dražší než samo zlato, dovážená až z Persie. Znal jsem jeptišku, co si štětec s lazuritem olizovala, aby nezplýtvala ani zrnkem. Takovou modř ti žádná jiná barva nenahradí."`,
                text_en: `"Gold leaf, egg-white for a binder, and blue from crushed lapis lazuli — dearer than gold itself, brought all the way from Persia. I knew a nun who licked her brush clean of lapis so as not to waste a single grain. No other colour shall stand in for such a blue."`
            }
        },

        {
            id: 't08', minRelation: 15,
            title: 'Kolik stála kniha', title_en: 'What a book cost',
            text: `"Zdobená Bible? Tolik co usedlost s poli a kravou k tomu. Slyšel jsem o klášteře, co za jeden žaltář dal celé stádo ovcí. Knihu jsi nekupoval jako věc — kupoval jsi kus něčího života."`,
            text_en: `"An adorned Bible? As much as a farmstead, with fields and a cow besides. I heard of a monastery that gave a whole flock of sheep for a single psalter. Thou didst not buy a book as a thing — thou boughtst a piece of another man's life."`
        },

        {
            id: 't09', minRelation: 15,
            title: 'Univerzity a systém pecia', title_en: 'Universities and the pecia system',
            text: `"V Paříži i Boloni to funguje takhle: univerzita schválí přesný opis, rozstříhá ho na sešitky — pecie — a stationarius je půjčuje studentům, sešitek po sešitku, na opsání. Poctivý stationarius účtuje poplatek podle pravidel. Ne každý je poctivý."`,
            text_en: `"In Paris and in Bologna it worketh thus: the university approveth an exact copy, cutteth it into gatherings — pecia — and a stationarius lends them out to students, gathering by gathering, for copying. An honest stationarius chargeth the fee by the rule. Not every one is honest."`
        },

        {
            id: 't10', minRelation: 15,
            title: 'Církevní dohled nad texty', title_en: "The Church's watch over texts",
            text: `"Žádný jednotný seznam zakázaných knih zatím neexistuje, chlapče — to přijde později, uvidíš. Ale biskup má oči a inkvizitor má uši, a leckterý spis skončil v ohni dřív, než si ho kdokoli přečetl. Opatrnost byla vždycky levnější než lítost."`,
            text_en: `"No single roll of forbidden books existeth yet, lad — that shall come later, thou shalt see. But a bishop hath eyes, and an inquisitor hath ears, and many a tract hath ended in the fire before any man read it through. Caution hath ever been cheaper than regret."`
        },

        {
            id: 't11', minRelation: 15,
            title: 'Stationarius a knižní veletrhy', title_en: 'The stationarius and the book fairs',
            text: `"Znáš ho, toho dealera od univerzity, co sem přijíždí po jarním a podzimním veletrhu? Dobrý obchodník, ale opatrně — přiúčtuje si podíl z pecia navíc, co žákovi nikdy nepřizná. Kupuj od něj inkoust a pergamen, ne důvěru."`,
            text_en: `"Thou knowest him — that university dealer who cometh after the spring and autumn fairs? A fair tradesman, but mind thyself — he skimmeth an extra cut from the pecia fee he never discloseth to the student. Buy ink and vellum from him. Not trust."`
        },

        {
            id: 't12', minRelation: 15,
            title: 'Vazba knihy', title_en: 'Binding a book',
            text: `"Dřevěné desky, potažené kůží, a nakonec kování — kovové spony a rohy, co drží desky pevně u sebe, ať vlhko nebo sucho. Neokovaná kniha čeká na kováře jako nevěsta na ženicha. Bez kování se stránky kroutí a kniha umírá zevnitř."`,
            text_en: `"Wooden boards, covered in leather, and at the last, the fittings — metal clasps and corner-pieces that hold the boards fast together, be it damp or dry. An unfitted book awaiteth the smith as a bride awaiteth her groom. Without its fittings, the pages warp and the book dieth from within."`
        },

        // ── PÁSMO C (vztah 35) — drby o skutečných postavách ─────────────────
        {
            id: 't13', minRelation: 35,
            title: 'Fust a legenda o Faustovi', title_en: 'Fust and the legend of Faust',
            text: `"Lidé slyší jméno Fust a jméno Faust a v hospodě jim to splyne v jedno. Prostý lid věřil, že tolik identických stránek nemůže udělat člověk — musí to být čarodějnictví, pakt s ďáblem. Pravda je prostší a horší: Fust prostě obral Gutenberga o dílo a zbohatl na tom."`,
            text_en: `"Folk hear the name Fust and the name Faust, and in the tavern the two run together. The common people believed so many identical pages could not be the work of man — it must be sorcery, a pact with the devil. The truth is plainer, and worse: Fust simply robbed Gutenberg of his life's work, and grew rich upon it."`,
            beforePress: null
        },

        {
            id: 't14', minRelation: 35,
            title: 'Jiří Melantrich', title_en: 'Jiří Melantrich',
            text: `"Ne obyčejný tiskař v zástěře — obchodní dravec s čichem na krev a peníze. Takoví přežívají a zakládají dynastie. Slabí a příliš poctiví mizí beze stopy. Nelíbí se mi to, ale historie mu za pravdu dává."`,
            text_en: `"No common printer in an apron — a beast of commerce with a nose for blood and coin. Such men survive and found dynasties. The weak, and those too honest by half, vanish without trace. I like it not, yet history proveth him right."`,
            beforePress: null
        },

        {
            id: 't15', minRelation: 35,
            title: 'Nicolas Jenson a benátská antikva', title_en: 'Nicolas Jenson and the Venetian roman type',
            text: `"Benátčan, co navrhl písmo podle humanistických rukopisů — tak čitelné, že se jeho tvary staly vzorem pro pozdější antikvy. I mezi tiskaři jsou tedy řemeslníci se vkusem. Jenson mě skoro obměkčil. Skoro."`,
            text_en: `"A Venetian who designed a type after the humanist hand — so legible that its forms became a model for the roman types that followed. So even among printers there are craftsmen of taste. Jenson near softened my heart toward thy trade. Near."`,
            beforePress: null
        },

        {
            id: 't16', minRelation: 35,
            title: 'Aldus Manutius a kapesní vydání', title_en: 'Aldus Manutius and the pocket edition',
            text: `"Griffo vyřezal pro Manutia kurzívu napodobující úsporný rukopis kancléřů — a Manutius z ní udělal kapesní Vergilia. První kniha, co se vešla do brašny na cesty. Praktický nápad. Přiznávám to nerad."`,
            text_en: `"Griffo cut a cursive type for Manutius, in imitation of the chancery scribe's economical hand — and Manutius made of it a pocket Virgil. The first book small enough for a traveller's satchel. A practical notion. I own it grudgingly."`,
            beforePress: null
        },

        {
            id: 't17', minRelation: 35,
            title: 'Zakázané a nebezpečné knihy', title_en: 'Forbidden and dangerous books',
            text: `"Některé spisy se opisují jen potají, mezi důvěryhodnýma rukama, a nikdy nahlas. Kacířské myšlenky mají zvláštní moc přitahovat právě ty, co je hledají nejpilněji. Já vím o jedné takové. Ale to tajemství si nechám pro sebe, chlapče."`,
            text_en: `"Some tracts are copied only in secret, among trusted hands, and never spoken aloud. Heretical notions have a strange power to draw in precisely those who seek them most diligently. I know of one such. But that secret I shall keep to myself, lad."`
        },

        {
            id: 't18', minRelation: 35,
            title: 'Klášterní knihovna před tiskem', title_en: 'The monastic library before printing',
            text: `"Ticho scriptoria, chlapče — to bylo posvátnější než leckterá mše. Řady mnichů, každý nad svým pulpitem, škrábání brku a nic víc. Žádný klapot, žádný spěch. Jen slovo za slovem, jako modlitba bez konce."`,
            text_en: `"The silence of the scriptorium, lad — holier than many a mass. Rows of monks, each at his own desk, the scratch of the quill and nothing more. No clacking, no haste. Only word after word, like a prayer without end."`,
            beforePress: { title: 'Ticho ve skriptoriu', title_en: 'The silence of the scriptorium' }
        },

        // ── PÁSMO D (vztah 50) — otevírá se osobně ───────────────────────────
        {
            id: 't19', minRelation: 50,
            title: 'Jak se stal písařem', title_en: 'How he became a scribe',
            text: `"Byl jsem osmý syn, chlapče, žádná půda pro mě nezbyla. Opat si všiml, že mám klidnou ruku. To stačilo. V třinácti jsem poprvé vzal brk — a už jsem ho nepustil, celých padesát let."`,
            text_en: `"I was an eighth son, lad, no land left over for me. The abbot noticed I had a steady hand. That sufficed. At thirteen I first took up the quill — and never let it go again, these fifty years past."`
        },

        {
            id: 't20', minRelation: 50,
            title: 'Co čeká starého písaře', title_en: 'What awaits an old scribe',
            text: `"Řemeslo, co umím, umírá se mnou. Nikdo mladý se už neučí opisovat tak, jak jsem se učil já. Až zemřu, možná já sám budu poslední, kdo si pamatuje, jak se správně ořezává brk. To je zvláštní tíha, nést v sobě konec něčeho."`,
            text_en: `"The craft I know is dying with me. No young man learns to copy as I once learned. When I die, I may well be the last who remembers how properly to trim a quill. It is a strange weight, to carry within oneself the end of a thing."`,
            beforePress: {
                text: `"Řemeslo, co umím, se nepředává slovy, jen z ruky do ruky. Mladí spěchají a brk ořezávají jako klacek. Až zemřu, kdo jim ukáže, jak se to dělá správně? To je zvláštní tíha, nést v sobě něco, co nemáš komu předat."`,
                text_en: `"The craft I know passeth not by words, only from hand to hand. The young make haste and trim a quill as one hacks at a stick. When I die, who shall show them how it is rightly done? It is a strange weight, to carry within oneself a thing one hath none to give to."`
            }
        },

        {
            id: 't21', minRelation: 50,
            title: 'Proč někteří přešli k tiskařům', title_en: 'Why some went over to the printers',
            text: `"Chudoba, chlapče, ne zrada srdce. Mnozí z mých bratří skončili jako sazeči, protože hlad je silnější než přesvědčení. Přizpůsobili se fyzicky. Jestli se přizpůsobili i uvnitř, na to jsem se nikdy neodvážil zeptat."`,
            text_en: `"Poverty, lad, not treachery of the heart. Many of my brothers ended as compositors of type, for hunger is stronger than conviction. They bent in body. Whether they bent within as well, I never dared to ask."`,
            beforePress: null
        },

        {
            id: 't22', minRelation: 50,
            title: 'Kdo dnes čte knihy', title_en: 'Who reads books now',
            text: `"Levnější knihy znamenají víc čtenářů, i takových, co by si dřív nemohli dovolit ani jedinou stránku. To je čestně řečeno dobrá věc. Jen mě mrzí, že spolu s tím mizí úcta k tomu, co čtou."`,
            text_en: `"Cheaper books mean more readers, even such as could not once afford a single page. That is, in honesty, a good thing. I am only grieved that, along with it, reverence for what is read seems to fade away."`,
            beforePress: null
        },

        {
            id: 't23', minRelation: 50,
            title: 'Psaní pro Boha vs. pro zisk', title_en: 'Writing for God versus writing for profit',
            text: `"Když jsem opisoval žaltář, dělal jsem to pro Boha, ne pro peníze — i když jsem peníze taky potřeboval, nejsem hlupák. Ale úmysl v srdci mění tah pera. Tvůj lis nemá srdce, natož úmysl."`,
            text_en: `"When I copied a psalter, I did it for God, not for coin — though I needed coin as well, I am no fool. But the intent in one's heart changes the very stroke of the pen. Thy press hath no heart, still less an intent."`,
            beforePress: {
                text: `"Když opisuju žaltář, dělám to pro Boha, ne pro peníze — i když peníze taky potřebuju, nejsem hlupák. Ale úmysl v srdci mění tah pera. Kdo píše jen za groše, píše jinak, i když píše tatáž slova."`,
                text_en: `"When I copy a psalter, I do it for God, not for coin — though I need coin as well, I am no fool. But the intent in one's heart changes the very stroke of the pen. He who writeth for coin alone writeth otherwise, though the words be the same."`
            }
        },

        {
            id: 't24', minRelation: 50,
            title: 'Co pro něj znamená "Opus Dei"', title_en: 'What "Opus Dei" means to him',
            text: `"Opus Dei, správně vzato, je modlitba hodinek, ne moje opisování — to vím dobře, nejsem neuk. Ale sám pro sebe jsem si to slovo vypůjčil. Psaní se pro mě stalo mým vlastním Božím dílem. Možná neprávem. Ale upřímně."`,
            text_en: `"Opus Dei, rightly taken, is the prayer of the hours, not my copying — that much I know well, I am no ignoramus. But for myself, I have borrowed the word. Writing became, for me, my own work of God. Wrongly, perhaps. But in earnest."`
        },

        // ── PÁSMO E (vztah 65) — zranitelnost ─────────────────────────────────
        {
            id: 't25', minRelation: 65,
            title: 'Zhoršující se zrak', title_en: 'His failing eyesight',
            text: `"Oči už nejsou, co bývaly, chlapče. Léta skloněná nad stránkou při svíčce si vyberou svou daň — mnoho písařů oslepne dřív, než zestárnou. Čtu teď pomaleji, s bolestí. To ti neříkám rád. Ale říkám ti to."`,
            text_en: `"The eyes are not what they were, lad. Years bent over the page by candlelight take their toll — many a scribe goes blind before he grows old. I read more slowly now, and with pain. I tell thee this unwillingly. But I tell thee."`
        },

        {
            id: 't26', minRelation: 65,
            title: 'Lítost nad bratřími, co odešli', title_en: 'Grief for the brothers who left',
            text: `"Znal jsem tři, co odešli k lisu. Jeden zemřel bohatý, dva v bídě. Nikdy jsem s žádným z nich už nepromluvil, hrdost mi to nedovolila. Teď je pozdě. To je má vlastní vina, ne jejich, a nesu ji potichu."`,
            text_en: `"I knew three who went over to the press. One died rich, two in poverty. I never spoke with any of them again — pride would not allow it. Now it is too late. That is my own fault, not theirs, and I bear it quietly."`,
            beforePress: {
                text: `"Znal jsem tři, co odešli z kláštera za lepším. Jeden zemřel bohatý, dva v bídě. Nikdy jsem s žádným z nich už nepromluvil, hrdost mi to nedovolila. Teď je pozdě. To je má vlastní vina, ne jejich, a nesu ji potichu."`,
                text_en: `"I knew three who left the monastery for something better. One died rich, two in poverty. I never spoke with any of them again — pride would not allow it. Now it is too late. That is my own fault, not theirs, and I bear it quietly."`
            }
        },

        {
            id: 't27', minRelation: 65,
            title: 'Strach ze zapomnění', title_en: 'Fear of being forgotten',
            text: `"Bojím se, chlapče, že až zemřu, nezbude po mně nic než pár knih, co ani nebudou nést mé jméno — písaři se nepodepisují, to by byla pýcha. Kdo si mě bude pamatovat? Možná ty. To je víc, než jsem čekal."`,
            text_en: `"I fear, lad, that when I die, nothing shall remain of me but a few books that will not even bear my name — scribes do not sign their work, that would be pride. Who shall remember me? Perhaps thou. That is more than I expected."`
        },

        {
            id: 't28', minRelation: 65,
            title: 'Co dělá v noci, když nemůže spát', title_en: 'What he does at night when he cannot sleep',
            text: `"Chodím do skriptoria a dotýkám se hřbetů knih po tmě, po paměti, bez svíčky, abych šetřil oči. Poznám je po hmatu, jako staré přátele. To ti nikdo jiný neřekne, ani ty ho o tom nežádej."`,
            text_en: `"I go to the scriptorium and touch the spines of the books in the dark, by memory, without a candle, to spare my eyes. I know them by touch, as one knows old friends. No one else shall tell thee this — nor shalt thou ask it of any other."`
        },

        // ── PÁSMO F (vztah 80) — nejhlubší ────────────────────────────────────
        {
            id: 't29', minRelation: 80,
            title: 'Proč vlastně zůstal v klášteře', title_en: 'Why he truly stayed in the monastery',
            text: `"Mohl jsem odejít, chlapče, jako ti druzí. Nezůstal jsem z povinnosti ani ze strachu. Zůstal jsem, protože jsem tu jednou, dávno, něco slíbil — komu a co, to ti povím, až budu vědět, že to uneseš."`,
            text_en: `"I could have left, lad, as those others did. I stayed not from duty, nor from fear. I stayed because, once, long ago, I made a promise here — to whom, and what, I shall tell thee when I know thou canst bear it."`
        },

        {
            id: 't30', minRelation: 80,
            title: 'Co si o tobě myslí teď', title_en: 'What he thinks of thee now',
            text: `"Přišel jsi ke mně jako tiskař, co si myslí, že lis nahradí duši. Teď vidím něco jiného — vytrvalost, a snad i úctu k tomu, co pomíjí. Nejsi jako oni, chlapče. Nevím, jestli jsi to už věděl. Já jsem si tím dlouho nebyl jistý."`,
            text_en: `"Thou camest to me as a printer who believed the press could replace the soul. Now I see something else — perseverance, and perhaps even reverence for that which passes away. Thou art not like the others, lad. I know not if thou knewest that already. I myself was long uncertain of it."`,
            beforePress: {
                text: `"Přišel jsi ke mně jako někdo, kdo chce všechno hned. Teď vidím něco jiného — vytrvalost, a snad i úctu k tomu, co pomíjí. Nejsi jako oni, chlapče. Nevím, jestli jsi to už věděl. Já jsem si tím dlouho nebyl jistý."`,
                text_en: `"Thou camest to me as one who would have all things at once. Now I see something else — perseverance, and perhaps even reverence for that which passes away. Thou art not like the others, lad. I know not if thou knewest that already. I myself was long uncertain of it."`
            }
        }
    ],

    state: {
        visited: false,
        totalTrades: 0,
        lastTrade: 0,
        lastTopicAt: 0,
        askedTopics: []
    }
};

// ================================================
// 5. GAME STATE EXTENSION - Rozšíření GameState
// ================================================

// Toto se přidá do GameState v Game.init()
const LibraryStateTemplate = {
    library: {
        startDate: null, // Timestamp prvního spuštění
        unlockedBooks: [], // ID odemčených knih
        readBooks: [], // ID přečtených knih
        scribeState: {
            visited: false,
            totalTrades: 0,
            lastTrade: 0,
            lastTopicAt: 0,
            askedTopics: [],
            aiQuota: { count: 0, resetAt: 0 },
            loyaltyShown: false,
            bartolomejSecretShown: false
        }
    }
};

// ================================================
// 6. HELPER FUNCTIONS - Pomocné funkce
// ================================================

const LibraryHelpers = {
    // Book display resolvers — the single source for title / author / year in a given language.
    // Chain: STRINGS_en.library_lore.books[id] → book.*_en → STRINGS_cs.library_lore.books[id] → book.*
    // Accepts a book object or a book id. `lang` is optional (defaults to the game language).
    _bookField: function (book, field, lang) {
        if (typeof book === 'string') book = LibraryDB.books.find(b => b.id === book);
        if (!book) return '';
        const l = lang || (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
        const dict = l === 'en' ? STRINGS_en : STRINGS_cs;
        return dict.library_lore?.books?.[book.id]?.[field] ||
            (l === 'en' && book[field + '_en']) ||
            STRINGS_cs.library_lore?.books?.[book.id]?.[field] ||
            book[field];
    },
    // Shallow copy of a data object with every `X` replaced by `X_en` when lang is 'en' and X_en exists.
    localize: function (obj, lang) {
        const l = lang || (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
        if (!obj || l !== 'en') return obj;
        const out = Object.assign({}, obj);
        Object.keys(obj).forEach(k => {
            if (k.endsWith('_en')) {
                const base = k.slice(0, -3);
                if (obj[k] !== undefined && obj[k] !== null) out[base] = obj[k];
            }
        });
        return out;
    },
    // Names written at play time are stored per language (`<field>_cs` / `<field>_en`) next to the legacy
    // single-language `<field>`, which stays as the fallback for older saves.
    storedName: function (obj, field, lang) {
        if (!obj) return '';
        const l = lang || (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
        return obj[field + '_' + l] || obj[field] || '';
    },
    borrowerName: function (loan, lang) { return LibraryHelpers.storedName(loan, 'borrowerName', lang); },
    bookContent: function (book, lang) { return LibraryHelpers._bookField(book, 'content', lang); },
    bookTitle: function (book, lang) { return LibraryHelpers._bookField(book, 'title', lang); },
    bookAuthor: function (book, lang) { return LibraryHelpers._bookField(book, 'author', lang); },
    bookYear: function (book, lang) {
        if (typeof book === 'string') book = LibraryDB.books.find(b => b.id === book);
        if (!book) return '';
        const l = lang || (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
        return (l === 'en' && book.year_en) || book.year;
    },

    // Period label: a work first dated after the catalogue year (1465) is shown by century instead of an
    // exact date. `yearLabel` is what the UI shows for the book's date, `anachronism` flags post-1465 works.
    bookPeriod: function (book, lang) {
        if (typeof book === 'string') book = LibraryDB.books.find(b => b.id === book);
        if (!book) return { anachronism: false, period: null, yearLabel: '' };
        const en = (lang || (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs') === 'en';
        const yearNums = (String(book.year || '').match(/\d{4}/g) || []).map(Number);
        const firstYear = yearNums[0] || 0;
        const lastYear = yearNums[yearNums.length - 1] || 0;
        // A "discovered/rediscovered" year dates the finding, not the work — never a period of origin.
        const anachronism = !!firstYear && firstYear > 1465 && !/objeveno/i.test(String(book.year));
        const ordEn = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
        const c1 = Math.ceil(firstYear / 100), c2 = Math.ceil(lastYear / 100);
        const period = anachronism
            ? (en ? (c1 === c2 ? `${ordEn(c1)} century` : `${ordEn(c1)}–${ordEn(c2)} century`)
                : (c1 === c2 ? `${c1}. století` : `${c1}.–${c2}. století`))
            : null;
        const yearLabel = anachronism ? period : (en ? LibraryHelpers.bookYear(book, 'en') : book.year);
        return { anachronism, period, yearLabel };
    },

    // Kontrola, které knihy jsou odemčené
    checkLibraryUnlocks: function () {
        if (!GameState.library) {
            GameState.library = JSON.parse(JSON.stringify(LibraryStateTemplate.library));
        }

        if (!GameState.library.startDate) {
            GameState.library.startDate = Date.now();
        }

        const daysPassed = Math.floor(
            (Date.now() - GameState.library.startDate) / (24 * 60 * 60 * 1000)
        );

        // Migrace: book_faust_secret omylem odemčená starým loopem (unlockDay 0)
        // Odebrat, pokud hráč nezískal achievement faust_pact poctivě.
        const faustIdx = GameState.library.unlockedBooks.indexOf('book_faust_secret');
        if (faustIdx !== -1 &&
            !(GameState.achievements && GameState.achievements.unlocked &&
                GameState.achievements.unlocked.includes('faust_pact'))) {
            GameState.library.unlockedBooks.splice(faustIdx, 1);
        }

        let newUnlocks = 0;
        LibraryDB.books.forEach(book => {
            if (book.unlockDay > 0 &&
                book.unlockDay <= daysPassed &&
                !GameState.library.unlockedBooks.includes(book.id)) {
                GameState.library.unlockedBooks.push(book.id);
                if (!GameState.library.acquisitionDates) GameState.library.acquisitionDates = {};
                GameState.library.acquisitionDates[book.id] = Date.now();
                newUnlocks++;
            }
        });

        // Kronika našeho kláštera (kronika-nasi-mrd, 28.8.2026) — vlastní
        // odemčení mimo obecnou unlockDay smyčku: tech + min. 30 dní + min.
        // 50 záznamů v kronika (živá historie tohoto konkrétního průchodu).
        const domesticusId = 'book_kronika_domus';
        if (GameState.researchedTechs && GameState.researchedTechs.includes('tech_liber_domesticus') &&
            daysPassed >= 30 &&
            (GameState.kronika || []).length >= 50 &&
            !GameState.library.unlockedBooks.includes(domesticusId)) {
            GameState.library.unlockedBooks.push(domesticusId);
            if (!GameState.library.acquisitionDates) GameState.library.acquisitionDates = {};
            GameState.library.acquisitionDates[domesticusId] = Date.now();
            newUnlocks++;
        }

        if (newUnlocks > 0 && !GameState.flags.firstVisit) {
            UI.notifyPanel(t('library_lore.new_book').replace('{count}', newUnlocks), 'system');
        }

        // vypujcky-gradient-mrd §C (29.8.2026) — 1×/den nahlásí velikost
        // fondu do Chronicon (community fond bonus na ctenar/vypujcka).
        if (typeof ChroniconSystem !== 'undefined' && ChroniconSystem._reportLibraryFondIfNewDay) {
            ChroniconSystem._reportLibraryFondIfNewDay();
        }
    },

    // Přečtení knihy
    // Veřejný vstupní bod — kliknutí na "Číst". Pokud je aktivní eye_strain
    // (monastery-decay-mrd), čtení netrvá okamžitě, ale spustí 6h odpočet
    // (GameState.library.readingTimer), po jehož vypršení teprve proběhne
    // skutečné čtení (_doReadBook). Běží na pozadí jako timed scavenge akce —
    // timestamp-based, přežije zavření/reload. Zatímco timer běží, žádnou
    // jinou knihu nelze začít číst (viz UI.renderLibrary gate).
    readBook: function (bookId) {
        const book = LibraryDB.books.find(b => b.id === bookId);
        if (!book) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';

        // Knižní nemocnice (D2, cluster-D2-mrd 28.8.2026) — poškozená kniha
        // se nedá číst, dokud se neopraví. Soft-lock, unlockedBooks netknuté.
        const cond = GameState.library.bookCondition && GameState.library.bookCondition[bookId];
        if (cond && cond.condition < this.DAMAGE_THRESHOLD) {
            UI.notify(lang === 'en' ? '📕 The pages are too damaged to read — repair it first.' : '📕 Stránky jsou příliš poškozené ke čtení — nejdřív oprav.', true);
            return;
        }

        // Výpůjčka (C2 absenční, nebo interní mnišská) — kniha se nedá
        // číst, dokud ji drží někdo jiný. unlockedBooks netknuté, jen
        // dočasný zámek.
        const loan = GameState.library.loanedBooks && GameState.library.loanedBooks[bookId];
        if (loan) {
            if (loan.internal) {
                UI.notify(lang === 'en' ? `📖 ${loan.borrowerName} is reading it right now.` : `📖 Právě si ji čte ${loan.borrowerName}.`, true);
            } else {
                UI.notify(lang === 'en' ? '📤 The book is out on loan — it is not here to read.' : '📤 Kniha je zapůjčena mimo klášter — není tu ke čtení.', true);
            }
            return;
        }

        const hasEyeStrain = (typeof HealthSystem !== 'undefined') && HealthSystem.isActive('eye_strain');
        const timer = GameState.library.readingTimer;

        if (timer) {
            if (timer.bookId !== bookId) {
                // Jiná kniha, zatímco odpočet běží — odmítnout, ostatní jsou zamčené
                UI.notify(lang === 'en' ? 'Eyes too strained — finish the current book first.' : 'Oči jsou přepracované — nejprve dočti rozečtenou knihu.', true);
                return;
            }
            if (Date.now() < timer.endTime) {
                // Stejná kniha, odpočet ještě neskončil
                return;
            }
            // Odpočet vypršel — vyzvednutí, skutečné přečtení proběhne níže
            GameState.library.readingTimer = null;
            LibraryHelpers._doReadBook(bookId, book, lang);
            return;
        }

        if (hasEyeStrain && !GameState.library.readBooks.includes(bookId)) {
            // Beryllus/Oculi (knihovna-upgrade-tiers) — optická dvojice zmírňuje
            // 6h odpočet eye_strain. Oculi ho obejdou úplně, ale sklo je křehké
            // (3% šance zániku při každém použití). Beryllus jen zkrátí na 3h,
            // bez rizika — kámen se nerozbije.
            const hasOculi = (GameState.inventory['oculi'] || 0) > 0;
            const hasBeryllus = (GameState.inventory['beryllus'] || 0) > 0;

            if (hasOculi) {
                if (Math.random() < 0.03) {
                    Game.removeItem('oculi', 1);
                    const brokeMsg = Math.random() < 0.5
                        ? (lang === 'en' ? 'Your spectacles slipped and shattered on the flagstones.' : 'Brýle ti sklouzly a praskly o dlažbu.')
                        : (lang === 'en' ? 'Your spectacles have wandered off somewhere — perhaps a crow took them.' : 'Brýle se ti někde zatoulaly — možná je má vrána.');
                    UI.notifyPanel('👓💥 ' + brokeMsg, 'warning');
                    Game.addKronikaEntry('minor', '👓 Brýle při čtení přišly vniveč.', '👓 The spectacles were lost while reading.', '👓 Oculi lecturae perierunt.');
                }
                LibraryHelpers._doReadBook(bookId, book, lang);
                return;
            }

            // Spustit odpočet místo okamžitého čtení (jen pro NEpřečtené —
            // opakované čtení už přečtené knihy eye_strain neomezuje)
            const restMs = hasBeryllus ? 3 * 3600000 : 6 * 3600000;
            GameState.library.readingTimer = { bookId, startTime: Date.now(), endTime: Date.now() + restMs };
            Game.save();
            UI.notify(hasBeryllus
                ? (lang === 'en' ? '🥴 Eyes too strained to read quickly — the beryllus helps: 3 hours needed.' : '🥴 Oči jsou přepracované, beryllus čtení zkrátí — 3 hodiny.')
                : (lang === 'en' ? '🥴 Eyes too strained to read quickly — 6 hours needed.' : '🥴 Oči jsou přepracované, čtení potrvá — 6 hodin.'), true);
            if (typeof UI.renderLibrary === 'function') UI.renderLibrary();
            return;
        }

        LibraryHelpers._doReadBook(bookId, book, lang);
    },

    // Skutečné provedení čtení — původní obsah readBook(), beze změny.
    _doReadBook: function (bookId, book, lang) {
        if (!GameState.library.readBooks.includes(bookId)) {
            GameState.library.readBooks.push(bookId);
        }

        // unlocksTech: odemkni technologie při prvním přečtení
        if (book.unlocksTech && Array.isArray(book.unlocksTech)) {
            book.unlocksTech.forEach(techId => {
                if (!GameState.researchedTechs.includes(techId)) {
                    GameState.researchedTechs.push(techId);
                    const techObj = typeof TechTree !== 'undefined' ? TechTree.find(x => x.id === techId) : null;
                    const techName = techObj ? (lang === 'en' ? (techObj.name_en || techObj.name) : techObj.name) : techId;
                    NotificationSystem.panel('📚 ' + (lang === 'en' ? 'Discovered: ' : 'Poznáno: ') + techName, 'system');
                    Game.addKronikaEntry('important',
                        '📚 Studiem knihy poznáno: ' + techName,
                        '📚 Discovered through study: ' + techName,
                        '📚 Per librum cognitum: ' + techName
                    );
                }
            });
            // Recepty odemčené novým techem ať se objeví hned, ne až po dalším loadu
            if (typeof Game !== 'undefined' && Game.syncTechUnlocks) Game.syncTechUnlocks();
            // Re-render aktivního garden tabu pokud je Vinohrad otevřen
            if (typeof GardenSystem !== 'undefined' && GardenSystem._activeTab === 'vinohrad') {
                GardenSystem.renderVinohrad();
            }
        }

        // Show modal with book content — live chronicle gets the dedicated
        // page-turn reader (kronika-nasi-mrd, 28.8.2026), everything else
        // keeps the existing simple modal.
        if (book.isLiveChronicle) {
            UI.showChronicleReader(book);
        } else {
            UI.showBookModal(book);
        }

        Game.save();

        // Check Easter egg achievements
        LibraryHelpers.checkEasterEggs();

        // Scrinium: zkus odemknout Scrinium + označ folio jako nalezené
        if (typeof SecretsSystem !== 'undefined') {
            SecretsSystem.checkForbiddenUnlock();
            SecretsSystem.checkFolioDiscovery(bookId);
        }

        // Refresh library UI to update button text
        if (typeof UI.renderLibrary === 'function') {
            UI.renderLibrary();
        }
    },

    // Odemknutí knihy výzkumem (dříve než unlockDay)
    unlockBookByResearch: function (bookId) {
        const book = LibraryDB.books.find(b => b.id === bookId);
        if (!book || !book.unlockResearch) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';

        // Zkontroluj research
        const hasResearch = (GameState.inventory.research || 0) >= book.unlockResearch;
        if (!hasResearch) {
            UI.notify((lang === 'en'
                ? 'Not enough research points. Need: '
                : 'Nedostatek výzkumných bodů. Potřeba: ') + book.unlockResearch + ' ⚗️', true);
            return;
        }

        // Odečti research a odemkni
        Game.removeItem('research', book.unlockResearch);
        if (!GameState.library.unlockedBooks.includes(bookId)) {
            GameState.library.unlockedBooks.push(bookId);
            if (!GameState.library.acquisitionDates) GameState.library.acquisitionDates = {};
            GameState.library.acquisitionDates[bookId] = Date.now();
        }
        Game.save();
        NotificationSystem.panel('📚 ' + (lang === 'en' ? 'Book unlocked: ' : 'Kniha odemčena: ') + book.title, 'system');
        if (typeof UI.renderLibrary === 'function') UI.renderLibrary();
    },

    // Kontrola Easter eggs
    checkEasterEggs: function () {
        if (!GameState.library) return;

        EasterEggsDB.achievements.forEach(egg => {
            if (GameState.achievements.unlocked.includes(egg.id)) return;

            if (egg.condition()) {
                GameState.achievements.unlocked.push(egg.id);

                // Grant reward
                if (egg.reward.book) {
                    GameState.library.unlockedBooks.push(egg.reward.book);
                    if (!GameState.library.acquisitionDates) GameState.library.acquisitionDates = {};
                    GameState.library.acquisitionDates[egg.reward.book] = Date.now();
                    const eggBaseId = egg.id.split('_')[0]; // faust, complete, scholar...
                    const eggName = t(`library_lore.easter_eggs.${eggBaseId}_name`);
                    UI.notifyPanel(t('library_lore.easter_eggs.notify_found').replace('{name}', eggName || egg.name), 'system');
                }
                if (egg.reward.research) {
                    Game.addItem('research', egg.reward.research);
                }

                Game.save();
            }
        });
    },

    // Cena obchodu s Bartolomějem — stupně dle podílu odemčené knihovny (unlockedBooks/total).
    // Sjednocená škála pro scribeTrade i scribeTradeChoice (design rozhodnutí 26.8.2026).
    getScribePrice: function () {
        const total = (typeof LibraryDB !== 'undefined' && LibraryDB.books) ? LibraryDB.books.length : 0;
        const unlocked = (GameState.library && GameState.library.unlockedBooks) ? GameState.library.unlockedBooks.length : 0;
        const ratio = total > 0 ? unlocked / total : 0;
        if (ratio >= 0.90) return 50;
        if (ratio >= 0.75) return 34;
        if (ratio >= 0.50) return 24;
        if (ratio >= 0.25) return 16;
        return 10;
    },

    // Fyzická ochrana fondu — cluster-A-mrd (28.8.2026). Tři tiery, žádná
    // ukládaná per-knihu data — kdo je chráněný se počítá za běhu
    // (nejmenší kategorie, 'technical' bucket), stejná filozofie jako
    // signatura/secundo folio v katalog. modalu. Zuby (skutečné riziko
    // krádeže/nájezdu) přijdou později s C2/D2 — teď jen instalace.
    getSmallestCategory: function () {
        if (typeof LibraryDB === 'undefined' || !LibraryDB.books) return null;
        const counts = {};
        LibraryDB.books.forEach(b => { counts[b.category] = (counts[b.category] || 0) + 1; });
        let best = null, bestN = Infinity;
        Object.keys(counts).forEach(cat => {
            if (counts[cat] < bestN) { bestN = counts[cat]; best = cat; }
        });
        return best;
    },

    // Vrátí nejsilnější aktivní tier pro danou knihu, nebo null. Pořadí
    // síly: secreta (jen 'technical') > catena (nejmenší kategorie) >
    // anathema (celý fond). Používá se pro badge v seznamu i modalu.
    getBookProtection: function (book) {
        if (!book || !GameState.library || !GameState.library.protection) return null;
        const p = GameState.library.protection;
        if (p.secreta && book.category === 'technical') return 'secreta';
        if (p.catena && book.category === this.getSmallestCategory()) return 'catena';
        if (p.anathema) return 'anathema';
        return null;
    },

    applyAnathema: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.researchedTechs || !GameState.researchedTechs.includes('tech_anathema')) return;
        if (GameState.library.protection && GameState.library.protection.anathema) {
            UI.notify(lang === 'en' ? 'The curse is already written.' : 'Kletba už je napsaná.', true); return;
        }
        if ((GameState.inventory.anathema_ink || 0) < 1) {
            UI.notify(lang === 'en' ? 'Anathema Ink needed.' : 'Potřebuješ Kletebný inkoust.', true); return;
        }
        Game.removeItem('anathema_ink', 1);
        if (!GameState.library.protection) GameState.library.protection = {};
        GameState.library.protection.anathema = true;
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
            Game.addKronikaEntry('minor', '🖋️ Kletba proti zlodějům je vepsána do desek celého fondu.', '🖋️ A curse against thieves is inscribed into the boards of the whole collection.', '🖋️ Anathema scripta est.');
        }
        Game.save();
        UI.notify(lang === 'en' ? 'The curse is written. 🖋️' : 'Kletba je napsána. 🖋️');
    },

    applyCatena: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.researchedTechs || !GameState.researchedTechs.includes('tech_catena')) return;
        if (!GameState.library.protection || !GameState.library.protection.anathema) {
            UI.notify(lang === 'en' ? 'The curse must be written first.' : 'Nejdřív musí být napsaná kletba.', true); return;
        }
        if (GameState.library.protection.catena) {
            UI.notify(lang === 'en' ? 'The chains are already fitted.' : 'Řetězy už jsou osazené.', true); return;
        }
        if ((GameState.inventory.chain_lock || 0) < 1) {
            UI.notify(lang === 'en' ? 'A Chain and Lock is needed.' : 'Potřebuješ Řetěz a zámek.', true); return;
        }
        Game.removeItem('chain_lock', 1);
        const cat = this.getSmallestCategory();
        GameState.library.protection.catena = cat;
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
            const catName = t(`library_lore.categories.${cat}`);
            Game.addKronikaEntry('minor', '⛓️ Nejvzácnější svazky (' + catName + ') jsou přikovány k pultu.', '⛓️ The rarest volumes (' + catName + ') are chained to the lectern.', '⛓️ Catena imposita est.');
        }
        Game.save();
        UI.notify(lang === 'en' ? 'The chains are fitted. ⛓️' : 'Řetězy jsou osazené. ⛓️');
    },

    applyLibrariaSecreta: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.researchedTechs || !GameState.researchedTechs.includes('tech_libraria_secreta')) return;
        const rank = GameState.rank && GameState.rank.monastic;
        if (!(rank === 'armarius' || rank === 'prior')) {
            UI.notify(lang === 'en' ? 'Only the Armarius may seal this vault.' : 'Jen Armarius smí tenhle trezor uzamknout.', true); return;
        }
        if (!GameState.library.protection || !GameState.library.protection.catena) {
            UI.notify(lang === 'en' ? 'The chains must be fitted first.' : 'Nejdřív musí být osazené řetězy.', true); return;
        }
        if (GameState.library.protection.secreta) {
            UI.notify(lang === 'en' ? 'The vault is already sealed.' : 'Trezor už je uzamčen.', true); return;
        }
        if ((GameState.inventory.libraria_secreta_kit || 0) < 1) {
            UI.notify(lang === 'en' ? 'Vault Fittings needed — commission them from the Blacksmith.' : 'Potřebuješ Trezorové okování — objednej u Kováře.', true); return;
        }
        Game.removeItem('libraria_secreta_kit', 1);
        GameState.library.protection.secreta = true;
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
            Game.addKronikaEntry('important', '🗝️ Libraria Secreta je uzamčena. Dva klíče, dva strážci.', '🗝️ The Libraria Secreta is sealed. Two keys, two keepers.', '🗝️ Libraria secreta clausa est.');
        }
        Game.save();
        UI.notify(lang === 'en' ? 'The vault is sealed. 🗝️' : 'Trezor je uzamčen. 🗝️');
    },

    // Knižní nemocnice — D2 (cluster-D2-mrd, 28.8.2026). Vlhkost/prach jsou
    // hlavní hrozba pergamenu (§4D2 historický research), zima nejhorší.
    // Vlastní [jaro,léto,podzim,zima] mapování — Game._getApiarySeason()
    // vrací STRING ('winter' apod.), ne číselný index. POZOR: existující
    // ScavengeManager._seasonMult() dělá `arr[Game._getApiarySeason()]` na
    // plain poli — to je arr['winter'], vrací undefined, tichý no-op bug
    // (multiplikátor vždy 1). Nekopíruju to, tady je mapování přes
    // SEASON_IDX explicitně, ať D2 skutečně funguje.
    DAMAGE_THRESHOLD: 20,
    DEGRADE_BASE_RATE: 1.1, // %/den při neutrálním multiplikátoru (~90 dní plný rozpad)
    DEGRADE_SEASON_MOD: [0.7, 0.5, 1.0, 1.8], // jaro, léto, podzim, zima
    SEASON_IDX: { spring: 0, summer: 1, autumn: 2, winter: 3 },

    tickBookCondition: function () {
        if (!GameState.researchedTechs || !GameState.researchedTechs.includes('tech_conservatio')) return;
        const now = Date.now();
        if (now - (GameState.library.conditionLastTick || 0) < 24 * 60 * 60 * 1000) return;
        GameState.library.conditionLastTick = now;

        if (!GameState.library.bookCondition) GameState.library.bookCondition = {};
        const prot = GameState.library.protection || {};
        const seasonStr = (typeof Game !== 'undefined' && Game._getApiarySeason) ? Game._getApiarySeason() : 'summer';
        const seasonIdx = this.SEASON_IDX[seasonStr] ?? 1;
        const seasonMult = this.DEGRADE_SEASON_MOD[seasonIdx];

        (GameState.library.unlockedBooks || []).forEach(bookId => {
            if (!GameState.library.bookCondition[bookId]) {
                GameState.library.bookCondition[bookId] = { condition: 100, lastMaintained: now };
                return; // nová kniha ve fondu, tenhle den ještě nedegraduje
            }
            const book = LibraryDB.books.find(b => b.id === bookId);
            const cat = book ? book.category : null;
            // Libraria Secreta — uzamčeno, nečte se ledabyle, žádné opotřebení.
            if (prot.secreta && cat === 'technical') return;
            // Catena — přikováno, čte se opatrně na místě, pomalejší opotřebení.
            const catMod = (prot.catena && cat === prot.catena) ? 0.5 : 1.0;
            const c = GameState.library.bookCondition[bookId];
            c.condition = Math.max(0, c.condition - this.DEGRADE_BASE_RATE * seasonMult * catMod);
        });
        Game.save();
    },

    maintainLibrary: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.researchedTechs || !GameState.researchedTechs.includes('tech_conservatio')) return;
        if ((GameState.inventory.herb_blue || 0) < 2) {
            UI.notify(lang === 'en' ? 'Needs 2× Lavender.' : 'Potřebuješ 2× levandule.', true); return;
        }
        Game.removeItem('herb_blue', 2);
        const now = Date.now();
        let count = 0;
        Object.keys(GameState.library.bookCondition || {}).forEach(bookId => {
            const c = GameState.library.bookCondition[bookId];
            if (c.condition < 100) count++;
            c.condition = Math.min(100, c.condition + 30);
            c.lastMaintained = now;
        });
        Game.save();
        UI.notify(lang === 'en' ? `🌿 Fond aired and dusted. ${count} volumes eased.` : `🌿 Fond vyvětrán a oprášen. ${count} svazků ulehčeno.`);
    },

    repairBook: function (bookId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.researchedTechs || !GameState.researchedTechs.includes('tech_conservatio')) return;
        const c = GameState.library.bookCondition && GameState.library.bookCondition[bookId];
        if (!c || c.condition >= 100) return;
        if ((GameState.inventory.leather_cords || 0) < 1 || (GameState.inventory.linen_thread || 0) < 1) {
            UI.notify(lang === 'en' ? 'Needs Leather Cords + Linen Thread.' : 'Potřebuješ kožené řemínky + lněnou nit.', true); return;
        }
        Game.removeItem('leather_cords', 1);
        Game.removeItem('linen_thread', 1);
        c.condition = 100;
        c.lastMaintained = Date.now();
        Game.save();
        const book = LibraryDB.books.find(b => b.id === bookId);
        const title = book ? LibraryHelpers.bookTitle(book, lang) : bookId;
        UI.notify(lang === 'en' ? `📕 Repaired: "${title}".` : `📕 Opraveno: "${title}".`);
    },

    // Absenční výpůjčka — vyřešení splatnosti. Denní tick (mirror D2
    // vzoru), risk-roll podle lossChance uloženého při půjčce (Chronicon
    // strana). Vrácena → mizí ze zámku úplně. Ztracena → zůstává zamčená
    // (`lost:true`), NIKDY nemaže unlockedBooks (§7 bod 3) — jen čeká na
    // vykoupení přes Bartoloměje.
    //
    // Interní půjčky (mniši, 28.8.2026) sdílí STEJNOU `loanedBooks`
    // strukturu (`internal:true` místo `contactId`/`deposit`/`lossChance`)
    // — reuse soft-locku v readBook() beze změny. Větev tady: garantované
    // vrácení (žádné riziko, žádná ekonomika, žádný Chronicon), erudition
    // boost bratrovi místo influence/reputation.
    tickLoans: function () {
        const loans = GameState.library.loanedBooks;
        if (!loans) return;
        const now = Date.now();
        let _resolvedAny = false;   // save-coalesce (7.12.2026): save only when a loan was actually resolved
        Object.keys(loans).forEach(bookId => {
            const loan = loans[bookId];
            if (loan.lost || now < loan.dueAt) return; // ještě neni splatné, nebo už vyřešeno
            _resolvedAny = true;
            const book = LibraryDB.books.find(b => b.id === bookId);
            const lang = (GameState.settings && GameState.settings.language) || 'cs';
            const title = book ? LibraryHelpers.bookTitle(book, lang) : bookId;
            const titleCs = book ? LibraryHelpers.bookTitle(book, 'cs') : bookId;
            const titleEn = book ? LibraryHelpers.bookTitle(book, 'en') : bookId;
            const nameCs = LibraryHelpers.borrowerName(loan, 'cs');
            const nameEn = LibraryHelpers.borrowerName(loan, 'en');

            if (loan.internal) {
                const brother = (GameState.dormitorium && GameState.dormitorium.brothers || []).find(b => b.id === loan.brotherId);
                if (brother && brother.traits) {
                    if (typeof brother.traits.erudition === 'number') brother.traits.erudition = Math.min(100, brother.traits.erudition + 2);
                    if (typeof brother.traits.focus === 'number') brother.traits.focus = Math.min(100, brother.traits.focus + 1);
                }
                if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
                    Game.addKronikaEntry('minor', `📖 ${nameCs} vrací "${titleCs}" do knihovny.`, `📖 ${nameEn} returns "${titleEn}" to the library.`, `📖 Frater librum reddidit.`);
                }
                if (!GameState.library.loanHistory) GameState.library.loanHistory = [];
                GameState.library.loanHistory.push({
                    bookId: bookId, bookTitle: title, contactId: null, borrowerName: loan.borrowerName,
                    borrowerName_cs: nameCs, borrowerName_en: nameEn,
                    loanedAt: loan.loanedAt, resolvedAt: now, problem: false, internal: true,
                });
                if (GameState.library.loanHistory.length > 50) GameState.library.loanHistory.shift();
                delete loans[bookId];
                return;
            }

            const axis = loan.contactId === 'vrchnost' ? 'slechta' : loan.contactId === 'klaster' ? 'cirkev' : 'lidovost';
            const returned = Math.random() * 100 >= loan.lossChance;
            if (returned) {
                ScribeKit.unpackLoan(loan);
                if (typeof PersonaSystem !== 'undefined') {
                    if (PersonaSystem.addInfluence) PersonaSystem.addInfluence(loan.contactId, 3);
                    if (PersonaSystem.addReputation) PersonaSystem.addReputation(axis, 2);
                }
                if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
                    Game.addKronikaEntry('minor', `📥 "${titleCs}" se vrací od ${nameCs}, v pořádku.`, `📥 "${titleEn}" returns from ${nameEn}, unharmed.`, `📥 Liber restitutus est.`);
                }
                // Secundo Folio audit — Cluster B (knihovna-rozsireni-mrd,
                // 29.8.2026). Tichý roll při vrácení, žádná okamžitá reakce
                // (přesně jak fungovaly dobové audity). Nižší vztah = vyšší
                // riziko podvrhu, mirror lossChance logiky výš.
                const rel = Math.min(100, (GameState.contactRelation || {})[loan.contactId] || 0);
                const forgeryChance = Math.min(20, 6 + (100 - rel) * 0.14);
                if (Math.random() * 100 < forgeryChance) {
                    if (!GameState.library.suspectedForgery) GameState.library.suspectedForgery = {};
                    GameState.library.suspectedForgery[bookId] = {
                        contactId: loan.contactId, borrowerName: loan.borrowerName, deposit: loan.deposit || 0,
                        borrowerName_cs: nameCs, borrowerName_en: nameEn,
                    };
                }
                delete loans[bookId];
            } else {
                if (typeof PersonaSystem !== 'undefined') {
                    if (PersonaSystem.addInfluence) PersonaSystem.addInfluence(loan.contactId, -6);
                    if (PersonaSystem.addReputation) PersonaSystem.addReputation(axis, -4);
                }
                if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
                    Game.addKronikaEntry('important', `📕 "${titleCs}" se od ${nameCs} nevrátila.`, `📕 "${titleEn}" was never returned by ${nameEn}.`, `📕 Liber non rediit.`);
                }
                loan.lost = true;
            }
            if (!GameState.library.loanHistory) GameState.library.loanHistory = [];
            GameState.library.loanHistory.push({
                bookId: bookId, bookTitle: title, contactId: loan.contactId, borrowerName: loan.borrowerName,
                borrowerName_cs: nameCs, borrowerName_en: nameEn,
                loanedAt: loan.loanedAt, resolvedAt: now, problem: !returned,
            });
            if (GameState.library.loanHistory.length > 50) GameState.library.loanHistory.shift();
        });
        if (_resolvedAny) Game.save();
    },

    // Interní půjčky (mniši) — hák z CanonicalHours.triggerHour(), NE
    // Chronicon (čistě klášterní, 7×/den nezávislé kontroly namísto
    // týdenního tiku). Šance váží erudition traitem — motivovaně, ne
    // arbitrárně: učenější bratr sahá po knize častěji. Jen přiřazení
    // bratři (assignedTab != null) bez už běžící interní půjčky.
    // vypujcky-notifikace-mrd (29.8.2026) — brother už NEpůjčuje tiše na
    // pozadí. Vytváří čekající žádost (jeden slot, mirror Chronicon
    // pendingCtenar/pendingVypujcka), notifikace + modal (Odložit/Vyřešit
    // v ChroniconSystem.checkPendingAdvisory), skutečné schválení až
    // přes resolveInternalLoanRequest() z pultu v Knihovně.
    checkInternalLoanInterest: function () {
        if (!GameState.researchedTechs || !GameState.researchedTechs.includes('tech_lenten_reading')) return;
        if (!GameState.dormitorium || !GameState.dormitorium.brothers) return;
        if (!GameState.library || !GameState.library.unlockedBooks || GameState.library.unlockedBooks.length === 0) return;
        if (GameState.library.pendingInternalLoan) return; // jeden slot, stejně jako Chronicon
        if (!GameState.library.loanedBooks) GameState.library.loanedBooks = {};
        const loans = GameState.library.loanedBooks;
        const busyBrotherIds = new Set(Object.values(loans).filter(l => l.internal).map(l => l.brotherId));

        for (const brother of GameState.dormitorium.brothers) {
            if (!brother.assignedTab) continue;
            if (busyBrotherIds.has(brother.id)) continue;
            const erudition = (brother.traits && brother.traits.erudition) || 0;
            const chance = 0.02 + (erudition / 100) * 0.15;
            if (Math.random() >= chance) continue;

            const pool = GameState.library.unlockedBooks.filter(id => {
                if (loans[id]) return false;
                const prot = LibraryHelpers.getBookProtection ? LibraryHelpers.getBookProtection(LibraryDB.books.find(b => b.id === id)) : null;
                return prot !== 'catena' && prot !== 'secreta';
            });
            if (pool.length === 0) continue;

            const bookId = pool[Math.floor(Math.random() * pool.length)];
            const book = LibraryDB.books.find(b => b.id === bookId);
            const lang = (GameState.settings && GameState.settings.language) || 'cs';
            const title = book ? LibraryHelpers.bookTitle(book, lang) : bookId;
            const days = 1 + Math.floor(Math.random() * 3);
            const reqId = 'internal_loan_' + Date.now();

            GameState.library.pendingInternalLoan = {
                id: reqId, brotherId: brother.id, borrowerName: brother.name,
                bookId: bookId, bookTitle: title, days: days, requestedAt: Date.now(),
            };
            if (typeof NotificationSystem !== 'undefined' && NotificationSystem.pendingEvent) {
                NotificationSystem.pendingEvent({ id: reqId, icon: '📖', title: lang === 'en' ? `${brother.name} asks to read` : `${brother.name} žádá o čtení`, source: 'library_internal' });
            }
            if (typeof ChroniconSystem !== 'undefined') ChroniconSystem._advisoryShownThisSession = false; // ať se gate-modal ukáže i pro tohle
            Game.save();
            return; // jeden request za tick, ne víc bratrů najednou
        }
    },

    // Schválení/zamítnutí žádosti bratra o vnitřní půjčku, volané z pultu
    // v Knihovna→Výpůjčky. Zamítnutí NEMÁ dopad (aktivní rozhodnutí hráče,
    // stejná logika jako u Chronicon decline) — dopad má jen ignorování
    // (viz checkRequestExpiry).
    resolveInternalLoanRequest: function (choiceId) {
        const req = GameState.library.pendingInternalLoan;
        if (!req) return;
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (choiceId === 'approve') {
            if (!GameState.library.loanedBooks) GameState.library.loanedBooks = {};
            GameState.library.loanedBooks[req.bookId] = {
                internal: true, brotherId: req.brotherId, borrowerName: req.borrowerName,
                loanedAt: Date.now(), dueAt: Date.now() + req.days * 24 * 60 * 60 * 1000,
            };
            if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
                Game.addKronikaEntry('minor', `📖 ${req.borrowerName} si bere "${req.bookTitle}" ke čtení.`, `📖 ${req.borrowerName} takes "${req.bookTitle}" to read.`, `📖 Frater librum sumpsit.`);
            }
            UI.notify(lang === 'en' ? `Approved: ${req.borrowerName} takes the book.` : `Schváleno: ${req.borrowerName} si bere knihu.`);
        } else {
            UI.notify(lang === 'en' ? `Declined: ${req.borrowerName} does not take the book this time.` : `Zamítnuto: ${req.borrowerName} si knihu tentokrát nebere.`);
        }
        if (typeof NotificationSystem !== 'undefined' && NotificationSystem.resolvePendingEvent) NotificationSystem.resolvePendingEvent(req.id);
        GameState.library.pendingInternalLoan = null;
        Game.save();
    },

    // Časové okno na rozhodnutí — 8h základ + až +16h dle důvěry (0-100
    // škála: vztah u Chronicon kontaktu, loyalty u bratra). vypujcky-
    // notifikace-mrd (29.8.2026).
    getRequestWindowMs: function (trustScore) {
        const t = Math.max(0, Math.min(100, trustScore || 0));
        return (8 + (t / 100) * 16) * 60 * 60 * 1000;
    },

    // Expirace čekajících žádostí — hák z CanonicalHours.triggerHour(),
    // stejná kadence jako checkInternalLoanInterest (7×/den). Ignorování
    // MÁ dopad (na rozdíl od aktivního zamítnutí) — mirror "nechat
    // čekat je horší než rovnou odmítnout".
    checkRequestExpiry: function () {
        const now = Date.now();

        // Interní — expirace = tichý zánik + malý pokles mood bratra.
        const req = GameState.library && GameState.library.pendingInternalLoan;
        if (req) {
            const brother = (GameState.dormitorium && GameState.dormitorium.brothers || []).find(b => b.id === req.brotherId);
            const loyalty = (brother && brother.loyalty) || 0;
            const windowMs = this.getRequestWindowMs(loyalty);
            if (now - req.requestedAt > windowMs) {
                if (brother && typeof brother.mood === 'number') brother.mood = Math.max(0, brother.mood - 5);
                if (typeof NotificationSystem !== 'undefined' && NotificationSystem.resolvePendingEvent) NotificationSystem.resolvePendingEvent(req.id);
                GameState.library.pendingInternalLoan = null;
                Game.save();
            }
        }

        // Externí — jen kind ctenar/vypujcka (tenhle MRD), ne ostatní
        // Chronicon advisory typy (studovna/hospes/... beze změny).
        const adv = GameState.chroniconAdvisory;
        if (adv && adv.pending && (adv.pending.kind === 'ctenar' || adv.pending.kind === 'vypujcka')) {
            const entry = (GameState.pendingDecisionEvents || []).find(p => p.id === adv.activeId);
            if (entry) {
                const rel = Math.min(100, (GameState.contactRelation || {})[adv.pending.contactId] || 0);
                const windowMs = this.getRequestWindowMs(rel);
                if (now - entry.time > windowMs) {
                    const lang = (GameState.settings && GameState.settings.language) || 'cs';
                    const contactId = adv.pending.contactId;
                    // A request the player could not have accepted (missing room, tech,
                    // rank...) is not "ignored" — no penalty, only a note that the guest left.
                    const blocked = typeof ChroniconSystem !== 'undefined' && ChroniconSystem.getAdvisoryBlockers
                        && ChroniconSystem.getAdvisoryBlockers(adv.pending).length > 0;
                    if (typeof ChroniconSystem !== 'undefined' && ChroniconSystem._resolveAdvisory) {
                        ChroniconSystem._resolveAdvisory(adv.activeId, 'decline', lang);
                    }
                    if (blocked && typeof NotificationSystem !== 'undefined' && NotificationSystem.panel) {
                        NotificationSystem.panel(lang === 'en'
                            ? '📤 A request went unanswered — the monastery was not ready to receive it. The guest left, no harm done.'
                            : '📤 Žádost zůstala bez odpovědi — klášter na ni nebyl připraven. Host odešel, bez následků.', 'info');
                    }
                    // Extra penalizace za ignorování navrch normálního decline
                    // (ten sám dnes nemá žádný dopad — čekání a pak nic je horší).
                    if (!blocked && typeof PersonaSystem !== 'undefined' && contactId) {
                        if (PersonaSystem.addInfluence) PersonaSystem.addInfluence(contactId, -4);
                        const axis = contactId === 'vrchnost' ? 'slechta' : contactId === 'klaster' ? 'cirkev' : 'lidovost';
                        if (PersonaSystem.addReputation) PersonaSystem.addReputation(axis, -2);
                    }
                    Game.save();
                }
            }
        }
    },

    // Vykoupení ztracené knihy přes Bartoloměje — reuse jeho existující
    // cenové škály a měny (papír, ne groše — jeho vlastní ekonomika).
    // Dražší tier (×2) než náhodný obchod, protože shání konkrétní ztracený
    // titul, ne cokoliv volného.
    buybackLoanedBook: function (bookId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const loan = GameState.library.loanedBooks && GameState.library.loanedBooks[bookId];
        if (!loan || !loan.lost) return;
        const cost = (this.getScribePrice ? this.getScribePrice() : 10) * 2;
        if ((GameState.inventory.paper || 0) < cost) {
            UI.notify(lang === 'en' ? `Bartoloměj needs ${cost}× Paper to track it down.` : `Bartoloměj potřebuje ${cost}× papír, aby ji sehnal.`, true); return;
        }
        Game.removeItem('paper', cost);
        delete GameState.library.loanedBooks[bookId];
        Game.save();
        const book = LibraryDB.books.find(b => b.id === bookId);
        const title = book ? LibraryHelpers.bookTitle(book, lang) : bookId;
        UI.notify(lang === 'en' ? `🖋️ Bartoloměj found a replacement: "${title}".` : `🖋️ Bartoloměj sehnal náhradu: "${title}".`);
    },

    // Secundo Folio audit — vyřešení podezření. Konfrontovat = aktivní
    // rozhodnutí s dopadem (nepříjemná scéna, ale kompenzace zpět).
    // Nechat být = žádný ekonomický/vztahový dopad, ale kniha to nese na
    // sobě (D2 condition), + drobná odměna za všímavost. Cluster B
    // (knihovna-rozsireni-mrd, 29.8.2026).
    confrontForgery: function (bookId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const rec = GameState.library.suspectedForgery && GameState.library.suspectedForgery[bookId];
        if (!rec) return;
        const axis = rec.contactId === 'vrchnost' ? 'slechta' : rec.contactId === 'klaster' ? 'cirkev' : 'lidovost';
        if (typeof PersonaSystem !== 'undefined') {
            if (PersonaSystem.addInfluence) PersonaSystem.addInfluence(rec.contactId, -8);
            if (PersonaSystem.addReputation) PersonaSystem.addReputation(axis, -4);
        }
        if (rec.deposit > 0 && typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) {
            CellariumSystem.addGrose(rec.deposit, { title: lang === 'en' ? 'Forgery compensation' : 'Kompenzace za padělek', source: LibraryHelpers.borrowerName(rec, 'cs'), source_en: LibraryHelpers.borrowerName(rec, 'en') });
        }
        const book = LibraryDB.books.find(b => b.id === bookId);
        const titleCs = book ? LibraryHelpers.bookTitle(book, 'cs') : bookId;
        const titleEn = book ? LibraryHelpers.bookTitle(book, 'en') : bookId;
        if (typeof Game !== 'undefined' && Game.addKronikaEntry) {
            Game.addKronikaEntry('important', `⚖️ ${LibraryHelpers.borrowerName(rec, 'cs')} konfrontován kvůli "${titleCs}" — secundo folio nesedělo.`, `⚖️ ${LibraryHelpers.borrowerName(rec, 'en')} confronted over "${titleEn}" — the secundo folio did not match.`, `⚖️ Fraus deprehensa est.`);
        }
        delete GameState.library.suspectedForgery[bookId];
        Game.save();
        UI.notify(lang === 'en' ? `Confronted. ${rec.deposit}g compensation received.` : `Konfrontováno. Přijato ${rec.deposit}g náhrady.`);
    },

    ignoreForgery: function (bookId) {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const rec = GameState.library.suspectedForgery && GameState.library.suspectedForgery[bookId];
        if (!rec) return;
        if (!GameState.library.bookCondition) GameState.library.bookCondition = {};
        if (!GameState.library.bookCondition[bookId]) GameState.library.bookCondition[bookId] = { condition: 100, lastMaintained: Date.now() };
        GameState.library.bookCondition[bookId].condition = 10;
        Game.addItem('research', 5);
        delete GameState.library.suspectedForgery[bookId];
        Game.save();
        UI.notify(lang === 'en' ? 'Let it go. (+5 research, book quality suffered)' : 'Necháno být. (+5 výzkum, kniha na tom utrpěla)');
    },

    // NPC Písař - obchod
    scribeTrade: function () {
        const cost = LibraryHelpers.getScribePrice();

        // Check if player has enough
        if ((GameState.inventory.paper || 0) < cost) {
            UI.notify(t('library_lore.npc_scribe.err_paper'), true);
            return;
        }

        // Unlock random book — kontrola dostupnosti PŘED odebráním papíru
        // (bug fix 29.8.2026: dřív se papír odečetl vždy, i když už žádná
        // kniha nezbývala, a hráč nedostal nic zpátky).
        const locked = LibraryDB.books.filter(b =>
            !GameState.library.unlockedBooks.includes(b.id) &&
            b.unlockDay > 0 // Not special books
        );

        if (locked.length === 0) {
            UI.notify(t('library_lore.npc_scribe.notify_empty'));
            return;
        }

        // Remove items
        Game.removeItem('paper', cost);

        {
            const randomBook = locked[Math.floor(Math.random() * locked.length)];
            GameState.library.unlockedBooks.push(randomBook.id);
            if (!GameState.library.acquisitionDates) GameState.library.acquisitionDates = {};
            GameState.library.acquisitionDates[randomBook.id] = Date.now();

            GameState.library.scribeState.totalTrades++;
            GameState.library.scribeState.lastTrade = Date.now();

            // NOVÉ: vztah s Bartolomějem (Persona/Influentia) — +4 hlavní, +1 do scholars osy
            if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) {
                PersonaSystem.addInfluence('bartolomej', 4);
                PersonaSystem.addInfluence('scholars', 1);
            }

            // Trik pro získání názvu knihy rovnou ze slovníku
            const currentLang = (typeof GameState !== 'undefined' && GameState.settings && GameState.settings.language) || 'cs';
            const bookTitle = LibraryHelpers.bookTitle(randomBook, currentLang);

            UI.notifyPanel(`${t('library_lore.npc_scribe.notify_book')} "${bookTitle}"`, 'system');

            // NOVÉ: reakce písaře po obchodu (dosud nevyužitý dialog)
            const _loyaltyReady = GameState.library.scribeState.totalTrades >= 5
                && !GameState.library.scribeState.loyaltyShown;
            NotificationSystem.modal({
                icon: '🖋️',
                title: ScribeNPC.name,
                text: (currentLang === 'en' && ScribeNPC.dialogues.after_trade.text_en
                    ? ScribeNPC.dialogues.after_trade.text_en
                    : ScribeNPC.dialogues.after_trade.text).replace(/\n/g, '<br>'),
                choices: [{
                    label: (currentLang === 'en' && ScribeNPC.dialogues.after_trade.options_en
                        ? ScribeNPC.dialogues.after_trade.options_en[0]
                        : ScribeNPC.dialogues.after_trade.options[0]),
                    type: 'primary',
                    effect: _loyaltyReady ? function () { LibraryHelpers._showBartolomejLoyalty(); } : function () { }
                }]
            });
        } // end randomBook block

        Game.save();
        if (typeof UI.renderLibrary === 'function') {
            UI.renderLibrary();
        } else {
            UI.renderAll();
        }
    },

    // NPC Písař - výběr konkrétní knihy (odemčeno vztahem ≥25, MRD krok 3, cena dle getScribePrice())
    scribeTradeChoice: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const rel = (GameState.persona && GameState.persona.influence && GameState.persona.influence.bartolomej) || 0;
        if (rel < 25) {
            UI.notify(lang === 'en' ? 'The scribe does not yet trust thee enough.' : 'Písař ti ještě natolik nedůvěřuje.', true);
            return;
        }
        const CHOICE_COST = LibraryHelpers.getScribePrice();
        if ((GameState.inventory.paper || 0) < CHOICE_COST) {
            UI.notify(t('library_lore.npc_scribe.err_paper'), true);
            return;
        }
        const locked = LibraryDB.books.filter(b =>
            !GameState.library.unlockedBooks.includes(b.id) &&
            b.unlockDay > 0
        );
        if (locked.length === 0) {
            UI.notify(t('library_lore.npc_scribe.notify_empty'));
            return;
        }
        const bookChoices = locked.map(book => {
            const bookTitle = LibraryHelpers.bookTitle(book, lang);
            return {
                label: bookTitle,
                type: 'default',
                effect: function () {
                    Game.removeItem('paper', CHOICE_COST);
                    GameState.library.unlockedBooks.push(book.id);
                    if (!GameState.library.acquisitionDates) GameState.library.acquisitionDates = {};
                    GameState.library.acquisitionDates[book.id] = Date.now();
                    GameState.library.scribeState.totalTrades++;
                    GameState.library.scribeState.lastTrade = Date.now();
                    if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) {
                        PersonaSystem.addInfluence('bartolomej', 4);
                        PersonaSystem.addInfluence('scholars', 1);
                    }
                    UI.notifyPanel(`${t('library_lore.npc_scribe.notify_book')} "${bookTitle}"`, 'system');
                    Game.save();
                    if (typeof UI.renderLibrary === 'function') UI.renderLibrary(); else UI.renderAll();
                }
            };
        });
        bookChoices.push({
            label: lang === 'en' ? 'Never mind' : 'Nakonec ne',
            type: 'default',
            effect: function () { }
        });
        NotificationSystem.modal({
            icon: '🖋️',
            title: ScribeNPC.name,
            text: lang === 'en'
                ? `"This time... this time, choose for thyself. Thou hast earned it — bring me ${CHOICE_COST} sheets of paper, and name the book thou desirest."`
                : `"Tentokrát... tentokrát si vyber sám. Zasloužil sis to — dones mi ${CHOICE_COST} listů papíru a řekni, kterou knihu chceš."`,
            choices: bookChoices
        });
    },

    // NPC Písař - návštěva/rozhovor (dosud nevyužitý first_visit + random_wisdom dialog)
    scribeVisit: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        if (!GameState.library.scribeState.visited) {
            const fv = ScribeNPC.resolve(ScribeNPC.dialogues.first_visit);
            const useEn = lang === 'en' && fv.text_en;
            NotificationSystem.modal({
                icon: '🖋️',
                title: ScribeNPC.name,
                text: (useEn ? fv.text_en : fv.text).replace(/\n/g, '<br>'),
                choices: [
                    {
                        label: useEn ? fv.options_en[0] : fv.options[0],
                        type: 'primary',
                        effect: function () {
                            GameState.library.scribeState.visited = true;
                            Game.save();
                            LibraryHelpers._showRandomWisdom();
                        }
                    },
                    {
                        label: useEn ? fv.options_en[1] : fv.options[1],
                        type: 'default',
                        effect: function () {
                            GameState.library.scribeState.visited = true;
                            Game.save();
                        }
                    }
                ]
            });
        } else {
            LibraryHelpers._showRandomWisdom();
        }
    },

    // Pomocná: zobrazí náhodnou moudrost písaře
    _showRandomWisdom: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const lines = ScribeNPC.wisdom(lang);
        const idx = Math.floor(Math.random() * lines.length);
        NotificationSystem.modal({
            icon: '🖋️',
            title: ScribeNPC.name,
            text: lines[idx].replace(/\n/g, '<br>'),
            choices: [{ label: lang === 'en' ? 'Close' : 'Zavřít', type: 'default', effect: function () { } }]
        });
    },

    // NPC Písař - téma k rozhovoru (30 témat, denní limit 1×, checklist — MRD krok 4/5)
    scribeAskTopic: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const st = GameState.library.scribeState;
        if (!st.askedTopics) st.askedTopics = [];

        const DAY_MS = 24 * 3600000;
        if (st.lastTopicAt && (Date.now() - st.lastTopicAt) < DAY_MS) {
            UI.notify(lang === 'en' ? 'The scribe has said his piece for today. Return tomorrow.' : 'Písař dnes už řekl svoje. Vrať se zítra.', true);
            return;
        }

        const rel = (GameState.persona && GameState.persona.influence && GameState.persona.influence.bartolomej) || 0;
        const topics = ScribeNPC.topics.map(top => ScribeNPC.resolve(top)).filter(Boolean);
        const available = topics.filter(top =>
            rel >= top.minRelation && !ScribeNPC.wasAsked(st.askedTopics, top)
        );

        if (available.length === 0) {
            const anyLeft = topics.some(top => !ScribeNPC.wasAsked(st.askedTopics, top));
            UI.notify(anyLeft
                ? (lang === 'en' ? 'He has nothing more to say — thou must earn his trust further.' : 'Nemá teď co dodat — musíš si vysloužit víc jeho důvěry.')
                : (lang === 'en' ? "Thou hast heard all the scribe's tales." : 'Vyslechl jsi už všechny písařovy příběhy.'), true);
            return;
        }

        const topicChoices = available.map(top => ({
            label: lang === 'en' ? top.title_en : top.title,
            type: 'default',
            effect: function () {
                st.askedTopics.push(ScribeNPC.topicKey(top));
                st.lastTopicAt = Date.now();
                if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) {
                    PersonaSystem.addInfluence('bartolomej', 1);
                }
                Game.save();
                const isCapstoneTopic = (top.id === 't29' || top.id === 't30');
                const capstoneReady = isCapstoneTopic
                    && st.askedTopics.includes('t29') && ScribeNPC.wasAsked(st.askedTopics, topics.find(x => x.id === 't30'))
                    && !st.bartolomejSecretShown;
                NotificationSystem.modal({
                    icon: '🖋️',
                    title: ScribeNPC.name,
                    text: (lang === 'en' ? top.text_en : top.text).replace(/\n/g, '<br>'),
                    choices: [{
                        label: lang === 'en' ? 'Close' : 'Zavřít',
                        type: 'default',
                        effect: capstoneReady ? function () { LibraryHelpers._showBartolomejSecret(); } : function () { }
                    }]
                });
                if (typeof UI.renderLibrary === 'function') UI.renderLibrary();
            }
        }));

        NotificationSystem.modal({
            icon: '🖋️',
            title: ScribeNPC.name,
            text: lang === 'en' ? 'On what wouldst thou hear him speak?' : 'Na co se chceš zeptat?',
            choices: topicChoices
        });
    },

    // Uznání po 5. obchodu — jednorázové (MRD krok 5, totalTrades)
    _showBartolomejLoyalty: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        GameState.library.scribeState.loyaltyShown = true;
        Game.save();
        NotificationSystem.modal({
            icon: '🖋️',
            title: ScribeNPC.name,
            text: (lang === 'en'
                ? `*The scribe pauses mid-motion, setting down a book, and looks at thee longer than is his custom.*

"Five times now hast thou brought me thy paper, lad. Five times thou hast not complained of the price, five times thou hast waited till I finished speaking. ${ScribeNPC.pressStands() ? "Perhaps thou art no longer merely 'the printer'" : "Perhaps thou art no longer merely 'the one with the paper'"} — perhaps thou art simply the one who comes. That means something, even to an old man such as I."`
                : `*Písař na okamžik přestane rovnat knihy a podívá se na tebe déle, než je jeho zvykem.*

"Popáté už jsi mi donesl svůj papír, chlapče. Popáté sis nestěžoval na cenu, popáté jsi počkal, až domluvím. ${ScribeNPC.pressStands() ? "Možná už nejsi jen 'ten tiskař'" : "Možná už nejsi jen 'ten s tím papírem'"} — možná jsi prostě ten, co chodí. To už něco znamená, i pro starého muže, jako jsem já."`
            ).replace(/\n/g, '<br>'),
            choices: [{ label: lang === 'en' ? 'Close' : 'Zavřít', type: 'default', effect: function () { } }]
        });
    },

    // Kapitola/capstone — jednorázové odemčení po zeptání se na témata 29 i 30 (MRD krok 4)
    _showBartolomejSecret: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        GameState.library.scribeState.bartolomejSecretShown = true;
        if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addMilestone) {
            PersonaSystem.addMilestone('bartolomej_secret',
                'Bartoloměj ti svěřil svoje celoživotní tajemství.',
                'Bartoloměj entrusted thee with his lifelong secret.');
        }
        Game.save();
        NotificationSystem.modal({
            icon: '🖋️',
            title: ScribeNPC.name,
            text: (lang === 'en' ? `*The old scribe catches thee by the sleeve, his voice trembling more than usual.*

"It was Brother Prokop, my master, who taught me to hold a quill. Upon his deathbed, forty years past, he made me swear I would finish his final work by hand — ${ScribeNPC.pressStands() ? 'and never, so long as I lived, let it pass through any press' : 'my own hand, and never, so long as I lived, entrust it to another'}. It was a foolish vow, an old man's promise to a dying elder. But I have kept it. That manuscript lies locked in the lower drawer to this day, unfinished, for I never dared complete it myself after his death.

Now thou knowest, lad, ${ScribeNPC.pressStands() ? 'why thy press wounds me so' : 'why I sit here still, night after night'}. It is not the craft. It is a vow I made to a man who has not heard, these forty years, whether I keep it."`
                : `*Starý písař tě chytne za rukáv, hlas se mu chvěje víc než obvykle.*

"Byl to bratr Prokop, můj mistr, kdo mě naučil držet brk. Na smrtelné posteli, před čtyřiceti lety, mě přiměl přísahat, že dokončím jeho poslední dílo rukou — ${ScribeNPC.pressStands() ? 'a že ho nikdy, dokud budu živ, nenechám projít žádným lisem' : 'svou vlastní, a že ho nikdy, dokud budu živ, nesvěřím nikomu jinému'}. Byl to hloupý slib starého muže umírajícímu staršímu muži. Ale držel jsem ho. Ten rukopis leží dodnes zamčený ve spodní přihrádce, nedokončený, protože jsem se ho po jeho smrti nikdy neodvážil sám dopsat.

Teď víš, chlapče, ${ScribeNPC.pressStands() ? 'proč mě tvůj lis tolik bolí' : 'proč tu po nocích pořád sedím'}. Nejde o řemeslo. Jde o slib, který jsem dal muži, co už čtyřicet let neslyší, jestli ho držím."`).replace(/\n/g, '<br>'),
            choices: [{ label: lang === 'en' ? 'I will keep thy secret, master.' : 'Zachovám tvé tajemství, mistře.', type: 'primary', effect: function () { } }]
        });
    },

    // NPC Písař - živý rozhovor (Claude Haiku 4.5 přes Vercel /api/bartolomej-chat)
    // Denní kvóta → po vyčerpání výkonová degradace na bezplatnou _showRandomWisdom() (viz MRD)
    scribeAIChat: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const st = GameState.library.scribeState;
        if (!st.aiQuota) st.aiQuota = { count: 0, resetAt: 0 };
        const quota = st.aiQuota;
        const DAY_MS = 24 * 3600000;
        const DAILY_LIMIT = 8;

        if (Date.now() - quota.resetAt > DAY_MS) {
            quota.count = 0;
            quota.resetAt = Date.now();
            Game.save();
        }

        if (quota.count >= DAILY_LIMIT) {
            // Výkonová degradace — žádná tvrdá zeď, jen strohost + bezplatná vrstva
            UI.notify(lang === 'en'
                ? 'Dost pro dnešek, chlapče, jazyk mi už jen tak mele...'
                : 'Dost pro dnešek, chlapče, jazyk mi už jen tak mele...');
            LibraryHelpers._showRandomWisdom();
            return;
        }

        const remaining = DAILY_LIMIT - quota.count;
        NotificationSystem.modal({
            icon: '🖋️',
            title: ScribeNPC.name,
            text: `
                <div style="margin-bottom:8px; font-size:0.85rem; opacity:0.8;">
                    ${lang === 'en' ? `Ask him anything (${remaining} left today):` : `Zeptej se na cokoliv (zbývá ${remaining} dnes):`}
                </div>
                <textarea id="bartolomej-chat-input" rows="2" maxlength="300"
                    style="width:100%; box-sizing:border-box; padding:8px; border-radius:4px; border:1px solid var(--border-color); background:rgba(0,0,0,0.15); color:inherit; font-family:inherit;"
                    placeholder="${lang === 'en' ? 'Type your question...' : 'Napiš svou otázku...'}"></textarea>
                <button class="craft-btn" style="margin-top:8px;" onclick="LibraryHelpers.scribeAISend()">
                    ${lang === 'en' ? '📨 Send' : '📨 Odeslat'}
                </button>
                <div id="bartolomej-chat-reply" style="margin-top:10px; font-style:italic; min-height:20px;"></div>
            `,
            choices: [{ label: lang === 'en' ? 'Close' : 'Zavřít', type: 'default', effect: function () { } }]
        });
    },

    // Odešle zprávu z #bartolomej-chat-input na backend a zobrazí odpověď v modalu
    // Pomocná: sesbírá pár konkrétních faktů o hráči pro Bartolomějův kontext.
    // Jen typovaná pole (žádnej syrovej text) — backend je stejně znovu validuje.
    _gatherAIContext: function () {
        const daysPlayed = GameState.library && GameState.library.startDate
            ? Math.floor((Date.now() - GameState.library.startDate) / 86400000)
            : null;
        const weekday = (typeof TimeSys !== 'undefined') ? TimeSys.gameWeekday() : null; // 0=Ne...6=So, Europe/Prague
        return {
            rank: GameState.rank && GameState.rank.secular,
            daysPlayed: daysPlayed,
            religiousName: GameState.persona && GameState.persona.nameReligious,
            bartolomejRel: GameState.persona && GameState.persona.influence && GameState.persona.influence.bartolomej,
            booksRead: GameState.library && GameState.library.readBooks ? GameState.library.readBooks.length : null,
            hasReadRuralia: !!(GameState.library && GameState.library.readBooks && GameState.library.readBooks.includes('book_ruralia_apibus')),
            hasGrandHive: !!(GameState.apiary && GameState.apiary.some(function (h) { return h.grand; })),
            weekday: weekday,
            scribePrice: (typeof LibraryHelpers !== 'undefined') ? LibraryHelpers.getScribePrice() : null
        };
    },

    scribeAISend: function () {
        const lang = (GameState.settings && GameState.settings.language) || 'cs';
        const input = document.getElementById('bartolomej-chat-input');
        const replyEl = document.getElementById('bartolomej-chat-reply');
        if (!input || !replyEl) return;
        const message = input.value.trim();
        if (!message) return;

        replyEl.textContent = lang === 'en' ? 'He ponders...' : 'Přemýšlí...';
        input.disabled = true;

        fetch('/api/bartolomej-chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: message.slice(0, 300), lang, context: LibraryHelpers._gatherAIContext() })
        })
            .then(function (res) { return res.json(); })
            .then(function (data) {
                replyEl.textContent = data && data.reply
                    ? data.reply
                    : (lang === 'en' ? 'He falls silent.' : 'Odmlčí se.');

                if (data && !data.filtered) {
                    const st = GameState.library.scribeState;
                    if (!st.aiQuota) st.aiQuota = { count: 0, resetAt: Date.now() };
                    st.aiQuota.count++;
                    if (typeof PersonaSystem !== 'undefined' && PersonaSystem.addInfluence) {
                        PersonaSystem.addInfluence('bartolomej', 1);
                    }
                    Game.save();
                }
                input.disabled = false;
                input.value = '';
            })
            .catch(function () {
                replyEl.textContent = lang === 'en'
                    ? 'He falls silent — something interrupted him.'
                    : 'Odmlčí se — něco ho vyrušilo.';
                input.disabled = false;
            });
    },

    // ================================================
    // KATALOGIZAČNÍ SYSTÉM & FORMÁTOVÉ REGÁLY — Řád bratra Marka (M.A.R.C.)
    // katalogizace-mrd (2.9.2026) — přepis z návrhu (Bouvard), sjednoceno
    // s konvencí projektu (plain object místo ES6 class, tech gate na
    // tech_marc, opravená ekonomika přes CellariumSystem.addGrose, MARC/
    // RDA odkazy nahrazeny fiktivním "Řádem bratra Marka" — jediný
    // anachronismus-jako-vtip ve hře, backronym M.A.R.C. schovaný v
    // latinském jméně, ne přiznaný jako fakt.
    // ================================================
    LibraryCatalogSystem: {
        init: function () {
            if (!GameState.library) GameState.library = {};
            if (!GameState.library.cataloguedBooks) GameState.library.cataloguedBooks = {};
            if (typeof GameState.library.catalogExp !== 'number') GameState.library.catalogExp = 0;
            if (!GameState.library.shelves) {
                GameState.library.shelves = {
                    pluteus_inferior: [],
                    pluteus_medius: [],
                    pluteus_superior: [],
                    scrinium_parvum: [],
                };
            }
            if (!GameState.library.shelfUnits) {
                GameState.library.shelfUnits = { pluteus_inferior: 0, pluteus_medius: 0, pluteus_superior: 0, scrinium_parvum: 0 };
            }
        },

        // Efektivní kapacita = základ z LibraryDB (skromný, jen pár kusů) +
        // 5 za každý nainstalovaný kus koupeného/postaveného nábytku.
        // katalogizace-regaly-mrd (2.9.2026).
        SHELF_UNIT_CAPACITY: 5,
        getShelfCapacity: function (shelfId) {
            this.init();
            const base = (LibraryDB.shelves && LibraryDB.shelves[shelfId]) ? LibraryDB.shelves[shelfId].capacity : 0;
            const units = (GameState.library.shelfUnits && GameState.library.shelfUnits[shelfId]) || 0;
            return base + units * this.SHELF_UNIT_CAPACITY;
        },

        // Instalace koupeného kusu nábytku (item shelf_<shelfId> v inventáři)
        // — spotřebuje 1 kus, natrvalo zvýší kapacitu dané police o
        // SHELF_UNIT_CAPACITY. Žádný tech gate navíc — item samotný je
        // dostupný jen s tech_marc (req_tech na trhu / unlockTech u Truhláře).
        installShelfUnit: function (shelfId) {
            this.init();
            const lang = (GameState.settings && GameState.settings.language) || 'cs';
            const itemId = 'shelf_' + shelfId;
            if ((GameState.inventory[itemId] || 0) < 1) {
                UI.notify(lang === 'en' ? 'You have no such furniture to install.' : 'Nemáš takový kus nábytku k instalaci.', true);
                return;
            }
            Game.removeItem(itemId, 1);
            GameState.library.shelfUnits[shelfId] = (GameState.library.shelfUnits[shelfId] || 0) + 1;
            Game.save();
            const shelfName = (LibraryDB.shelves && LibraryDB.shelves[shelfId]) ? (lang === 'en' ? (LibraryDB.shelves[shelfId].name_en || LibraryDB.shelves[shelfId].name) : LibraryDB.shelves[shelfId].name) : shelfId;
            UI.notify(lang === 'en' ? `🔨 Installed: ${shelfName} (+${this.SHELF_UNIT_CAPACITY} capacity).` : `🔨 Nainstalováno: ${shelfName} (+${this.SHELF_UNIT_CAPACITY} kapacity).`);
        },

        getRanks: function () {
            return [
                { id: 'rank_novice', minExp: 0, title: 'Novic Armaria', title_en: 'Novice Cataloguer', icon: '🧑‍🦲', perk: 'Základní zkouška formátů a měření', perk_en: 'Basic exam of formats and measurement' },
                { id: 'rank_scriptor', minExp: 50, title: 'Scriptor Titulorum (Písař záhlaví)', title_en: 'Scriptor of Headings', icon: '📜', perk: 'Zpřístupněn Řád bratra Marka — ověřování autorské autority', perk_en: "Brother Marek's Order unlocked — verification of author authority" },
                { id: 'rank_bibliothecarius', minExp: 150, title: 'Bibliothecarius Ordinarius', title_en: 'Monastery Librarian', icon: '📘', perk: 'Odolnost fondu +25 % proti opotřebení', perk_en: 'Fond durability +25 % against wear' },
                { id: 'rank_magister', minExp: 300, title: 'Magister Registrorum', title_en: 'Master of Registers', icon: '🏛️', perk: 'Odolnost fondu +50 %, bonus +20 % k odměnám za výpůjčky', perk_en: 'Fond durability +50 %, +20 % bonus to loan rewards' },
                { id: 'rank_archon', minExp: 500, title: 'Vrchní Armarius Olomoucký', title_en: 'Grand Armarius 1465', icon: '👑', perk: 'Maximální prestiž fondu, zlaté pečetní razítko a trvalá ochrana', perk_en: 'Maximum fond prestige, golden seal stamp and permanent protection' },
            ];
        },

        getCurrentRank: function () {
            this.init();
            const exp = (GameState.library && GameState.library.catalogExp) || 0;
            const ranks = this.getRanks();
            let current = ranks[0];
            let next = null;
            for (let i = 0; i < ranks.length; i++) {
                if (exp >= ranks[i].minExp) { current = ranks[i]; next = ranks[i + 1] || null; }
            }
            return { current: current, next: next, exp: exp };
        },

        isCatalogued: function (bookId) {
            this.init();
            return !!(GameState.library && GameState.library.cataloguedBooks && GameState.library.cataloguedBooks[bookId]);
        },

        getCatalogRecord: function (bookId) {
            this.init();
            return this.isCatalogued(bookId) ? GameState.library.cataloguedBooks[bookId] : null;
        },

        // Zakládání do regálu — čistě organizační krok, ne "akce" ve
        // smyslu spotřeby zdrojů, proto bez vlastního tech-gate kontroly
        // (submitExam, co tohle volá, gate už má).
        shelveBook: function (bookId, targetShelfId) {
            this.init();
            const lang = (GameState.settings && GameState.settings.language) || 'cs';
            const catData = LibraryDB.getBookCatalogData ? LibraryDB.getBookCatalogData(bookId) : null;
            if (!catData) return { success: false, message: lang === 'en' ? 'Volume not found.' : 'Svazek nenalezen.' };

            const shelves = GameState.library.shelves;
            Object.keys(shelves).forEach(sKey => {
                if (Array.isArray(shelves[sKey])) shelves[sKey] = shelves[sKey].filter(id => id !== bookId);
            });

            // Kapacita — katalogizace-regaly-mrd (2.9.2026). Základ z
            // LibraryDB.shelves[].capacity + 5 za každý nainstalovaný kus
            // nábytku (getShelfCapacity). Dřív se nikde nevynucovalo, jen
            // zobrazovalo — teď skutečná mez, ať má nákup regálů smysl.
            if (!shelves[targetShelfId]) shelves[targetShelfId] = [];
            const cap = this.getShelfCapacity(targetShelfId);
            if (shelves[targetShelfId].length >= cap) {
                return {
                    success: false,
                    message: lang === 'en'
                        ? `⚠️ The shelf is full (${cap}/${cap}) — buy more furniture from the market or the Cabinetmaker.`
                        : `⚠️ Police je plná (${cap}/${cap}) — přikup nábytek na trhu nebo u Truhláře.`,
                };
            }
            shelves[targetShelfId].push(bookId);

            if (GameState.library.cataloguedBooks && GameState.library.cataloguedBooks[bookId]) {
                GameState.library.cataloguedBooks[bookId].shelfId = targetShelfId;
            }

            const targetShelf = LibraryDB.shelves ? LibraryDB.shelves[targetShelfId] : null;
            const isMatch = catData.format && catData.format.recommendedShelf === targetShelfId;

            let warnText = '';
            if (!isMatch) {
                if (catData.formatKey === 'folio' && targetShelfId === 'pluteus_superior') {
                    warnText = lang === 'en' ? ' ⚠️ Warning: a heavy folio (over 5 kg) bends the upper shelf boards!' : ' ⚠️ Varování: Těžký foliant (váha přes 5 kg) na horní polici prohýbá prkna!';
                } else if (catData.formatKey === 'duodecimo' && targetShelfId === 'pluteus_inferior') {
                    warnText = lang === 'en' ? ' ⚠️ Careful: a small pocket volume can be lost behind massive folios!' : ' ⚠️ Pozor: Drobný kapesní svazek se může ztratit za masivními folianty!';
                } else {
                    warnText = ` (${lang === 'en' ? 'Recommended shelf for this format' : 'Doporučený regál pro tento formát je'}: ${catData.format ? catData.format.shelfName : targetShelfId}).`;
                }
            }
            return {
                success: true,
                message: lang === 'en'
                    ? `📚 Volume "${catData.title}" filed on: ${targetShelf ? (targetShelf.name_en || targetShelf.name) : targetShelfId}.${warnText}`
                    : `📚 Svazek "${catData.title}" byl založen do: ${targetShelf ? targetShelf.name : targetShelfId}.${warnText}`,
            };
        },

        // Katalogizační zkouška — skutečná "akce", gate na tech_marc.
        // 4 kroky (I.–IV. dle Řádu bratra Marka), stejná logika jako
        // původní návrh, jen bez MARC 100/650 odkazů v textu.
        submitExam: function (bookId, chosenFormatKey, chosenHeading, chosenCategory, chosenShelfId) {
            this.init();
            const lang = (GameState.settings && GameState.settings.language) || 'cs';
            if (!GameState.researchedTechs || !GameState.researchedTechs.includes('tech_marc')) {
                return { success: false, message: lang === 'en' ? 'The Order of Brother Marek is not yet studied.' : 'Řád bratra Marka ještě není vyzkoumaný.' };
            }
            const expected = LibraryDB.getBookCatalogData ? LibraryDB.getBookCatalogData(bookId) : null;
            if (!expected) return { success: false, message: lang === 'en' ? 'Book not found.' : 'Kniha nenalezena.' };

            let score = 0;
            const totalSteps = 4;
            const details = [];

            if (chosenFormatKey === expected.formatKey) {
                score++;
                details.push(lang === 'en' ? 'I. ✓ Correct bibliographic format and sheet fold' : 'I. ✓ Správné určení bibliografického formátu a lomu archu');
            } else {
                details.push(lang === 'en'
                    ? `I. ✗ Wrong format (chosen ${chosenFormatKey}, actual: ${expected.formatKey} – ${expected.format.name})`
                    : `I. ✗ Chybný formát (zvoleno ${chosenFormatKey}, skutečnost: ${expected.formatKey} – ${expected.format.name})`);
            }

            if (chosenHeading && chosenHeading.trim().toLowerCase() === expected.author.trim().toLowerCase()) {
                score++;
                details.push(lang === 'en' ? "II. ✓ Correct unified author heading (Brother Marek's rule)" : 'II. ✓ Správná unifikovaná autorská autorita (dle bratra Marka)');
            } else {
                details.push(lang === 'en' ? `II. ✗ Author heading was not exact (author: ${expected.author})` : `II. ✗ Autorské záhlaví nebylo přesné (autor: ${expected.author})`);
            }

            if (chosenCategory === expected.category) {
                score++;
                details.push(lang === 'en' ? "III. ✓ Correct subject classification (Brother Marek's rule)" : 'III. ✓ Správné věcné zařazení do oborového třídníku (dle bratra Marka)');
            } else {
                details.push(lang === 'en' ? `III. ✗ Wrong subject class (belongs to: ${expected.category})` : `III. ✗ Chybná oborová třída (patří do: ${expected.category})`);
            }

            if (chosenShelfId === (expected.format && expected.format.recommendedShelf)) {
                score++;
                details.push(lang === 'en' ? `IV. ✓ Correct format shelving (${expected.format.shelfName})` : `IV. ✓ Vzorové formátové založení do regálu (${expected.format.shelfName})`);
            } else {
                details.push(lang === 'en' ? `IV. ~ Book filed at ${chosenShelfId} (recommended: ${expected.format ? expected.format.recommendedShelf : ''})` : `IV. ~ Kniha založena do ${chosenShelfId} (doporučeno: ${expected.format ? expected.format.recommendedShelf : ''})`);
            }

            const ratio = score / totalSteps;
            let expEarned = 15, researchReward = 5, groshenReward = 5;
            let ratingTitle = lang === 'en' ? 'Satisfactory record' : 'Uspokojivá evidence';
            if (ratio === 1.0) {
                expEarned = 40; researchReward = 15; groshenReward = 20;
                ratingTitle = lang === 'en' ? '🌟 A flawless, masterful cataloguing (Optimum Armarii)' : '🌟 Dokonalá mistrovská katalogizace (Optimum Armarii)';
            } else if (ratio >= 0.75) {
                expEarned = 25; researchReward = 10; groshenReward = 12;
                ratingTitle = lang === 'en' ? '✓ A proper and accurate bibliographic record' : '✓ Řádná a přesná bibliografická evidence';
            }

            const record = {
                formatKey: chosenFormatKey, shelfId: chosenShelfId, cataloguedAt: Date.now(),
                score: score, maxScore: totalSteps, ratingTitle: ratingTitle,
                callNumber: expected.callNumber, signatureBartolomej: expected.signatureBartolomej,
                verifiedBy: 'Armarius 1465',
            };
            GameState.library.cataloguedBooks[bookId] = record;
            GameState.library.catalogExp = (GameState.library.catalogExp || 0) + expEarned;
            const shelfResult = this.shelveBook(bookId, chosenShelfId);
            if (!shelfResult.success) {
                details.push(shelfResult.message);
                record.shelfId = null;
            }

            if (typeof Game !== 'undefined' && Game.addItem) Game.addItem('research', researchReward);
            if (groshenReward > 0 && typeof CellariumSystem !== 'undefined' && CellariumSystem.addGrose) {
                CellariumSystem.addGrose(groshenReward, {
                    title: lang === 'en' ? 'Cataloguing fee' : 'Katalogizační poplatek',
                    source: lang === 'en' ? 'Brother Marek' : 'Bratr Marek',
                    source_en: 'Brother Marek',
                });
            }
            Game.save();

            return { success: true, score: score, totalSteps: totalSteps, expEarned: expEarned, researchReward: researchReward, groshenReward: groshenReward, ratingTitle: ratingTitle, details: details, record: record, expected: expected };
        },
    },
};

// ================================================
// 8. LENDING COUNTER MECHANICS & 1970s LIBRARIAN DESK UI
// ================================================

(function () {
    class LibraryManager {
        constructor() {
            this.init();
        }

        init() {
            if (!window.GameState) return;
            if (!window.GameState.library) {
                window.GameState.library = {};
            }
            if (!window.GameState.library.loans) {
                window.GameState.library.loans = [];
            }
            if (!window.GameState.library.activeVisitor) {
                window.GameState.library.activeVisitor = null;
            }
            if (!window.GameState.library.hospital) {
                window.GameState.library.hospital = { totalDamaged: 0, dustyBooks: 0, damagedBindings: 0 };
            }
            if (!window.GameState.library.history) {
                window.GameState.library.history = [];
            }
        }

        getActiveVisitor() {
            this.init();
            return window.GameState.library.activeVisitor;
        }

        getVisitorById(visitorId) {
            const active = this.getActiveVisitor();
            if (active && active.id === visitorId) return active;
            return null;
        }

        spawnVisitor() {
            this.init();
            const possibleVisitors = [
                { id: 'v_' + Date.now(), name: 'Bratr Prokulus', role: 'Novic / Iluminátor', avatar: '🧑‍🦲', requestText: 'Hledám spis o barvení roun a miniu pro chystaný žaltář. Slibuji, že nezanechám kaňky!', requestedTopic: 'Teologie', patience: 'Vysoká (Stoická pokora)', reward: '5× Křída', quote70s: '„Průkazku mám pod kutnou, otče knihovníku!“', rewardGroshen: 5 },
                { id: 'v_' + Date.now(), name: 'Bratr Nezamysl', role: 'Bylinkář', avatar: '🌿', requestText: 'Potřebuji Mattioliho přepis nebo herbář o léčbě zimnice. Mám rýmu a spěchám k záhonům.', requestedTopic: 'Lékařství', patience: 'Střední (Něco bublá v kotli)', reward: '3× Pelyněk', quote70s: '„Vypůjčím si to do pátku, než uschne třezalka.“', rewardGroshen: 8 },
                { id: 'v_' + Date.now(), name: 'Pan Hynek z Poděbrad', role: 'Šlechtic / Patron', avatar: '⚔️', requestText: 'Zapůjčte mi rytířskou kroniku a rodokmen na 14 dní! A žádné zbytečné papírování.', requestedTopic: 'Historie', patience: 'Nízká (Netrpělivý zeman)', reward: '25× Groš', quote70s: '„Mám přednostní právo šlechty z roku 1380!“', rewardGroshen: 25 },
                { id: 'v_' + Date.now(), name: 'Opat Bernard', role: 'Opat kláštera', avatar: '👑', requestText: 'Přines mi řeholi svatého Benedikta pro kontrolu kapitulní síně. A utři prach na hřbetu!', requestedTopic: 'Řehole', patience: 'Nespěchá (Najde každou kaňku)', reward: 'Přízeň Opata', quote70s: '„Ticho v knižnici! Kde je výpůjční matrika?!“', rewardGroshen: 15 },
                { id: 'v_' + Date.now(), name: 'Poutník Jan', role: 'Cestovatel z Itálie', avatar: '🎒', requestText: 'Máte mapu střední Evropy nebo ptolemaiovský atlas? Platím zlatem i exotickým kořením.', requestedTopic: 'Geografie', patience: 'Střední (Chystá mulu na cestu)', reward: '1× Neznámá substance', quote70s: '„V Benátkách máme na kartičky razítka z mosazi!“', rewardGroshen: 20 },
                { id: 'v_' + Date.now(), name: 'Měšťanka Kateřina', role: 'Olomoucká kupcová', avatar: '👵', requestText: 'Hledám modlitební knížku pro dceru a herbář na bolavá kolena. Nemáte něco veselého?', requestedTopic: 'Lékařství', patience: 'Vysoká (Povídat si chce)', reward: '12× Groš', quote70s: '„Za mých mladých let se půjčovalo bez zálohy!“', rewardGroshen: 12 },
                { id: 'v_' + Date.now(), name: 'Student Baltazar', role: 'Scholastik z Prahy', avatar: '📜', requestText: 'Chystám disputaci o Aristotelovi. Potřebuji jakýkoliv filozofický traktát do zítřka!', requestedTopic: 'Teologie', patience: 'Nízká (Zkouška ho čeká)', reward: '8× Groš', quote70s: '„Propásl jsem otvírací dobu scriptoria!“', rewardGroshen: 8 }
            ];

            const chosen = possibleVisitors[Math.floor(Math.random() * possibleVisitors.length)];
            window.GameState.library.activeVisitor = chosen;
            return chosen;
        }

        getInternalLoans() {
            this.init();
            return (window.GameState.library.loans || []).filter(l => l.type === 'internal' && !l.returned);
        }

        getExternalLoans() {
            this.init();
            return (window.GameState.library.loans || []).filter(l => l.type === 'external' && !l.returned);
        }

        getRecentHistory() {
            this.init();
            return (window.GameState.library.history || []).slice(-5).reverse();
        }

        getHospitalStatus() {
            this.init();
            return window.GameState.library.hospital || { totalDamaged: 0, dustyBooks: 0, damagedBindings: 0 };
        }

        getAvailableBooks() {
            if (window.LibraryDB && window.LibraryDB.books) {
                const loans = (window.GameState && window.GameState.library && window.GameState.library.loans) || [];
                const loanedBookIds = loans.filter(l => !l.returned).map(l => l.bookId);
                return window.LibraryDB.books.filter(b => !loanedBookIds.includes(b.id));
            }
            return [
                { id: 'book_1', title: 'Regula Benedicti', topic: 'Řehole' },
                { id: 'book_2', title: 'Mattioliho Herbář', topic: 'Lékařství' },
                { id: 'book_3', title: 'Olomoucký Kropáč', topic: 'Historie' },
                { id: 'book_4', title: 'Klaudyánova mapa', topic: 'Geografie' }
            ];
        }

        executeLend(visitorId, bookId) {
            this.init();
            const visitor = this.getVisitorById(visitorId);
            if (!visitor) return { success: false, message: 'Žadatel nečeká u okénka.' };

            const books = this.getAvailableBooks();
            const book = books.find(b => b.id === bookId);
            if (!book) return { success: false, message: 'Svazek není k dispozici.' };

            const isExternal = visitor.role && (visitor.role.includes('Šlechtic') || visitor.role.includes('Cestovatel') || visitor.role.includes('Patron') || visitor.role.includes('Měšťanka'));
            const loan = {
                id: 'loan_' + Date.now(),
                bookId: book.id,
                bookTitle: book.title,
                borrowerId: visitor.id,
                borrowerName: visitor.name,
                borrowerRole: visitor.role,
                type: isExternal ? 'external' : 'internal',
                daysRemaining: isExternal ? 14 : 7,
                returned: false,
                date: new Date().toLocaleDateString('cs-CZ'),
                stamped: true
            };

            window.GameState.library.loans.push(loan);
            window.GameState.library.history.push(loan);
            window.GameState.library.activeVisitor = null;

            if (visitor.rewardGroshen && window.GameState.economy) {
                window.GameState.economy.groshen = (window.GameState.economy.groshen || 0) + visitor.rewardGroshen;
            }

            return { success: true, message: `📖 Svazek "${book.title}" byl řádně stvrzen razítkem a zapůjčen čtenáři ${visitor.name}.` };
        }

        rejectVisitor(visitorId) {
            this.init();
            window.GameState.library.activeVisitor = null;
            return { success: true, message: 'Žadatel byl odmítnut s knihovním razítkem "ZAMÍTNUTO" a odešel od okénka.' };
        }

        returnBook(loanId) {
            this.init();
            const loan = (window.GameState.library.loans || []).find(l => l.id === loanId);
            if (!loan) return { success: false, message: 'Výpůjčka nenalezena.' };

            loan.returned = true;
            return { success: true, message: `📖 Svazek "${loan.bookTitle}" byl převzat, zkontrolován na skvrny a založen do skříně.` };
        }

        sendRemindMessenger(loanId) {
            this.init();
            const loan = (window.GameState.library.loans || []).find(l => l.id === loanId);
            if (!loan) return { success: false, message: 'Výpůjčka nenalezena.' };
            return { success: true, message: `✉️ Klášterní posel vyrazil za ${loan.borrowerName} s připomínacím pergamenem a výzvou k navrácení svazku "${loan.bookTitle}".` };
        }

        dustBooks() {
            this.init();
            if (window.GameState.library.hospital) {
                window.GameState.library.hospital.totalDamaged = 0;
                window.GameState.library.hospital.dustyBooks = 0;
                window.GameState.library.hospital.damagedBindings = 0;
            }
            return { success: true, message: '🌿 Oprášil jste a vyvětral zaprášené svazky pelyňkovým smatlákem.' };
        }
    }

    window.LibraryManager = new LibraryManager();
})();

window.renderLendingWindowUI = function () {
    const activeVisitor = window.LibraryManager ? window.LibraryManager.getActiveVisitor() : null;
    const internalLoans = window.LibraryManager ? window.LibraryManager.getInternalLoans() : [];
    const externalLoans = window.LibraryManager ? window.LibraryManager.getExternalLoans() : [];
    const recentHistory = window.LibraryManager ? window.LibraryManager.getRecentHistory() : [];
    const hospital = window.LibraryManager ? window.LibraryManager.getHospitalStatus() : { totalDamaged: 0, dustyBooks: 0, damagedBindings: 0 };

    const inventory = (window.GameState && window.GameState.inventory) ? window.GameState.inventory : {};
    const herbQty = (inventory['herbs'] || inventory['herb_green'] || inventory['wormwood'] || 19);
    const groshen = (window.GameState && window.GameState.economy) ? (window.GameState.economy.groshen || 0) : 100;

    const slogans70s = [
        "🔕 TICHO V KNIŽNICI! • Mastné prsty od sádla přísně zakázány!",
        "📜 Vrátit do 14 dnů nebo pokuta 2 svíce & 5 otčenášů!",
        "🗄️ Ztráta kartičky = povinný přepis řehole sv. Benedikta!",
        "🍵 Zákaz pití piva a medoviny nad pergamenovými rukopisy!",
        "🏷️ Každý svazek musí mít razítko Armaria a inventární číslo 1465!"
    ];
    const slogan = slogans70s[Math.floor(Math.random() * slogans70s.length)];

    return `
        <div class="space-y-6 font-serif text-amber-950 select-none">
            
            <!-- 1970s Librarian Retro Header Slogan & Counter Badge -->
            <div class="bg-gradient-to-r from-[#2c2018] via-[#3d2d22] to-[#2c2018] text-amber-100 p-3 rounded-lg border-2 border-[#5a4432] shadow-md flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                    <span class="text-xl animate-pulse">🔕</span>
                    <div>
                        <div class="text-xs font-bold tracking-widest uppercase text-amber-300">Pult Knihovníka • Armarius Olomucensis 1465</div>
                        <div class="text-[11px] text-amber-200/90 italic font-sans">${slogan}</div>
                    </div>
                </div>
                <div class="flex items-center gap-2 text-xs font-sans">
                    <span class="bg-[#1b140e] px-2.5 py-1 rounded border border-amber-700/50 text-amber-300 font-bold">
                        💰 ${groshen} Grošů
                    </span>
                    <span class="bg-[#1b140e] px-2.5 py-1 rounded border border-amber-700/50 text-amber-200">
                        📋 Výpůjček: <strong>${internalLoans.length + externalLoans.length}</strong>
                    </span>
                </div>
            </div>

            <!-- MAIN DESK WORKSPACE - Tactile 3D Wood Desk -->
            <div class="relative bg-[#251b14] border-4 border-[#17100b] rounded-2xl p-5 shadow-2xl overflow-hidden text-amber-100" 
                 style="background-image: radial-gradient(circle at 50% 30%, #3a2b20 0%, #1c140e 100%);">
                
                <!-- Desk Surface Header -->
                <div class="flex items-center justify-between border-b border-amber-800/40 pb-3 mb-4">
                    <div class="flex items-center gap-2">
                        <span class="text-2xl">🏛️</span>
                        <div>
                            <h3 class="text-base font-bold tracking-wider text-amber-200 uppercase drop-shadow-sm">Pracovní Stůl Armaria</h3>
                            <div class="text-[10px] text-amber-500/80 font-sans tracking-wide">Výpůjční okénko, lístková kartotéka & razítkovací poduška</div>
                        </div>
                    </div>
                    <div class="hidden sm:flex items-center gap-1.5 bg-[#140e0a] px-3 py-1 rounded-full border border-amber-800/60 text-[11px] text-amber-300">
                        <span>👤 Knihovník:</span>
                        <strong class="text-amber-100">Bratr Armarius</strong>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch min-h-[260px]">
                    
                    <!-- LEFT: Visitor Window -->
                    <div class="lg:col-span-5 bg-[#120c08] border-2 border-[#423223] rounded-xl p-4 flex flex-col justify-between items-center relative shadow-inner overflow-hidden">
                        
                        <div class="absolute inset-0 pointer-events-none opacity-30 flex justify-around">
                            <div class="w-1.5 bg-gradient-to-b from-stone-900 via-amber-950 to-stone-900 h-full"></div>
                            <div class="w-1.5 bg-gradient-to-b from-stone-900 via-amber-950 to-stone-900 h-full"></div>
                            <div class="w-1.5 bg-gradient-to-b from-stone-900 via-amber-950 to-stone-900 h-full"></div>
                        </div>

                        <div class="z-10 w-full flex flex-col items-center justify-center my-auto py-1">
                            ${activeVisitor ? `
                                <div class="w-full text-center">
                                    <div class="relative inline-block cursor-pointer group" onclick="window.LibraryUI && window.LibraryUI.inspectVisitor && window.LibraryUI.inspectVisitor('${activeVisitor.id}')">
                                        <div class="w-20 h-20 rounded-full bg-[#2a1d15] border-2 border-amber-500/80 flex items-center justify-center text-4xl shadow-xl mb-1 transition-transform group-hover:scale-105">
                                            ${activeVisitor.avatar || '🧙‍♂️'}
                                        </div>
                                        <span class="absolute -bottom-1 -right-1 bg-amber-500 text-amber-950 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-200 shadow">
                                            Čtenář
                                        </span>
                                    </div>

                                    <div class="font-bold text-amber-100 text-base tracking-wide mt-2">${activeVisitor.name}</div>
                                    <div class="text-xs text-amber-400/90 italic font-sans">${activeVisitor.role || 'Žadatel o rukopis'}</div>
                                    
                                    ${activeVisitor.quote70s ? `
                                        <div class="text-[11px] text-amber-300/80 italic font-sans my-1 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/30">
                                            ${activeVisitor.quote70s}
                                        </div>
                                    ` : ''}

                                    <div class="mt-2.5 bg-[#221811] border border-amber-700/60 rounded-lg p-2.5 text-xs text-amber-200/90 text-left shadow-md relative">
                                        <div class="flex justify-between items-center mb-1">
                                            <span class="text-[10px] font-bold text-amber-400 uppercase tracking-wide">Žádost:</span>
                                            <span class="text-[10px] bg-amber-900/60 text-amber-200 px-1.5 py-0.2 rounded border border-amber-700/40">
                                                Téma: ${activeVisitor.requestedTopic || 'Všeobecné'}
                                            </span>
                                        </div>
                                        <div class="italic leading-snug">"${activeVisitor.requestText || 'Hledám vhodný svazek...'}"</div>
                                        <div class="mt-2 pt-1 border-t border-amber-800/40 flex justify-between items-center text-[10px] text-amber-400/80">
                                            <span>Trpělivost: <strong>${activeVisitor.patience || 'Vysoká'}</strong></span>
                                            <span class="text-emerald-400 font-bold">Odměna: ${activeVisitor.reward || 'Svíčka & Groš'}</span>
                                        </div>
                                    </div>

                                    <div class="mt-3 flex gap-2 w-full">
                                        <button onclick="window.LibraryUI && window.LibraryUI.lendBookToVisitor && window.LibraryUI.lendBookToVisitor('${activeVisitor.id}')" 
                                                class="flex-1 py-2 bg-gradient-to-r from-amber-800 to-amber-700 hover:from-amber-700 hover:to-amber-600 text-amber-100 text-xs font-bold rounded-lg border border-amber-500/60 shadow-lg transition flex items-center justify-center gap-1.5">
                                            📖 Vydat svazek
                                        </button>
                                        <button onclick="window.LibraryUI && window.LibraryUI.rejectVisitor && window.LibraryUI.rejectVisitor('${activeVisitor.id}')" 
                                                class="py-2 px-3 bg-red-950/60 hover:bg-red-900/80 text-red-200 text-xs font-bold rounded-lg border border-red-800/60 shadow transition flex items-center justify-center gap-1"
                                                title="ZAMÍTNUTO">
                                            ❌ Zamítnout
                                        </button>
                                    </div>
                                </div>
                            ` : `
                                <div class="text-center py-4">
                                    <div class="text-5xl opacity-25 mb-2 animate-pulse">🪟</div>
                                    <div class="text-sm font-bold text-amber-300">Okénko je prázdné</div>
                                    <div class="text-xs text-amber-400/60 font-sans italic mt-1 max-w-[200px] mx-auto">
                                        Žádný čtenář nenechává svou výpůjční kartu u okénka. Zazvoňte na zvoneček!
                                    </div>

                                    <button onclick="window.LibraryUI && window.LibraryUI.ringLendingBell && window.LibraryUI.ringLendingBell()" 
                                            class="mt-4 px-4 py-2.5 bg-gradient-to-r from-amber-700 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-amber-950 font-bold text-xs rounded-xl border-2 border-amber-400 shadow-xl transition-all transform active:scale-95 flex items-center justify-center gap-2 mx-auto">
                                        <span class="text-base">🔔</span>
                                        <span>ZAZVONIT NA PULT (Přivolat čtenáře)</span>
                                    </button>
                                </div>
                            `}
                        </div>

                        <div class="w-full bg-[#1b120a] border-t border-amber-900/60 p-1.5 text-center text-[10px] text-amber-500/70 font-sans rounded-b">
                            📍 Výpůjční pult • Klášterní Armaria Olomouc
                        </div>
                    </div>

                    <!-- RIGHT: 4 Retro 1970s Style Interactive Desk Tools -->
                    <div class="lg:col-span-7 flex flex-col justify-between gap-3">
                        
                        <!-- Tool 1: Card Catalog Drawer -->
                        <button onclick="window.LibraryUI && window.LibraryUI.openCatalogForLending && window.LibraryUI.openCatalogForLending()" 
                                class="group relative bg-gradient-to-r from-[#382a1e] via-[#2d2117] to-[#251a11] hover:from-[#483727] hover:to-[#33251a] border-2 border-amber-700/60 hover:border-amber-400 rounded-xl p-3 text-left transition-all shadow-md flex items-center justify-between">
                            <div class="flex items-center gap-3.5">
                                <div class="w-10 h-10 rounded-lg bg-[#1a120b] border border-amber-600/50 flex items-center justify-center text-xl shadow-inner group-hover:scale-105 transition-transform">
                                    🗄️
                                </div>
                                <div>
                                    <div class="text-xs font-bold text-amber-200 group-hover:text-amber-100 uppercase tracking-wide flex items-center gap-2">
                                        <span>1. Lístková Kartotéka Rukopisů</span>
                                        <span class="text-[9px] bg-amber-900/80 text-amber-300 px-1.5 py-0.2 rounded border border-amber-700">Dřevěná zásuvka</span>
                                    </div>
                                    <div class="text-[11px] text-amber-400/80 font-sans mt-0.5">
                                        Otevřít katalogové lístky, vyhledat svazek podle témat a vydat čtenáři
                                    </div>
                                </div>
                            </div>
                            <span class="text-sm text-amber-400 group-hover:translate-x-1 transition-transform font-bold">➔</span>
                        </button>

                        <!-- Tool 2: Date Stamp & Wax Seal -->
                        <button onclick="window.LibraryUI && window.LibraryUI.stampCurrentLoan && window.LibraryUI.stampCurrentLoan()" 
                                class="group relative bg-gradient-to-r from-[#382a1e] via-[#2d2117] to-[#251a11] hover:from-[#483727] hover:to-[#33251a] border-2 border-amber-700/60 hover:border-amber-400 rounded-xl p-3 text-left transition-all shadow-md flex items-center justify-between">
                            <div class="flex items-center gap-3.5">
                                <div class="w-10 h-10 rounded-lg bg-[#1a120b] border border-amber-600/50 flex items-center justify-center text-xl shadow-inner group-hover:scale-105 transition-transform">
                                    💮
                                </div>
                                <div>
                                    <div class="text-xs font-bold text-amber-200 group-hover:text-amber-100 uppercase tracking-wide flex items-center gap-2">
                                        <span>2. Knihovnické Datumové Razítko</span>
                                        <span class="text-[9px] bg-amber-900/80 text-amber-300 px-1.5 py-0.2 rounded border border-amber-700">SCHVÁLENO 1465</span>
                                    </div>
                                    <div class="text-[11px] text-amber-400/80 font-sans mt-0.5">
                                        Razítkovací poduška • Otisknout datum navrácení a pečeť Armaria
                                    </div>
                                </div>
                            </div>
                            <span class="text-sm text-amber-400 group-hover:translate-x-1 transition-transform font-bold">➔</span>
                        </button>

                        <!-- Tool 3: Return Tray & Stain Inspector -->
                        <button onclick="window.LibraryUI && window.LibraryUI.openReturnDialog && window.LibraryUI.openReturnDialog()" 
                                class="group relative bg-gradient-to-r from-[#382a1e] via-[#2d2117] to-[#251a11] hover:from-[#483727] hover:to-[#33251a] border-2 border-amber-700/60 hover:border-amber-400 rounded-xl p-3 text-left transition-all shadow-md flex items-center justify-between">
                            <div class="flex items-center gap-3.5">
                                <div class="w-10 h-10 rounded-lg bg-[#1a120b] border border-amber-600/50 flex items-center justify-center text-xl shadow-inner group-hover:scale-105 transition-transform">
                                    📥
                                </div>
                                <div>
                                    <div class="text-xs font-bold text-amber-200 group-hover:text-amber-100 uppercase tracking-wide flex items-center gap-2">
                                        <span>3. Přijmout Vratku & Zkontrolovat Skvrny</span>
                                        <span class="text-[9px] bg-amber-900/80 text-amber-300 px-1.5 py-0.2 rounded border border-amber-700">Vratkový pult</span>
                                    </div>
                                    <div class="text-[11px] text-amber-400/80 font-sans mt-0.5">
                                        Převzít přečtené svazky, skasírovat opozdilce v Groších a založit do skříně
                                    </div>
                                </div>
                            </div>
                            <span class="text-sm text-amber-400 group-hover:translate-x-1 transition-transform font-bold">➔</span>
                        </button>

                        <!-- Tool 4: Herb Duster & Preservation -->
                        <button onclick="window.LibraryUI && window.LibraryUI.dustLibraryBooks && window.LibraryUI.dustLibraryBooks()" 
                                class="group relative bg-gradient-to-r from-[#382a1e] via-[#2d2117] to-[#251a11] hover:from-[#483727] hover:to-[#33251a] border-2 border-amber-700/60 hover:border-amber-400 rounded-xl p-3 text-left transition-all shadow-md flex items-center justify-between">
                            <div class="flex items-center gap-3.5">
                                <div class="w-10 h-10 rounded-lg bg-[#1a120b] border border-amber-600/50 flex items-center justify-center text-xl shadow-inner group-hover:scale-105 transition-transform">
                                    🌿
                                </div>
                                <div>
                                    <div class="text-xs font-bold text-amber-200 group-hover:text-amber-100 uppercase tracking-wide flex items-center gap-2">
                                        <span>4. Vyvětrat & Oprášit Knihovní Fond</span>
                                        <span class="text-[9px] bg-emerald-950 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-700">${herbQty}× Pelyněk po ruce</span>
                                    </div>
                                    <div class="text-[11px] text-amber-400/80 font-sans mt-0.5">
                                        Pelyňkový smatlák • Ochrana pergamenu před prachem, červotočem a moly
                                    </div>
                                </div>
                            </div>
                            <span class="text-sm text-amber-400 group-hover:translate-x-1 transition-transform font-bold">➔</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- BOOK HOSPITAL & PRESERVATION STATUS -->
            <div class="bg-amber-100/60 border border-amber-900/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-amber-900/20 border border-amber-800/40 flex items-center justify-center text-2xl shadow-inner">
                        🏥
                    </div>
                    <div>
                        <h3 class="text-sm font-bold text-amber-950 uppercase tracking-wider">Knižní Nemocnice & Konzervace</h3>
                        <div class="text-xs text-amber-800 mt-0.5">
                            ${hospital.totalDamaged > 0 ? `
                                Vyžaduje ošetření: <strong class="text-amber-950 font-bold">${hospital.totalDamaged}</strong> svazků (prach, vlhkost, vosk).
                            ` : `
                                <span class="text-emerald-800 font-bold">✓ Všechny knihovní svazky jsou čisté, vyvětrané a v pořádku</span>
                            `}
                        </div>
                    </div>
                </div>
                <button onclick="window.LibraryUI && window.LibraryUI.dustLibraryBooks && window.LibraryUI.dustLibraryBooks()" 
                        class="px-4 py-2 bg-amber-800 hover:bg-amber-700 text-amber-100 text-xs rounded-lg font-bold transition shadow uppercase tracking-wider flex items-center gap-1.5">
                    <span>🌿 Vyvětrat a oprášit</span>
                    <span class="text-[10px] opacity-80">(${herbQty}× po ruce)</span>
                </button>
            </div>

            <!-- ACTIVE LOANS (INTERNAL & EXTERNAL INDEX CARDS) -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                <!-- Internal Loans -->
                <div class="bg-amber-900/10 border border-amber-800/30 rounded-xl p-4 shadow-xs">
                    <div class="flex items-center justify-between mb-3 border-b border-amber-800/20 pb-2">
                        <div class="flex items-center gap-2">
                            <span class="text-lg">📥</span>
                            <h3 class="text-sm font-bold text-amber-950 uppercase tracking-wider">V Klášteře (Bratří)</h3>
                        </div>
                        <span class="text-xs font-bold text-amber-900 bg-amber-200/80 px-2.5 py-0.5 rounded-full border border-amber-300">
                            ${internalLoans.length} zapůjčeno
                        </span>
                    </div>

                    ${internalLoans.length > 0 ? `
                        <div class="space-y-2.5">
                            ${internalLoans.map(loan => `
                                <div class="bg-[#fcf8ed] p-3 rounded-lg border-2 border-amber-800/30 text-xs shadow-sm relative">
                                    <div class="flex justify-between items-start">
                                        <div>
                                            <div class="font-bold text-amber-950 text-sm">${loan.bookTitle || loan.bookId}</div>
                                            <div class="text-amber-800 font-sans mt-0.5">👤 Vypůjčitel: <strong>${loan.borrowerName || 'Bratr'}</strong></div>
                                        </div>
                                        <span class="bg-amber-200 text-amber-900 font-bold px-2 py-0.5 rounded border border-amber-400 text-[10px]">
                                            ⏳ Dní: ${loan.daysRemaining}
                                        </span>
                                    </div>
                                    <div class="mt-2.5 pt-2 border-t border-amber-200 flex justify-between items-center">
                                        <span class="text-[10px] text-amber-700 italic">Datum: ${loan.date || '1465'}</span>
                                        <button onclick="window.LibraryUI && window.LibraryUI.returnBook && window.LibraryUI.returnBook('${loan.id}')" 
                                                class="px-3 py-1 bg-amber-800 hover:bg-amber-700 text-amber-100 rounded text-xs font-bold transition shadow">
                                            Převzít vratku
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : `
                        <div class="text-xs text-amber-800/70 italic p-3 bg-amber-50/50 rounded-lg border border-amber-200/60 text-center">
                            Žádné aktivní vnitřní výpůjčky mezi mnichy.
                        </div>
                    `}
                </div>

                <!-- External Loans -->
                <div class="bg-amber-900/10 border border-amber-800/30 rounded-xl p-4 shadow-xs">
                    <div class="flex items-center justify-between mb-3 border-b border-amber-800/20 pb-2">
                        <div class="flex items-center gap-2">
                            <span class="text-lg">🌉</span>
                            <h3 class="text-sm font-bold text-amber-950 uppercase tracking-wider">Mimo Klášter (Hosté)</h3>
                        </div>
                        <span class="text-xs font-bold text-amber-900 bg-amber-200/80 px-2.5 py-0.5 rounded-full border border-amber-300">
                            ${externalLoans.length} venku
                        </span>
                    </div>

                    ${externalLoans.length > 0 ? `
                        <div class="space-y-2.5">
                            ${externalLoans.map(loan => `
                                <div class="bg-[#fcf8ed] p-3 rounded-lg border-2 border-amber-800/30 text-xs shadow-sm relative">
                                    <div class="flex justify-between items-start">
                                        <div>
                                            <div class="font-bold text-amber-950 text-sm">${loan.bookTitle || loan.bookId}</div>
                                            <div class="text-amber-800 font-sans mt-0.5">👤 Vypůjčitel: <strong>${loan.borrowerName}</strong> (${loan.borrowerRole || 'Šlechta'})</div>
                                        </div>
                                        <span class="bg-amber-200 text-amber-900 font-bold px-2 py-0.5 rounded border border-amber-400 text-[10px]">
                                            ⏳ Dní: ${loan.daysRemaining}
                                        </span>
                                    </div>
                                    <div class="mt-2.5 pt-2 border-t border-amber-200 flex justify-between items-center">
                                        <button onclick="window.LibraryUI && window.LibraryUI.sendRemindMessenger && window.LibraryUI.sendRemindMessenger('${loan.id}')" 
                                                class="px-2.5 py-1 bg-amber-900/20 hover:bg-amber-900/30 text-amber-900 rounded text-[11px] font-bold transition border border-amber-700/30">
                                            ✉️ Poslat posla
                                        </button>
                                        <button onclick="window.LibraryUI && window.LibraryUI.returnBook && window.LibraryUI.returnBook('${loan.id}')" 
                                                class="px-3 py-1 bg-amber-800 hover:bg-amber-700 text-amber-100 rounded text-xs font-bold transition shadow">
                                            Převzít
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : `
                        <div class="text-xs text-amber-800/70 italic p-3 bg-amber-50/50 rounded-lg border border-amber-200/60 text-center">
                            Žádné knihy v tomto okamžiku necestují mimo klášterní hradby.
                        </div>
                    `}
                </div>
            </div>

            <!-- RECENT LENDING LOG & LIBRARIAN NOTES -->
            ${recentHistory.length > 0 ? `
                <div class="bg-amber-900/10 border border-amber-800/30 rounded-xl p-4 shadow-xs">
                    <div class="flex items-center justify-between mb-2">
                        <h3 class="text-xs font-bold text-amber-950 uppercase tracking-wider">📜 Nedávný Knihovní Protokol</h3>
                        <span class="text-[10px] text-amber-800 font-sans">Klášterní kronika 1465</span>
                    </div>
                    <div class="space-y-1.5">
                        ${recentHistory.slice(0, 4).map(h => `
                            <div class="text-xs text-amber-900 flex items-center justify-between p-1.5 bg-amber-50/60 rounded border border-amber-200/60">
                                <span>📖 <strong>${h.bookTitle}</strong> — ${h.borrowerName} (${h.date || '1465'})</span>
                                <span class="text-[10px] font-bold ${h.returned ? 'text-emerald-800' : 'text-amber-800'}">
                                    ${h.returned ? '✓ Navráceno' : '⏳ Vypůjčeno'}
                                </span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

        </div>
    `;
};

window.LibraryUI = window.LibraryUI || {};

window.LibraryUI.ringLendingBell = function () {
    if (window.LibraryManager && window.LibraryManager.spawnVisitor) {
        const newVisitor = window.LibraryManager.spawnVisitor();
        if (newVisitor) {
            if (window.Game && window.Game.showNotification) {
                window.Game.showNotification(`🔔 Cink! Ke stolu přistoupil ${newVisitor.name} (${newVisitor.role || 'Čtenář'}).`);
            }
            if (window.SoundManager && window.SoundManager.play) {
                window.SoundManager.play('bell');
            }
        } else {
            if (window.Game && window.Game.showNotification) {
                window.Game.showNotification('🔔 Zazvonil jste na pult. Chodbou se nese ozvěna, ale momentálně nikdo další nepřichází.');
            }
        }
    } else {
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification('🔔 Cink! Zazvonil jste na knihovnický zvoneček.');
        }
    }
    if (window.renderLibraryUI) { window.renderLibraryUI(); }
    else if (window.Game && window.Game.updateUI) { window.Game.updateUI(); }
};

window.LibraryUI.inspectVisitor = function (visitorId) {
    const visitor = window.LibraryManager ? window.LibraryManager.getVisitorById(visitorId) : null;
    if (!visitor) return;

    const details = `
🧑‍🏫 **${visitor.name}** (${visitor.role || 'Žadatel'})
📜 **Žádost:** "${visitor.requestText}"
🎯 **Preferované téma:** ${visitor.requestedTopic || 'Všeobecné spisy'}
⏳ **Trpělivost:** ${visitor.patience || 'Vysoká'}
💰 **Nabízená odměna:** ${visitor.reward || '10× Groš'}
💬 **Knihovnická poznámka:** ${visitor.quote70s || 'Řádně zkontrolovat výpůjční kartičku!'}
    `;
    if (window.Game && window.Game.showDialog) {
        window.Game.showDialog('Návštěvník u okénka', details, [
            { text: '📖 Půjčit vhodnou knihu', action: () => window.LibraryUI.lendBookToVisitor(visitorId) },
            { text: '❌ Odmítnout s omluvou', action: () => window.LibraryUI.rejectVisitor(visitorId) },
            { text: 'Zavřít', action: null }
        ]);
    } else {
        alert(details);
    }
};

window.LibraryUI.stampCurrentLoan = function () {
    if (window.SoundManager && window.SoundManager.play) {
        window.SoundManager.play('stamp');
    }
    const visitor = window.LibraryManager ? window.LibraryManager.getActiveVisitor() : null;
    if (visitor) {
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification(`💮 THUMP! Otiskl jste razítko SCHVÁLENO 1465 na kartu čtenáře ${visitor.name}.`);
        }
    } else {
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification('💮 THUMP! Otiskl jste datumové razítko SCHVÁLENO 1465 na čerstvý výpůjční pergamen.');
        }
    }
    if (window.renderLibraryUI) { window.renderLibraryUI(); }
    else if (window.Game && window.Game.updateUI) { window.Game.updateUI(); }
};

window.LibraryUI.sendRemindMessenger = function (loanId) {
    if (window.LibraryManager && window.LibraryManager.sendRemindMessenger) {
        const res = window.LibraryManager.sendRemindMessenger(loanId);
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification(res.message || '✉️ Posel vyrazil s urgencí.');
        }
    }
    if (window.renderLibraryUI) { window.renderLibraryUI(); }
    else if (window.Game && window.Game.updateUI) { window.Game.updateUI(); }
};

window.LibraryUI.openCatalogForLending = function () {
    const visitor = window.LibraryManager ? window.LibraryManager.getActiveVisitor() : null;
    if (window.Game && window.Game.showNotification) {
        if (visitor) {
            window.Game.showNotification(`🗄️ Otevíráte kartotéku pro čtenáře ${visitor.name}. Vyberte svazek.`);
        } else {
            window.Game.showNotification('🗄️ Otevíráte dřevěnou kartotéku rukopisů. Procházíte uložené karty.');
        }
    }
    if (window.LibraryState) {
        window.LibraryState.activeTab = 'catalog';
    }
    if (window.renderLibraryUI) { window.renderLibraryUI(); }
    else if (window.Game && window.Game.updateUI) { window.Game.updateUI(); }
};

window.LibraryUI.dustLibraryBooks = function () {
    if (window.LibraryManager && window.LibraryManager.dustBooks) {
        const res = window.LibraryManager.dustBooks();
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification(res.message || '🌿 Oprášil jste a vyvětral zaprášené svazky pelyňkovým smatlákem.');
        }
    }
    if (window.renderLibraryUI) { window.renderLibraryUI(); }
    else if (window.Game && window.Game.updateUI) { window.Game.updateUI(); }
};

window.LibraryUI.lendBookToVisitor = function (visitorId) {
    const visitor = window.LibraryManager ? window.LibraryManager.getVisitorById(visitorId) : null;
    if (!visitor) return;

    const availableBooks = window.LibraryManager ? window.LibraryManager.getAvailableBooks() : [];
    if (availableBooks.length === 0) {
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification('⚠️ V knihovně nejsou žádné dostupné knihy k zapůjčení!');
        }
        return;
    }

    const options = availableBooks.map(b => ({
        text: `${b.title} (${b.topic || 'Obecné'})`,
        action: () => {
            if (window.LibraryManager && window.LibraryManager.executeLend) {
                const result = window.LibraryManager.executeLend(visitorId, b.id);
                if (window.Game && window.Game.showNotification) {
                    window.Game.showNotification(result.message || `📖 Zapůjčil jste "${b.title}" čtenáři ${visitor.name}.`);
                }
            }
            if (window.renderLibraryUI) { window.renderLibraryUI(); }
            else if (window.Game && window.Game.updateUI) { window.Game.updateUI(); }
        }
    }));
    options.push({ text: 'Zrušit', action: null });

    if (window.Game && window.Game.showDialog) {
        window.Game.showDialog(`Vybrat knihu pro ${visitor.name}`, `Žádost: "${visitor.requestText}"\nVyberte svazek ze skříně:`, options);
    }
};

window.LibraryUI.rejectVisitor = function (visitorId) {
    if (window.LibraryManager && window.LibraryManager.rejectVisitor) {
        const res = window.LibraryManager.rejectVisitor(visitorId);
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification(res.message || 'Slušně jste odmítl žadatele a poslal ho do skriptoria.');
        }
    }
    if (window.renderLibraryUI) { window.renderLibraryUI(); }
    else if (window.Game && window.Game.updateUI) { window.Game.updateUI(); }
};

window.LibraryUI.returnBook = function (loanId) {
    if (window.LibraryManager && window.LibraryManager.returnBook) {
        const res = window.LibraryManager.returnBook(loanId);
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification(res.message || '📖 Kniha byla vrácena do knihovny.');
        }
    }
    if (window.renderLibraryUI) { window.renderLibraryUI(); }
    else if (window.Game && window.Game.updateUI) { window.Game.updateUI(); }
};

window.LibraryUI.openReturnDialog = function () {
    const internalLoans = window.LibraryManager ? window.LibraryManager.getInternalLoans() : [];
    const externalLoans = window.LibraryManager ? window.LibraryManager.getExternalLoans() : [];
    const allLoans = [...internalLoans, ...externalLoans];

    if (allLoans.length === 0) {
        if (window.Game && window.Game.showNotification) {
            window.Game.showNotification('📜 V protokolu nejsou zapsány žádné nedoručené výpůjčky k převzetí.');
        }
        return;
    }

    const options = allLoans.map(l => ({
        text: `${l.bookTitle || l.bookId} (${l.borrowerName})`,
        action: () => window.LibraryUI.returnBook(l.id)
    }));
    options.push({ text: 'Zrušit', action: null });

    if (window.Game && window.Game.showDialog) {
        window.Game.showDialog('Převzít vrácený svazek', 'Vyberte výpůjčku ze seznamu, kterou čtenář přinesl k pultu:', options);
    }
};

window.LibraryUI.openLedgerModal = function () {
    const internalLoans = window.LibraryManager ? window.LibraryManager.getInternalLoans() : [];
    const externalLoans = window.LibraryManager ? window.LibraryManager.getExternalLoans() : [];
    const text = `
📜 **Klášterní matrika výpůjček (1465)**

📥 **V klášteře:** ${internalLoans.length} svazků
🌉 **Mimo klášter:** ${externalLoans.length} svazků

*Upozornění Armaria:* Všechny svazky musí být navráceny do svátku svatého Jakuba. Opozdilci platí voskem nebo stříbrnými groši.
    `;
    if (window.Game && window.Game.showDialog) {
        window.Game.showDialog('Knihovní matrika & Dlužníci', text, [{ text: 'Rozumím', action: null }]);
    }
};

// ================================================
// 7. EXPORT MODULE
// ================================================

// Toto je export pro integraci do hlavního game souboru
const ScriptoriumLibraryModule = {
    LibraryDB,
    TechLoreDB,
    EasterEggsDB,
    ScribeNPC,
    LibraryStateTemplate,
    LibraryHelpers
};

// ================================================
// KONEC MODULU
// ================================================

console.log('📚 Library Module loaded successfully!');
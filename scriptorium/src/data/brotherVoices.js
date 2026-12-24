// ─────────────────────────────────────────────────────────────
// BrotherVoicesDB — what a brother says when the player does something that
// concerns him. living-community-mrd-2026-12-24 §3 (step L-2)
// Rules:
//   - one deed = one brother (who); he speaks only while he is in the house
//   - colour only: a line never promises a game mechanic and never states an outcome
//     the game has not produced
//   - nothing about books, printing or literacy: Prokulus, Radim and Ctirad wait for
//     the historian review
//   - the matching fireside rumour is a GossipTemplatesDB entry with fact 'deed_<id>'
// ─────────────────────────────────────────────────────────────
const BrotherVoicesDB = {
    slaughter: { who: 'b_kolumban', lines: [
        { cs: 'Šlo to klidně. Zvíře se nemá bát, ani naposled.',
          en: 'It went calmly. A beast should not be afraid, not even at the last.' },
        { cs: 'Stádo stálo u plotu a počítalo se. Vyšlo jim o jednoho míň.',
          en: 'The herd stood by the fence and counted itself. It came out one short.' },
        { cs: 'Maso je na stole. Já dnes jíst nebudu. Zítra zase ano.',
          en: 'The meat is on the table. I will not eat today. Tomorrow I will again.' },
    ] },
    fed_hungry: { who: 'b_kolumban', lines: [
        { cs: 'Slyšíš to ticho? Tak zní najedené stádo.',
          en: 'Do you hear that silence? That is how a fed herd sounds.' },
        { cs: 'Ráno se na mě dívaly jako na dlužníka. Dluh je zaplacený. Děkuju ti.',
          en: 'This morning they looked at me as at a debtor. The debt is paid. Thank you.' },
        { cs: 'Hladové zvíře si pamatuje, kdo přišel. Tebe si zapamatují.',
          en: 'A hungry beast remembers who came. They will remember you.' },
    ] },
    athanor_fail: { who: 'b_teofil', lines: [
        { cs: 'Nepovedlo se... zajímavé. Kdyby se to povedlo, nevěděl bych proč.',
          en: 'It failed... interesting. Had it worked, I would not have known why.' },
        { cs: 'Oheň měl dnes jiný názor. Zapamatuju si ho. Ten názor.',
          en: 'The fire was of another opinion today. I shall remember it. The opinion.' },
        { cs: 'Buď moc tepla, nebo málo trpělivosti. Obvykle... obojí.',
          en: 'Either too much heat or too little patience. Usually... both.' },
    ] },
    athanor_blast: { who: 'b_teofil', lines: [
        { cs: 'Viděls tu barvu? ... Ne, obočí mi doroste.',
          en: 'Did you see that colour? ... No, the eyebrows will grow back.' },
        { cs: 'Strop drží. Já taky. Teď tam chvíli nikdo nesmí... a já tam taky nejdu. Skoro.',
          en: 'The ceiling holds. So do I. No one may go in for a while... and nor shall I. Almost.' },
        { cs: 'Slyšeli to až v kapli. Prý se konečně probudili všichni.',
          en: 'They heard it as far as the chapel. I am told everyone finally woke up.' },
    ] },
    hive_lost: { who: 'b_jaroslav', lines: [
        { cs: 'Úl ztichl dva dny předtím. Říkaly to. Jen jsem je neposlechl včas.',
          en: 'The hive fell silent two days before. They were telling me. I did not listen in time.' },
        { cs: 'Vymetu ho sám. Do prázdného úlu se má chodit potichu.',
          en: 'I will sweep it out myself. One should come quietly to an empty hive.' },
        { cs: 'Chybí nám jedna celá obec. Dnes se za ni pomodlím nahlas, aby to ostatní slyšely.',
          en: 'We have lost a whole parish. Today I will pray for it aloud, so that the others hear.' },
    ] },
    mercenary: { who: 'b_borek', lines: [
        { cs: 'Ruka u opasku, oči u dveří. Tak se dívá někdo, kdo už to dělal.',
          en: 'Hand at the belt, eyes on the door. That is how someone looks who has done this before.' },
        { cs: 'Dělal jsem totéž. Za méně peněz a v horších botách.',
          en: 'I did the same once. For less money and in worse boots.' },
        { cs: 'Nová stráž se nejdéle dívala na bránu. Dobře. Já taky.',
          en: 'The new guard looked longest at the gate. Good. So did I.' },
    ] },
    bandits: { who: 'b_borek', lines: [
        { cs: 'Lapku poznáš podle bot. Jsou vždycky lepší než zbytek.',
          en: 'You know a bandit by his boots. They are always better than the rest of him.' },
        { cs: 'V blátě po nich zůstaly jen stopy. Nečekali na tebe. Čekali na kohokoliv.',
          en: 'They left only tracks in the mud. They were not waiting for you. They were waiting for anyone.' },
        { cs: 'Kdysi jsem stál na jejich straně cesty. Proto dnes stojím u brány.',
          en: 'I once stood on their side of the road. That is why today I stand at the gate.' },
    ] },
    wolf: { who: 'b_borek', lines: [
        { cs: 'Stopy vedou k lesu. Šelma jde tam, kde to jde. Jako každý voják.',
          en: 'The tracks lead to the forest. A beast goes where the going is easy. Like any soldier.' },
        { cs: 'Obešel jsem ohradu. V noci ji obejdu ještě jednou.',
          en: 'I have walked the fence. Tonight I will walk it once more.' },
        { cs: 'Hladový nepřítel aspoň nelže. Krade ale stejně.',
          en: 'A hungry enemy at least does not lie. He steals all the same.' },
    ] },
    pipe: { who: 'augustin', lines: [
        { cs: 'Okno jsem otevřel za tebe. Opati mívají dobrý nos.',
          en: 'I opened the window for you. Abbots tend to have a good nose.' },
        { cs: 'Nic jsem necítil. Kdyby se někdo ptal, necítil jsem to ani včera.',
          en: 'I smelled nothing. Should anyone ask, I did not smell it yesterday either.' },
        { cs: 'Byl to kouř z krbu, že ano. Řekl jsem to třem bratřím a dva mi uvěřili.',
          en: 'It was smoke from the hearth, was it not. I told three brothers so, and two believed me.' },
    ] },
    dice: { who: 'augustin', lines: [
        { cs: 'O kostkách s tebou mluvit nebudu. Řeknu jen, že je slyšet i přes dveře.',
          en: 'I will not speak with you about dice. I will only say they can be heard through the door.' },
        { cs: 'Z krčmy se to ke mně doneslo dřív než ty. Zeptám se jen jednou: stálo to za to?',
          en: 'Word from the tavern reached me before you did. I will ask only once: was it worth it?' },
        { cs: 'Opat se o tom ode mě nedozví. Od ostatních možná ano.',
          en: 'The abbot will not learn of it from me. From the others, perhaps.' },
    ] },
};

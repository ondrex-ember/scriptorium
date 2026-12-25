// ═══════════════════════════════════════════════════════════════════════════
// ITEM SOURCES — where goods come from, for the "Where to get it" part of the
// item window (ItemGuide.js). Only what no other table says: recipes, cooking,
// drying, garden plants, fields, shops, traders, the mill and the Athanor are
// read from their own databases. Keep in step with the yields in the code.
// readable-recipes-mrd-2026-12-25.md
// ═══════════════════════════════════════════════════════════════════════════

const ItemSources = {

    // ScavengeManager._scavengeReward: action id → goods
    actions: {
        basic: ['rock', 'stick', 'carbon_black', 'ochre', 'chalk', 'rags', 'resin_spruce', 'resin_pine', 'zrezly_kotlik'],
        nature: ['herb_red', 'herb_yellow', 'herb_blue', 'mint', 'fiber', 'water', 'seeds_herb', 'seeds_yellow', 'seeds_blue', 'seeds_mint',
            'gall_nut', 'rags', 'chamomile', 'plantain', 'st_johns_wort', 'thyme', 'seeds_thyme', 'kopr', 'seeds_kopr', 'hops', 'seeds_hops',
            'sage', 'fennel', 'wormwood', 'yarrow', 'hyssop', 'comfrey', 'juniper', 'rosemary', 'seeds_sage', 'seeds_wormwood', 'seeds_yarrow',
            'seeds_mandrake', 'seeds_belladonna', 'seeds_poppy', 'pollen', 'linden_blossom', 'seed_apple', 'seed_pear', 'seed_plum', 'seed_cherry',
            'seed_rowan', 'rosehip', 'wild_fruit', 'cornel_cherry', 'sloe', 'bracket_fungus'],
        hunt: ['fat', 'meat', 'bone', 'hide', 'feather', 'tallow'],
        bark: ['bark', 'oak_bark', 'vrbova_kura'],
        fishing: ['fish', 'carp', 'pstruh', 'stika', 'uhor', 'water'],
        ice_fishing: ['fish', 'carp', 'pstruh', 'stika'],
        foraging: ['mushroom', 'berries', 'mushroom_poison', 'roots', 'seeds_vegetable', 'nightshade', 'fiber', 'garlic', 'leek', 'nettle', 'galium',
            'seeds_garlic', 'seeds_nettle', 'acorn', 'snail', 'ground_elder', 'goosefoot', 'sorrel', 'dandelion', 'burdock_root', 'couch_grass',
            'juniper', 'beechnut', 'morel', 'saffron_milk_cap', 'porcini', 'cervec', 'quail_egg', 'viticis_baco', 'hop_rhizome_wild'],
        wetlands: ['frog', 'slug', 'water', 'fiber', 'fry', 'crayfish', 'cattail_root', 'wicker', 'duck_egg'],
        grass_gather: ['grass', 'fiber', 'linden_blossom', 'chamomile', 'thyme', 'yarrow', 'wormwood', 'kopr', 'sage', 'plantain', 'comfrey', 'rosemary',
            'seeds_rye', 'seeds_wheat', 'seeds_barley', 'seeds_oats', 'seeds_millet', 'seeds_peas', 'seeds_flax', 'seeds_mandrake', 'seeds_belladonna', 'seeds_poppy'],
        wood_harvest: ['log', 'stick', 'bark', 'resin', 'charcoal', 'resin_spruce', 'resin_pine', 'oak_log_raw'],
        worms_dig: ['worms', 'rock', 'clay', 'seeds_herb'],
        dig_clay: ['clay', 'rock', 'worms'],
        resin_harvest: ['resin', 'bark', 'linden_blossom', 'viticis_baco', 'hop_rhizome_wild', 'resin_spruce', 'resin_pine'],
        wild_beekeeping: ['honey', 'beeswax', 'bee_bread'],
        yard_cleanup: ['scraps', 'feather_hen', 'wool', 'egg', 'pollen', 'bone', 'rags', 'zrezly_kotlik'],
        well_water: ['water', 'spring_water'],
    },

    // ScavengeManager.scavenge, expeditions of the Mine tab
    mines: {
        quarry_stone: ['rock', 'cut_stone', 'clay', 'vapenec', 'whetstone_rock'],
        mine_iron_ore: ['iron_ore', 'charcoal', 'rock', 'vapenec', 'whetstone_rock'],
        quarry_limestone: ['vapenec'],
        mine_antimony_ore: ['antimony'],
        mine_cinnabar: ['cinnabar'],
        mine_base_metal_ore: ['copper', 'tin', 'lead'],
    },

    // FarmyardSystem: farmyard tab, the research that opens it and what the animals give
    farmyard: [
        { tab: 'kurnik', items: ['egg', 'feather_hen', 'chicken_meat'] },
        { tab: 'kosar', tech: 'tech_de_re_rustica', items: ['milk', 'wool', 'mutton', 'lamb_hide', 'raw_hide', 'rennet'] },
        { tab: 'kotce', tech: 'tech_cuniculi', items: ['rabbit_meat', 'rabbit_pelt'] },
        { tab: 'chlevy', tech: 'tech_caprile', items: ['goat_milk', 'goat_hide'] },
        { tab: 'chlevy', tech: 'tech_armentum', items: ['cow_milk', 'beef', 'raw_hide'] },
        { tab: 'chlevy', tech: 'tech_suile', items: ['pork', 'lard'] },
        { tab: 'columbarium', flag: 'columbarium_available', items: ['pigeon_egg', 'pigeon_squab', 'pigeon_meat', 'pigeon_dung', 'feather_hen'] },
    ],

    // GardenSystem TREE_DATA: fruit → seed
    orchard: {
        apple: 'seed_apple', pear: 'seed_pear', plum: 'seed_plum', cherry: 'seed_cherry', walnut: 'seed_walnut', mulberry: 'seed_mulberry',
        quince: 'seed_quince', sorb: 'seed_sorb', rowan: 'seed_rowan', linden_fruit: 'seed_linden', linden_blossom: 'seed_linden',
    },

    // Other tabs of the garden: ApiaryManager, GardenSystem (vineyard, hop yard), PiscinaManager
    gardenTabs: [
        { tab: 'apiarium', label: 'garden.tabApiarium', tech: 'tech_liber_apium', items: ['honey', 'beeswax', 'bee_bread', 'propolis'] },
        { tab: 'vinohrad', label: 'garden.tabVinohrad', tech: 'tech_vinohrad', items: ['mustum', 'mustum_klevner', 'mustum_frankovka', 'mustum_tramin',
            'vinum', 'vinum_rubrum', 'vinum_praeclarum', 'vinum_obscurum', 'vinum_baci', 'raisins', 'pryk'] },
        { tab: 'chmelnice', label: 'garden.tabChmelnice', tech: 'tech_humulus', items: ['hops'] },
        { tab: 'piscina', label: 'garden.tabPiscina', tech: 'tech_piscina', items: ['fish', 'carp'] },
    ],

    // ConversiManager, a lay brother sent to the mine: his rare finds
    layBrothersMine: ['whetstone_rock', 'vitriol', 'malachite', 'sal_petrae', 'arsenicum'],

    // ScavengeManager._dressDrops: caught small game
    smallGame: ['meat', 'fat', 'scraps', 'bone', 'squirrel_pelt'],

    // fireplace.js: sweeping the hearth
    hearth: ['ash', 'carbon_black'],

    // The recipe gives the fresh form, time does the rest (Lime-, Malt-, Cheese-, CervisiariaSystem)
    ripensFrom: function (id) {
        if (id === 'malt') return 'malt_fresh';
        const base = id.replace(/_(mature|aged)$/, '');
        return base !== id && ItemsDB[base + '_fresh'] ? base + '_fresh' : null;
    },
};

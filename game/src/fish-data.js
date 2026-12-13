// Original 12-species fish catalog across Shallow, Mid, and Deep+Night habitats.
// Each species defines size bounds, pricing formula (basePrice * sizeFactor), struggle strength, and spawn rules.

export const RARITY_STAMINA_MULT = {
  common: 1.0,
  uncommon: 1.25,
  rare: 1.55,
};

export const FISH_SPECIES = [
  // ---- SHALLOW (120-250px): 4 species ----
  {
    id: 'harbor_anchovy',
    name: 'Silver Anchovy',
    zone: 'shallow',
    rarity: 'common',
    nightOnly: false,
    lanternOnly: false,
    minCm: 12,
    maxCm: 24,
    basePrice: 14,
    struggle: 0.70,
    weight: 40,
    colors: { body: '#c8d9e8', belly: '#eff7ff', dorsal: '#466c95', fin: '#9ab4cc', stripe: '#7ca5cf' },
    shape: 'slender',
    pattern: 'lateral',
    note: 'Quick schooling dart hugging the sunlit pier pilings.',
  },
  {
    id: 'copper_bream',
    name: 'Copper Bream',
    zone: 'shallow',
    rarity: 'common',
    nightOnly: false,
    lanternOnly: false,
    minCm: 18,
    maxCm: 34,
    basePrice: 24,
    struggle: 0.90,
    weight: 32,
    colors: { body: '#d98a4e', belly: '#f9d4a7', dorsal: '#7d3f1a', fin: '#e8a25d', stripe: '#663115' },
    shape: 'oval',
    pattern: 'bars',
    note: 'Broad amber panfish with vertical dusk-bronze bands.',
  },
  {
    id: 'pier_sculpin',
    name: 'Pier Sculpin',
    zone: 'shallow',
    rarity: 'uncommon',
    nightOnly: false,
    lanternOnly: false,
    minCm: 20,
    maxCm: 38,
    basePrice: 34,
    struggle: 1.05,
    weight: 20,
    colors: { body: '#9a7a56', belly: '#d9c39e', dorsal: '#543f29', fin: '#b89467', stripe: '#3f2c1b' },
    shape: 'broadhead',
    pattern: 'mottled',
    note: 'Spiny bottom ambusher with wide pectoral fan fins.',
  },
  {
    id: 'gilt_snapper',
    name: 'Gilt Snapper',
    zone: 'shallow',
    rarity: 'uncommon',
    nightOnly: false,
    lanternOnly: false,
    minCm: 24,
    maxCm: 42,
    basePrice: 46,
    struggle: 1.15,
    weight: 12,
    colors: { body: '#e57b6d', belly: '#fce0d2', dorsal: '#a63f38', fin: '#f5b864', stripe: '#ffd659' },
    shape: 'torpedo',
    pattern: 'goldline',
    note: 'Coral-rose reef visitor flashing a bright gold flank stripe.',
  },

  // ---- MID (250-390px): 4 species ----
  {
    id: 'twilight_mackerel',
    name: 'Twilight Mackerel',
    zone: 'mid',
    rarity: 'common',
    nightOnly: false,
    lanternOnly: false,
    minCm: 28,
    maxCm: 52,
    basePrice: 40,
    struggle: 1.10,
    weight: 36,
    colors: { body: '#6997b8', belly: '#dceaf5', dorsal: '#1f4166', fin: '#88b0cf', stripe: '#132842' },
    shape: 'torpedo',
    pattern: 'wavy',
    note: 'Streamlined channel swimmer etched with dark ripple stripes.',
  },
  {
    id: 'tide_mullet',
    name: 'Tide Mullet',
    zone: 'mid',
    rarity: 'common',
    nightOnly: false,
    lanternOnly: false,
    minCm: 32,
    maxCm: 58,
    basePrice: 54,
    struggle: 1.25,
    weight: 28,
    colors: { body: '#7fa89b', belly: '#e4f0e8', dorsal: '#33594f', fin: '#9dc0b3', stripe: '#254039' },
    shape: 'chunky',
    pattern: 'lattice',
    note: 'Stout jade-silver runner built for surging mid-tide currents.',
  },
  {
    id: 'spotted_trout',
    name: 'Spotted Sea Trout',
    zone: 'mid',
    rarity: 'uncommon',
    nightOnly: false,
    lanternOnly: false,
    minCm: 36,
    maxCm: 68,
    basePrice: 74,
    struggle: 1.40,
    weight: 18,
    colors: { body: '#5fb6ad', belly: '#e5f7ed', dorsal: '#26686e', fin: '#f0b865', stripe: '#15323d' },
    shape: 'torpedo',
    pattern: 'spots',
    note: 'Iridescent teal predator speckled with crisp obsidian dots.',
  },
  {
    id: 'lantern_koi',
    name: 'Lantern Koi',
    zone: 'mid',
    rarity: 'rare',
    nightOnly: true,
    lanternOnly: true,
    minCm: 40,
    maxCm: 70,
    basePrice: 145,
    struggle: 1.65,
    weight: 14,
    colors: { body: '#fff2dc', belly: '#ffffff', dorsal: '#f05a38', fin: '#ffd27d', stripe: '#d9381e' },
    shape: 'veilfin',
    pattern: 'koi',
    note: 'Rare luminous carp drawn after dark into warm lantern reflections.',
  },

  // ---- DEEP + NIGHT (390-520px): 4 species ----
  {
    id: 'slate_cod',
    name: 'Slate Cod',
    zone: 'deep',
    rarity: 'common',
    nightOnly: false,
    lanternOnly: false,
    minCm: 46,
    maxCm: 86,
    basePrice: 78,
    struggle: 1.50,
    weight: 34,
    colors: { body: '#5f738f', belly: '#cfd9e3', dorsal: '#2d3a4f', fin: '#7b90ad', stripe: '#b9c9d8' },
    shape: 'heavy',
    pattern: 'lateral',
    note: 'Deep-channel heavyweight sporting a pale midline and chin barbel.',
  },
  {
    id: 'crimson_grouper',
    name: 'Crimson Grouper',
    zone: 'deep',
    rarity: 'uncommon',
    nightOnly: false,
    lanternOnly: false,
    minCm: 54,
    maxCm: 98,
    basePrice: 112,
    struggle: 1.75,
    weight: 22,
    colors: { body: '#c44545', belly: '#f0a899', dorsal: '#6b181f', fin: '#df6b57', stripe: '#fde0b6' },
    shape: 'heavy',
    pattern: 'rings',
    note: 'Stocky crimson trench boulder-fish flecked with ivory rings.',
  },
  {
    id: 'moonfin_oar',
    name: 'Moonfin Ribbonfish',
    zone: 'deep',
    rarity: 'rare',
    nightOnly: true,
    lanternOnly: true,
    minCm: 75,
    maxCm: 135,
    basePrice: 195,
    struggle: 1.95,
    weight: 15,
    colors: { body: '#d8e9ff', belly: '#f7fbff', dorsal: '#6e8ec4', fin: '#ff5263', stripe: '#85b3ff' },
    shape: 'ribbon',
    pattern: 'crest',
    note: 'Rare deep-trench silver ribbon crowned with a blazing crimson plume.',
  },
  {
    id: 'crown_leviathan',
    name: 'Crown Leviathan',
    zone: 'deep',
    rarity: 'rare',
    nightOnly: true,
    lanternOnly: true,
    minCm: 95,
    maxCm: 175,
    basePrice: 290,
    struggle: 2.25,
    weight: 9,
    colors: { body: '#26436e', belly: '#75a6c7', dorsal: '#111e38', fin: '#ffd166', stripe: '#6ef3d6' },
    shape: 'armoured',
    pattern: 'biolum',
    note: 'Rare abyssal sovereign wearing glowing teal nodes and golden lantern crest.',
  },
];

export function getFishById(id) {
  return FISH_SPECIES.find((fish) => fish.id === id) ?? FISH_SPECIES[0];
}

export function computeSizeFactor(species, sizeCm) {
  const span = Math.max(1, species.maxCm - species.minCm);
  const ratio = Math.max(0, Math.min(1, (sizeCm - species.minCm) / span));
  return Number((0.8 + ratio * 0.7).toFixed(2));
}

export function computeFishPrice(species, sizeCm) {
  const factor = computeSizeFactor(species, sizeCm);
  return {
    sizeFactor: factor,
    price: Math.round(species.basePrice * factor),
  };
}

export function computeFishStamina(species, sizeCm) {
  const rarityMult = RARITY_STAMINA_MULT[species.rarity] ?? 1.0;
  return sizeCm * rarityMult;
}

/**
 * Filters eligible fish by depth band, nightfall status, and lantern light range.
 * Rare species strictly require both after-dark conditions and landing within lantern range.
 */
export function getEligibleFishPool({ zoneId, isDark, inLanternLight }) {
  return FISH_SPECIES.filter((fish) => {
    if (fish.zone !== zoneId) return false;
    if (fish.rarity === 'rare' || fish.nightOnly || fish.lanternOnly) {
      return Boolean(isDark && inLanternLight);
    }
    return true;
  });
}

export function rollFishEncounter(rng, context) {
  const pool = getEligibleFishPool(context);
  const candidates = pool.length > 0 ? pool : FISH_SPECIES.filter((f) => f.zone === context.zoneId && f.rarity !== 'rare');
  const totalWeight = candidates.reduce((acc, f) => acc + f.weight, 0);
  let pick = rng() * totalWeight;
  let chosen = candidates[0];
  for (const candidate of candidates) {
    pick -= candidate.weight;
    if (pick <= 0) {
      chosen = candidate;
      break;
    }
  }
  const rawSize = chosen.minCm + rng() * (chosen.maxCm - chosen.minCm);
  const sizeCm = Math.round(rawSize * 10) / 10;
  const { sizeFactor, price } = computeFishPrice(chosen, sizeCm);
  const stamina = computeFishStamina(chosen, sizeCm);
  return {
    species: chosen,
    sizeCm,
    sizeFactor,
    price,
    stamina,
  };
}

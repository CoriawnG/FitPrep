// Bundled recipe library loader (cached by service worker for offline use)
let RECIPES = null;
const SEAFOOD_TERMS = [
  'seafood', 'fish', 'pescatarian', 'shellfish', 'crustacean', 'crustaceans',
  'mollusk', 'mollusks', 'mollusc', 'molluscs', 'shrimp', 'prawn', 'crab',
  'lobster', 'crayfish', 'clam', 'mussel', 'oyster', 'scallop', 'squid',
  'octopus', 'salmon', 'tuna', 'cod', 'haddock', 'pollock', 'tilapia',
  'sardine', 'anchovy', 'mackerel', 'trout', 'halibut', 'bass', 'catfish',
  'mahi mahi', 'snapper', 'swordfish', 'eel', 'fish sauce', 'anchovy paste',
  'fish oil', 'caviar', 'roe', 'surimi', 'imitation crab', 'worcestershire sauce'
];
const DISLIKE_GROUPS = {
  seafood: SEAFOOD_TERMS,
  fish: SEAFOOD_TERMS,
  fishes: SEAFOOD_TERMS,
  shellfish: SEAFOOD_TERMS,
  dairy: ['milk', 'cheese', 'yogurt', 'butter', 'cream', 'whey', 'casein', 'buttermilk'],
  meat: ['beef', 'pork', 'lamb', 'mutton', 'veal', 'chicken', 'turkey', 'duck', 'bacon', 'ham', 'sausage'],
  poultry: ['chicken', 'turkey', 'duck'],
  nuts: ['peanut', 'almond', 'cashew', 'walnut', 'pecan', 'pistachio', 'hazelnut', 'macadamia']
};

export async function loadRecipes() {
  if (RECIPES) return RECIPES;
  const isNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  if (isNode) {
    const fs = await import('fs');
    const path = await import('path');
    const filePath = path.join(process.cwd(), 'data', 'recipes.json');
    RECIPES = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return RECIPES;
  }
  const res = await fetch('data/recipes.json');
  if (!res.ok) throw new Error('Failed to load recipe library');
  RECIPES = await res.json();
  return RECIPES;
}

export function filterRecipes(recipes, { dietFilters = ['none'], allergies = [], disliked = [], budgetFriendly, maxCostTier, availableEquipment = [] }) {
  const dietSet = new Set(dietFilters.filter(d => d !== 'none'));
  const allergySet = new Set(allergies.filter(a => a !== 'other').map(a => a.toLowerCase()));
  const dislikedTerms = buildDislikeTerms(disliked);
  const equipmentSet = new Set(availableEquipment);
  // cost tier rank: budget < standard < premium
  const rank = { budget: 0, standard: 1, premium: 2 };
  const maxRank = budgetFriendly ? 0 : (maxCostTier ? rank[maxCostTier] : 2);
  return recipes.filter((r) => {
    // diet: recipe's dietTags must intersect user's dietFilters (or recipe has 'none')
    if (dietSet.size > 0) {
      const hasMatch = r.dietTags.some(t => dietSet.has(t));
      if (!hasMatch) return false;
    }
    // allergens: none of user's allergies in recipe allergens
    if (r.allergens.some(a => allergySet.has(a.toLowerCase()))) return false;
    // Include recipe metadata so category dislikes also catch hidden ingredients like fish in dressing.
    const searchable = [
      r.name,
      ...(r.ingredients || []).flatMap((ingredient) => [ingredient.name, ingredient.aisle]),
      ...(r.allergens || []),
      ...(r.dietTags || [])
    ];
    if (dislikedTerms.some((term) => searchable.some((value) => containsFoodTerm(value, term)))) return false;
    // budget
    if (rank[r.costTier] > maxRank) return false;
    if ((r.equipment || []).some((item) => !equipmentSet.has(item))) return false;
    return true;
  });
}

function buildDislikeTerms(disliked) {
  const terms = new Set();
  for (const value of Array.isArray(disliked) ? disliked : []) {
    const normalized = normalizeFoodPhrase(value);
    if (!normalized) continue;
    const groupTerms = DISLIKE_GROUPS[normalized] || [normalized];
    for (const term of groupTerms) {
      const normalizedTerm = normalizeFoodPhrase(term);
      if (normalizedTerm) terms.add(normalizedTerm);
    }
  }
  return [...terms];
}

function containsFoodTerm(value, term) {
  const normalizedValue = normalizeFoodPhrase(value);
  if (!normalizedValue) return false;
  return ` ${normalizedValue} `.includes(` ${term} `);
}

function normalizeFoodPhrase(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(normalizeFoodWord)
    .join(' ');
}

function normalizeFoodWord(word) {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && /(ches|shes|xes|zes|sses|oes)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

export function pickRandom(list, n, rng = Math.random) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}
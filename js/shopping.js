// Shopping list builder from a meal plan. Grouped by store aisle, check-off items.
export function buildShoppingList(meals, servingsPerPerson = 2) {
  const aisleItems = {}; // aisle -> {name, amount, unit, checked}
  const add = (recipe, servings) => {
    if (!recipe) return;
    const mult = (recipe.servings || 1) > 0 ? servings / (recipe.servings || 1) : 1;
    for (const ing of (recipe.ingredients || [])) {
      const key = ing.aisle || 'Pantry';
      const name = ing.name;
      if (!aisleItems[key]) aisleItems[key] = {};
      if (!aisleItems[key][name]) {
        aisleItems[key][name] = { name, unit: ing.unit, amount: 0, checked: false, source: [] };
      }
      const amt = Number(ing.amount) || 0;
      aisleItems[key][name].amount += Math.round((amt * mult) * 10) / 10;
      aisleItems[key][name].source.push(recipe.name);
    }
  };
  for (const day of meals) {
    add(day.breakfast, servingsPerPerson);
    add(day.lunch, servingsPerPerson);
    add(day.dinner, servingsPerPerson);
    add(day.snack, servingsPerPerson);
  }
  // convert to flat array sorted by aisle
  const orderedAisles = ['Produce','Bakery','Meat','Fish','Dairy','Cereals','Canned','Frozen','Pantry','Other'];
  const items = [];
  for (const aisle of orderedAisles) {
    const obj = aisleItems[aisle];
    if (!obj) continue;
    for (const name of Object.keys(obj)) items.push({ ...obj[name], aisle });
  }
  for (const aisle of Object.keys(aisleItems)) {
    if (orderedAisles.includes(aisle)) continue;
    const obj = aisleItems[aisle];
    for (const name of Object.keys(obj)) items.push({ ...obj[name], aisle });
  }
  return items;
}
export function formatAmount(item) {
  const n = Number(item.amount);
  if (!Number.isFinite(n)) return item.amount;
  const clean = n % 1 === 0 ? n : n.toFixed(1);
  return `${clean} ${item.unit || ''}`.trim();
}
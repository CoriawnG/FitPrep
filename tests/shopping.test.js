// Shopping list builder tests
import { buildShoppingList, formatAmount } from '../js/shopping.js';

let pass = 0, fail = 0;
function assert(cond, msg) { if (cond) pass++; else { fail++; console.error('FAIL:', msg); } }

const meals = [
  {
    breakfast: { id: 'r1', name: 'Oats', servings: 1, ingredients: [{ name: 'Rolled oats', amount: 80, unit: 'g', aisle: 'Cereals' }] },
    lunch: { id: 'r2', name: 'Tuna Salad', servings: 1, ingredients: [{ name: 'Canned tuna', amount: 120, unit: 'g', aisle: 'Canned' }, { name: 'White beans', amount: 120, unit: 'g', aisle: 'Canned' }] },
    dinner: { id: 'r3', name: 'Chicken Bowl', servings: 1, ingredients: [{ name: 'Chicken breast', amount: 160, unit: 'g', aisle: 'Meat' }] },
    snack: null,
  },
];

const list = buildShoppingList(meals, 2);
assert(list.some(i => i.name === 'Rolled oats' && i.amount === 160), 'oats scaled to 2 servings (160g)');
assert(list.some(i => i.name === 'Canned tuna' && i.amount === 240), 'tuna scaled (240g)');
const cereal = list.find(i => i.aisle === 'Cereals');
assert(cereal && cereal.name === 'Rolled oats', 'grouped by aisle Cereals');
assert(formatAmount({ amount: 5, unit: 'g' }) === '5 g', 'formatAmount');
assert(formatAmount({ amount: 5.5, unit: 'ml' }) === '5.5 ml', 'formatAmount decimal');

console.log(`shopping tests: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
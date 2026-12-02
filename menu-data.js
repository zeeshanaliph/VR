// SAMPLE menu data (ZAR), modelled on the South Africa kiosk screenshots.
// Replace with the real menu feed when available.

export const CATEGORIES = [
  { id: 'deals', name: 'Deals', icon: '\u{1F3F7}️' },
  { id: 'melts', name: 'Melts', icon: '\u{1F96A}' },
  { id: 'delights', name: 'Hut Delights', icon: '\u{1F355}' },
  { id: 'fav', name: 'Hut Favourites', icon: '\u{1F355}' },
  { id: 'supreme', name: 'Hut Supremes', icon: '\u{1F355}' },
  { id: 'sides', name: 'Sides', icon: '\u{1F35F}' },
  { id: 'sweet', name: 'Sweet Ones', icon: '\u{1F36A}' },
  { id: 'drinks', name: 'Drinks', icon: '\u{1F964}' },
];

const TIERS = [[44.9, 84.9, 129.9], [54.9, 94.9, 139.9], [59.9, 104.9, 149.9]];
const pizza = (cat, name, tier, base, desc) => ({
  id: cat + ':' + name, name, cat, type: 'pizza', icon: '\u{1F355}',
  sizes: { Small: TIERS[tier][0], Medium: TIERS[tier][1], Large: TIERS[tier][2] }, base, desc,
});
const simple = (cat, name, price, icon) => ({ id: cat + ':' + name, name, cat, type: 'simple', price, icon });

export const PIZZAS = [
  pizza('delights', 'Fiery Veg', 0, ['Peppadew', 'Onion', 'Green Pepper'], 'Spicy veg with a fiery sauce and mozzarella.'),
  pizza('delights', 'Double Cheese', 0, ['Mozzarella', 'Cheddar'], 'Extra mozzarella and cheddar on a classic base.'),
  pizza('delights', 'Margherita', 0, ['Mozzarella', 'Tomato'], 'Tomato, mozzarella and a hint of basil.'),
  pizza('delights', 'Beef & Onion', 1, ['Beef', 'Onion'], 'Seasoned beef with red onion.'),
  pizza('delights', 'Creamy Garlic & Veg', 1, ['Mushrooms', 'Pepper', 'Onion'], 'Mixed veg with a creamy garlic sauce.'),
  pizza('delights', 'Feta & Roasted Veg', 1, ['Feta', 'Pepper', 'Onion'], 'Feta with roasted peppers and onion.'),
  pizza('fav', 'Creamy Chicken', 1, ['Chicken', 'Diced Tomato', 'Mushrooms', 'Spring Onion'], 'Grilled chicken, diced tomato, mushrooms, spring onion on a creamy base.'),
  pizza('fav', 'Chicken & Mushroom', 1, ['Chicken', 'Mushrooms'], 'Grilled chicken and mushrooms.'),
  pizza('fav', 'Sweet Chilli Chicken', 1, ['Chicken', 'Pepper'], 'Chicken with sweet chilli sauce.'),
  pizza('fav', 'Mexican Chicken', 1, ['Chicken', 'Jalapenos', 'Onion'], 'Chicken, jalapenos and red onion.'),
  pizza('fav', 'Fiery Chicken', 1, ['Chicken', 'Peppadew'], 'Chicken with fiery peppadew.'),
  pizza('fav', 'BBQ Chicken & Bacon', 2, ['Chicken', 'Bacon'], 'Chicken and bacon on BBQ sauce.'),
  pizza('fav', 'Chicken Supreme', 2, ['Chicken', 'Pepper', 'Mushrooms'], 'Loaded chicken supreme.'),
  pizza('supreme', 'BBQ Meat Lovers', 2, ['Pepperoni', 'Beef', 'Bacon'], 'Pepperoni, beef and bacon on BBQ sauce.'),
  pizza('supreme', 'Meat Lovers', 2, ['Pepperoni', 'Beef', 'Sausage'], 'Pepperoni, beef and sausage.'),
  pizza('supreme', 'Pepperoni', 1, ['Pepperoni'], 'Classic pepperoni and mozzarella.'),
  pizza('supreme', 'Super Supreme', 2, ['Pepperoni', 'Beef', 'Pepper', 'Mushrooms'], 'Everything on it.'),
  pizza('supreme', 'Hawaiian', 1, ['Ham', 'Pineapple'], 'Ham and pineapple.'),
];

export const SIMPLES = [
  simple('melts', 'Triple Cheese Melt', 49.9, '\u{1F96A}'),
  simple('melts', 'Spicy Chicken Melt', 54.9, '\u{1F96A}'),
  simple('melts', 'Carnivore Melt', 59.9, '\u{1F96A}'),
  simple('melts', 'Cheeseburger Melt', 59.9, '\u{1F354}'),
  simple('melts', 'Chicken Mayo Melt', 49.9, '\u{1F96A}'),
  simple('melts', 'Mac & Cheese Melt', 54.9, '\u{1F9C0}'),
  simple('sides', 'Chips', 29.9, '\u{1F35F}'),
  simple('sides', 'Loaded Cheesy Chips', 49.9, '\u{1F35F}'),
  simple('sides', 'Cheesy Grillers', 39.9, '\u{1F32D}'),
  simple('sides', 'Garlic Bread', 34.9, '\u{1F956}'),
  simple('sides', 'Chicken Nuggets', 44.9, '\u{1F357}'),
  simple('sides', 'Chicken Wings', 54.9, '\u{1F357}'),
  simple('sweet', 'Giant Choc Chip Cookie', 49.9, '\u{1F36A}'),
  simple('sweet', 'Choc Dessert Pizza', 54.9, '\u{1F36B}'),
  simple('sweet', 'Cinnamon Melt', 44.9, '\u{1F369}'),
  simple('drinks', 'Coke 330ml', 19.9, '\u{1F964}'),
  simple('drinks', 'Coke No Sugar 330ml', 19.9, '\u{1F964}'),
  simple('drinks', 'Bonaqua 500ml', 15.9, '\u{1F4A7}'),
  simple('drinks', 'Sprite 330ml', 19.9, '\u{1F964}'),
  simple('drinks', 'Fanta Orange 330ml', 19.9, '\u{1F964}'),
  simple('drinks', 'Coke 1.5L', 39.9, '\u{1F964}'),
  simple('drinks', 'Coke No Sugar 1.5L', 39.9, '\u{1F964}'),
];

export const DEALS = [
  { id: 'deals:boss', name: 'Boss Saver Deal', cat: 'deals', type: 'deal', price: 39.9, icon: '\u{1F355}',
    desc: 'Any Boss pizza and a FREE 440ml drink.',
    slots: [{ label: 'Boss Pizza', from: 'pizza', size: 'Small' }, { label: 'Drink', from: 'drink' }] },
  { id: 'deals:double', name: 'Double Deal', cat: 'deals', type: 'deal', price: 169.9, icon: '\u{1F355}',
    desc: 'Two large pizzas and a 1.5L drink.',
    slots: [{ label: 'Pizza 1', from: 'pizza', size: 'Large' }, { label: 'Pizza 2', from: 'pizza', size: 'Large' }, { label: 'Drink', from: 'drink15' }] },
  { id: 'deals:lunch', name: 'Lunch Deal + Coke', cat: 'deals', type: 'deal', price: 79.9, icon: '\u{1F355}',
    desc: 'A medium pizza and a Coke.',
    slots: [{ label: 'Pizza', from: 'pizza', size: 'Medium' }, { label: 'Drink', from: 'drink' }] },
  { id: 'deals:hutdoubles', name: 'Hut Doubles Large', cat: 'deals', type: 'deal', price: 224.9, icon: '\u{1F355}',
    desc: 'Two large pizzas of your choice.',
    slots: [{ label: 'Pizza 1', from: 'pizza', size: 'Large' }, { label: 'Pizza 2', from: 'pizza', size: 'Large' }] },
];

export const ITEMS = [...DEALS, ...PIZZAS, ...SIMPLES];
export const itemById = (id) => ITEMS.find((i) => i.id === id);
export const itemsIn = (cat) => ITEMS.filter((i) => i.cat === cat);
export const slotOptions = (slot) => {
  if (slot.from === 'pizza') return PIZZAS;
  const d = SIMPLES.filter((i) => i.cat === 'drinks');
  return slot.from === 'drink15' ? d.filter((i) => i.name.includes('1.5L')) : d.filter((i) => !i.name.includes('1.5L'));
};

export const SIZES = ['Small', 'Medium', 'Large'];
export const CRUSTS = ['Pan', 'Traditional'];
export const SAUCES = ['Marinara', 'BBQ', 'Fiery', 'Sweet Chilli'];
export const TOPPINGS = ['Red Onion', 'Jalapenos', 'Olives', 'Mushrooms', 'Feta', 'Pepperoni', 'Chicken', 'Pineapple',
  'Peppadew', 'Diced Tomato', 'Beef Sausage', 'Spring Onion', 'Bacon', 'Green Pepper', 'Avo', 'Beef'];
export const TOPPING_PRICE = 15;
export const UPSELL = ['sweet:Giant Choc Chip Cookie', 'drinks:Bonaqua 500ml', 'melts:Carnivore Melt', 'sides:Chips'];

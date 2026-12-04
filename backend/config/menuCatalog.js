/**
 * Sketch Cafe - Official Trusted Menu Catalog
 * Serves as the single source of truth for all menu items, prices, and backend price verification
 */

const MENU_ITEMS = [
  // Paratha Specials
  {
    id: 'item_stuffed_paratha',
    name: 'Stuffed Paratha',
    category: 'Paratha Specials',
    price: 35.0,
    time: '08:00AM – 11:00AM',
    description: 'Fresh tandoor whole wheat paratha with spiced vegetable filling',
    icon: '🥞',
    image: 'images/thumb-1.jpg',
  },
  {
    id: 'item_paneer_paratha',
    name: 'Paneer Paratha',
    category: 'Paratha Specials',
    price: 52.0,
    time: '08:00AM – 11:00AM',
    description: 'Spiced cottage cheese filling served hot with curd and pickle',
    icon: '🥞',
    image: 'images/thumb-1.jpg',
  },
  {
    id: 'item_egg_paratha',
    name: 'Egg Paratha',
    category: 'Paratha Specials',
    price: 45.0,
    time: '08:00AM – 11:00AM',
    description: 'Golden flatbread pan-toasted with seasoned fluffy egg omelette',
    icon: '🥞',
    image: 'images/thumb-1.jpg',
  },

  // North Indian Favourites
  {
    id: 'item_rice_combo',
    name: 'Rice Combo',
    category: 'North Indian Favourites',
    price: 55.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: 'Steamed basmati rice with daily dal tadka and seasonal subzi',
    icon: '🍛',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_chapati_combo',
    name: 'Chapati Combo',
    category: 'North Indian Favourites',
    price: 55.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: '3 soft phulkas served with spiced curry and cooling raita',
    icon: '🫓',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_egg_curry_rice',
    name: 'Egg Curry with Rice/Chapati',
    category: 'North Indian Favourites',
    price: 78.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: 'Boiled eggs simmered in rich onion-tomato gravy with rice or roti',
    icon: '🍛',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_chicken_curry_rice',
    name: 'Chicken Curry with Rice/Chapati',
    category: 'North Indian Favourites',
    price: 155.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: 'Tender chicken braised in aromatic homestyle gravy with rice or roti',
    icon: '🍗',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_chicken_curry',
    name: 'Chicken Curry',
    category: 'North Indian Favourites',
    price: 120.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: 'Authentic Punjabi style slow-cooked chicken portion',
    icon: '🍗',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_egg_curry',
    name: 'Egg Curry',
    category: 'North Indian Favourites',
    price: 47.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: 'Two eggs in spiced homestyle gravy',
    icon: '🥚',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_north_indian_thali',
    name: 'North Indian Thali',
    category: 'North Indian Favourites',
    price: 84.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: 'Complete meal: Paneer dish, dal, 3 chapatis, jeera rice, salad & sweet',
    icon: '🍱',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_fish_curry_combo',
    name: 'Fish Curry Combo',
    category: 'North Indian Favourites',
    price: 170.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: 'Fresh river fish fillet simmered in mustard-spiced gravy with rice',
    icon: '🐟',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_mutton_curry_combo',
    name: 'Mutton Curry Combo',
    category: 'North Indian Favourites',
    price: 195.0,
    time: '12:30PM – 02:30PM & 07:30PM – 09:30PM',
    description: 'Slow-braised tender goat meat in rich royal spices with basmati rice',
    icon: '🍖',
    image: 'images/thumb-2.jpg',
  },

  // South Indian Specials
  {
    id: 'item_idli_sambhar',
    name: 'Idli Sambhar (2 pcs)',
    category: 'South Indian Specials',
    price: 47.0,
    time: '08:00AM – 09:30PM',
    description: 'Steamed fluffy rice cakes with piping hot lentil sambhar & coconut chutney',
    icon: '⚪',
    image: 'images/thumb-3.jpg',
  },
  {
    id: 'item_medu_vada_sambhar',
    name: 'Medu Vada Sambhar (2 pcs)',
    category: 'South Indian Specials',
    price: 47.0,
    time: '08:00AM – 09:30PM',
    description: 'Crispy fried black gram donuts with fresh coriander chutney & sambhar',
    icon: '🍩',
    image: 'images/thumb-3.jpg',
  },
  {
    id: 'item_masala_dosa',
    name: 'Masala Dosa',
    category: 'South Indian Specials',
    price: 63.0,
    time: '08:00AM – 09:30PM',
    description: 'Crispy fermented rice crepe stuffed with aromatic spiced potato mash',
    icon: '🥟',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_mysore_masala_dosa',
    name: 'Mysore Masala Dosa',
    category: 'South Indian Specials',
    price: 78.0,
    time: '08:00AM – 09:30PM',
    description: 'Crisp golden crepe layered with fiery red garlic chutney & potato filling',
    icon: '🥟',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_cheese_masala_dosa',
    name: 'Cheese Masala Dosa',
    category: 'South Indian Specials',
    price: 85.0,
    time: '08:00AM – 09:30PM',
    description: 'Classic potato masala dosa crowned with melted mozzarella & cheddar',
    icon: '🧀',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_paneer_dosa',
    name: 'Paneer Dosa',
    category: 'South Indian Specials',
    price: 78.0,
    time: '08:00AM – 09:30PM',
    description: 'Crispy crepe generously layered with seasoned crumbled cottage cheese',
    icon: '🥟',
    image: 'images/thumb-2.jpg',
  },
  {
    id: 'item_onion_uttapam',
    name: 'Onion Uttapam',
    category: 'South Indian Specials',
    price: 63.0,
    time: '08:00AM – 09:30PM',
    description: 'Thick savory pancake topped with caramelized shallots and green chilies',
    icon: '🥞',
    image: 'images/thumb-3.jpg',
  },
  {
    id: 'item_cheese_uttapam',
    name: 'Cheese Uttapam',
    category: 'South Indian Specials',
    price: 78.0,
    time: '08:00AM – 09:30PM',
    description: 'Savory rice-lentil pancake loaded with molten cheese & fresh herbs',
    icon: '🧀',
    image: 'images/thumb-3.jpg',
  },
  {
    id: 'item_chole_bhature',
    name: 'Chole Bhature',
    category: 'South Indian Specials',
    price: 63.0,
    time: '08:00AM – 09:30PM',
    description: 'Puffy deep-fried bhaturas with tangy, spiced chickpeas and pickled onions',
    icon: '🫓',
    image: 'images/thumb-1.jpg',
  },
  {
    id: 'item_poori_bhaji',
    name: 'Poori Bhaji (4 Pcs)',
    category: 'South Indian Specials',
    price: 52.0,
    time: '08:00AM – 09:30PM',
    description: 'Golden whole wheat pooris served with tempered spiced potato bhaji',
    icon: '🫓',
    image: 'images/thumb-1.jpg',
  },
  {
    id: 'item_bread_omelette',
    name: 'Bread Omelette',
    category: 'South Indian Specials',
    price: 47.0,
    time: '08:00AM – 09:30PM',
    description: 'Two slices of toasted sandwich bread wrapped inside double-egg omelette',
    icon: '🥪',
    image: 'images/thumb-1.jpg',
  },
  {
    id: 'item_boiled_egg',
    name: 'Boiled Egg (2 pcs)',
    category: 'South Indian Specials',
    price: 21.0,
    time: '08:00AM – 09:30PM',
    description: 'Farm-fresh hard-boiled eggs with black pepper and rock salt sprinkle',
    icon: '🥚',
    image: 'images/thumb-1.jpg',
  },

  // Artisanal Slow Brews & Specialty Coffee
  {
    id: 'item_artisanal_brew',
    name: 'Sketch Artisanal Brew',
    category: 'Beverages & Slow Brews',
    price: 42.0,
    time: 'All Day',
    description: 'Slow-dripped South Indian chicory blend filter coffee served foamy and hot',
    icon: '☕',
    image: 'images/thumb-1.jpg',
  },
  {
    id: 'item_espresso',
    name: 'Sketch Espresso',
    category: 'Beverages & Slow Brews',
    price: 35.0,
    time: 'All Day',
    description: 'Full-bodied single origin dark roasted espresso with golden crema',
    icon: '☕',
    image: 'images/thumb-1.jpg',
  },
  {
    id: 'item_caramel_latte',
    name: 'Caramel Latte',
    category: 'Beverages & Slow Brews',
    price: 45.0,
    time: 'All Day',
    description: 'Silky steamed whole milk, dark espresso, and handcrafted salted caramel',
    icon: '☕',
    image: 'images/thumb-1.jpg',
  },
];

/**
 * Validates requested items against the official trusted catalog and recalculates totals
 * Protects against frontend price tampering
 */
const validateAndCalculateOrder = (submittedItems, couponCode = '') => {
  if (!Array.isArray(submittedItems) || submittedItems.length === 0) {
    throw new Error('Order must contain at least one valid item');
  }

  const verifiedItems = [];
  let subtotal = 0;

  submittedItems.forEach((subItem) => {
    const qty = parseInt(subItem.quantity, 10);
    if (!qty || qty <= 0 || qty > 50) {
      throw new Error(`Invalid quantity for item '${subItem.name}'`);
    }

    // Lookup in trusted menu catalog (case-insensitive name match or ID match)
    const catalogItem = MENU_ITEMS.find(
      (m) =>
        m.name.toLowerCase() === (subItem.name || '').trim().toLowerCase() ||
        m.id === subItem.id
    );

    if (!catalogItem) {
      throw new Error(`Menu item '${subItem.name}' is not recognized in our restaurant catalog`);
    }

    const itemTotal = catalogItem.price * qty;
    subtotal += itemTotal;

    verifiedItems.push({
      id: catalogItem.id,
      name: catalogItem.name,
      category: catalogItem.category,
      price: catalogItem.price,
      quantity: qty,
      image: catalogItem.image || subItem.image || 'images/thumb-1.jpg',
      icon: catalogItem.icon,
      itemTotal: Math.round(itemTotal * 100) / 100,
    });
  });

  // Validate Coupon
  let discount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const code = couponCode.trim().toUpperCase();
    if (code === 'SKETCH10' || code === 'WELCOME10') {
      discount = Math.round((subtotal * 0.1) * 100) / 100;
      appliedCoupon = { code, discountPercent: 10 };
    } else if (code === 'STUDENT15') {
      discount = Math.round((subtotal * 0.15) * 100) / 100;
      appliedCoupon = { code, discountPercent: 15 };
    } else if (code === 'APOLLO20') {
      discount = Math.round((subtotal * 0.2) * 100) / 100;
      appliedCoupon = { code, discountPercent: 20 };
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const tax = Math.round((discountedSubtotal * 0.05) * 100) / 100; // 5% GST
  const total = Math.round((discountedSubtotal + tax) * 100) / 100;

  return {
    verifiedItems,
    subtotal: Math.round(subtotal * 100) / 100,
    discount,
    appliedCoupon,
    tax,
    total,
  };
};

module.exports = {
  MENU_ITEMS,
  validateAndCalculateOrder,
};

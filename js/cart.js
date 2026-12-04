/**
 * Sketch Cafe - Shared Cart State Manager
 */

const DEFAULT_CART_ITEMS = [
  {
    name: 'Paneer Paratha',
    price: 52.0,
    quantity: 2,
    icon: '🥞',
    image: 'images/thumb-1.jpg',
    description: 'Spiced cottage cheese filling • Curd & pickle',
  },
  {
    name: 'Masala Dosa',
    price: 63.0,
    quantity: 1,
    icon: '🥟',
    image: 'images/thumb-2.jpg',
    description: 'Crispy rice crepe • Potato masala • Chutneys',
  },
  {
    name: 'Idli Sambhar (2 pcs)',
    price: 47.0,
    quantity: 1,
    icon: '⚪',
    image: 'images/thumb-3.jpg',
    description: 'Steamed rice cakes • Aromatic lentil stew',
  },
];

const CartManager = {
  CART_KEY: 'sketch_cart_items',
  COUPON_KEY: 'sketch_applied_coupon',

  getCart() {
    const stored = localStorage.getItem(this.CART_KEY);
    if (!stored) {
      // Initialize with default items so existing cart/checkout match design
      this.saveCart(DEFAULT_CART_ITEMS);
      return [...DEFAULT_CART_ITEMS];
    }
    try {
      return JSON.parse(stored);
    } catch (e) {
      return [...DEFAULT_CART_ITEMS];
    }
  },

  saveCart(items) {
    localStorage.setItem(this.CART_KEY, JSON.stringify(items));
    this.updateHeaderCartBadge();
    window.dispatchEvent(new CustomEvent('sketch:cart-updated', { detail: { items } }));
  },

  addToCart(item) {
    const cart = this.getCart();
    const existingIndex = cart.findIndex((i) => i.name.toLowerCase() === item.name.toLowerCase());

    if (existingIndex > -1) {
      cart[existingIndex].quantity += item.quantity || 1;
    } else {
      cart.push({
        name: item.name,
        price: parseFloat(item.price),
        quantity: item.quantity || 1,
        icon: item.icon || '☕',
        image: item.image || 'images/thumb-1.jpg',
        description: item.description || '',
      });
    }

    this.saveCart(cart);
    return cart;
  },

  removeFromCart(itemName) {
    let cart = this.getCart();
    cart = cart.filter((i) => i.name.toLowerCase() !== itemName.toLowerCase());
    this.saveCart(cart);
    return cart;
  },

  updateQuantity(itemName, delta) {
    let cart = this.getCart();
    const item = cart.find((i) => i.name.toLowerCase() === itemName.toLowerCase());

    if (item) {
      item.quantity += delta;
      if (item.quantity <= 0) {
        cart = cart.filter((i) => i.name.toLowerCase() !== itemName.toLowerCase());
      }
      this.saveCart(cart);
    }
    return cart;
  },

  clearCart() {
    localStorage.removeItem(this.CART_KEY);
    localStorage.removeItem(this.COUPON_KEY);
    this.saveCart([]);
  },

  getCoupon() {
    try {
      return JSON.parse(localStorage.getItem(this.COUPON_KEY));
    } catch (e) {
      return null;
    }
  },

  setCoupon(coupon) {
    if (coupon) {
      localStorage.setItem(this.COUPON_KEY, JSON.stringify(coupon));
    } else {
      localStorage.removeItem(this.COUPON_KEY);
    }
    this.updateHeaderCartBadge();
  },

  getTotals() {
    const items = this.getCart();
    let subtotal = 0;
    let count = 0;

    items.forEach((item) => {
      subtotal += item.price * item.quantity;
      count += item.quantity;
    });

    const coupon = this.getCoupon();
    let discount = 0;
    if (coupon && coupon.discountPercent) {
      discount = Math.round((subtotal * (coupon.discountPercent / 100)) * 100) / 100;
    }

    const discountedSubtotal = Math.max(0, subtotal - discount);
    const tax = Math.round((discountedSubtotal * 0.05) * 100) / 100; // 5% GST
    const total = Math.round((discountedSubtotal + tax) * 100) / 100;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      discount,
      coupon,
      tax,
      total,
      count,
      items,
    };
  },

  updateHeaderCartBadge() {
    const { count } = this.getTotals();
    // Update badge in shared header (.cart-pill__count)
    document.querySelectorAll('.cart-pill__count, .cart-count-badge').forEach((el) => {
      el.textContent = count;
    });
  },
};

// Initialize badges on load
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    CartManager.updateHeaderCartBadge();
  });
}

window.SketchCart = CartManager;

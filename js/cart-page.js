/**
 * Sketch Cafe - Cart Page Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  const cartItemsContainer = document.querySelector('.cart__items');
  const summaryTotalSpan = document.querySelector('.summary__total span');
  const summaryTotalContainer = document.querySelector('.summary__total');
  const couponForm = document.querySelector('.coupon');
  const couponInput = document.getElementById('code');
  const proceedBtn = document.querySelector('.cta');

  if (!cartItemsContainer) return;

  const renderCart = () => {
    const totals = SketchCart.getTotals();
    const { items, subtotal, discount, coupon, total } = totals;

    // Clear existing item articles (keep the back link)
    const existingArticles = cartItemsContainer.querySelectorAll('.cart-item, .empty-cart-msg');
    existingArticles.forEach((el) => el.remove());

    const backLink = cartItemsContainer.querySelector('.back-link');

    if (items.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-cart-msg';
      emptyDiv.style.cssText = `
        padding: 40px 20px;
        text-align: center;
        background: var(--card);
        border-radius: 12px;
        color: var(--muted-2);
      `;
      emptyDiv.innerHTML = `
        <p style="font-size: 28px; margin-bottom: 8px;">🛒</p>
        <h3 style="font-size: 18px; margin-bottom: 8px; color: var(--ink);">Your Basket is Empty</h3>
        <p style="font-size: 14px; margin-bottom: 16px;">Explore our handcrafted coffee and fresh artisanal snacks.</p>
        <a class="btn btn--primary btn--sm" href="menu.html">View Our Menu &rarr;</a>
      `;
      cartItemsContainer.insertBefore(emptyDiv, backLink);

      if (summaryTotalSpan) summaryTotalSpan.innerHTML = '&#8377;0.00';
      if (proceedBtn) {
        proceedBtn.style.opacity = '0.5';
        proceedBtn.style.pointerEvents = 'none';
      }
      return;
    }

    if (proceedBtn) {
      proceedBtn.style.opacity = '1';
      proceedBtn.style.pointerEvents = 'auto';
    }

    // Render each item
    items.forEach((item) => {
      const article = document.createElement('article');
      article.className = 'cart-item';
      const itemTotal = (item.price * item.quantity).toFixed(2);

      article.innerHTML = `
        <div class="cart-item__info">
          <span class="cart-item__icon">${item.icon || '☕'}</span>
          <h2>${item.name}</h2>
        </div>
        <div class="cart-item__controls">
          <div class="qty">
            <button class="qty__btn btn-decrease" aria-label="Decrease ${item.name}">&minus;</button>
            <span class="qty__value">${item.quantity}</span>
            <button class="qty__btn btn-increase" aria-label="Increase ${item.name}">+</button>
          </div>
          <span class="cart-item__total">&#8377;${itemTotal}</span>
          <button class="cart-item__remove" aria-label="Remove ${item.name}">&times;</button>
        </div>
      `;

      // Event handlers
      article.querySelector('.btn-decrease').addEventListener('click', () => {
        SketchCart.updateQuantity(item.name, -1);
        renderCart();
      });

      article.querySelector('.btn-increase').addEventListener('click', () => {
        SketchCart.updateQuantity(item.name, 1);
        renderCart();
      });

      article.querySelector('.cart-item__remove').addEventListener('click', () => {
        SketchCart.removeFromCart(item.name);
        SketchUI.showToast(`Removed ${item.name} from cart`, 'info');
        renderCart();
      });

      cartItemsContainer.insertBefore(article, backLink);
    });

    // Update Summary
    if (summaryTotalContainer) {
      if (coupon && discount > 0) {
        summaryTotalContainer.innerHTML = `
          <div style="flex: 1;">
            <div><strong>Subtotal: &#8377;${subtotal.toFixed(2)}</strong></div>
            <div style="color: #4caf50; font-size: 13px; font-weight: 600; margin-top: 4px;">
              Coupon (${coupon.code}): -&#8377;${discount.toFixed(2)}
              <button id="remove-coupon-btn" type="button" style="background: none; border: 0; color: #c47a47; cursor: pointer; text-decoration: underline; margin-left: 6px; font-size: 11px;">Remove</button>
            </div>
            <small style="color: var(--muted-2); display: block; margin-top: 2px;">GST calculated at checkout</small>
          </div>
          <span>&#8377;${(subtotal - discount).toFixed(2)}</span>
        `;
        const removeCouponBtn = document.getElementById('remove-coupon-btn');
        if (removeCouponBtn) {
          removeCouponBtn.addEventListener('click', () => {
            SketchCart.setCoupon(null);
            SketchUI.showToast('Coupon removed', 'info');
            renderCart();
          });
        }
      } else {
        summaryTotalContainer.innerHTML = `
          <div><strong>Subtotal</strong><small>GST calculated at checkout</small></div>
          <span>&#8377;${subtotal.toFixed(2)}</span>
        `;
      }
    }
  };

  // Handle Coupon Form
  if (couponForm) {
    const couponBtn = couponForm.querySelector('button');

    const handleApplyCoupon = async (e) => {
      e.preventDefault();
      const code = couponInput.value.trim();
      if (!code) {
        SketchUI.showToast('Please enter a coupon code (e.g. SKETCH10, STUDENT15)', 'error');
        return;
      }

      couponBtn.disabled = true;
      couponBtn.textContent = '...';

      const res = await SketchAPI.applyCoupon(code);
      couponBtn.disabled = false;
      couponBtn.textContent = 'Apply';

      if (res.success) {
        SketchCart.setCoupon({
          code: res.code,
          discountPercent: res.discountPercent,
          description: res.description,
        });
        SketchUI.showToast(res.message, 'success');
        couponInput.value = '';
        renderCart();
      } else {
        SketchUI.showToast(res.message || 'Invalid coupon code', 'error');
      }
    };

    couponForm.addEventListener('submit', handleApplyCoupon);
    if (couponBtn) {
      couponBtn.addEventListener('click', handleApplyCoupon);
    }
  }

  // Handle Proceed to Checkout button - Enforce Authentication
  if (proceedBtn) {
    proceedBtn.addEventListener('click', (e) => {
      const totals = SketchCart.getTotals();
      if (totals.items.length === 0) {
        e.preventDefault();
        SketchUI.showToast('Your basket is empty. Please add items from our menu first.', 'error');
        return;
      }

      if (!SketchAPI.isAuthenticated()) {
        e.preventDefault();
        sessionStorage.setItem('sketch_redirect_after_login', 'checkout.html');
        SketchUI.showToast('Please sign in or create an account to proceed to checkout.', 'info');
        setTimeout(() => {
          window.location.href = 'login.html?redirect=checkout.html';
        }, 700);
      }
    });
  }

  // Initial render
  renderCart();
});

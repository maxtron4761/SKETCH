/**
 * Sketch Cafe - Checkout Controller
 * Direct Order Placement Flow
 * Flow: Authenticate -> Review Basket -> Enter Customer Details -> Place Order -> Confirmed
 */

document.addEventListener('DOMContentLoaded', async () => {
  const form = document.querySelector('.checkout__grid');
  if (!form) return;

  // 1. STRICT AUTHENTICATION CHECK
  if (!SketchAPI.isAuthenticated()) {
    sessionStorage.setItem('sketch_redirect_after_login', 'checkout.html');
    SketchUI.showToast('Please sign in or register to complete your order.', 'info');
    setTimeout(() => {
      window.location.href = 'login.html?redirect=checkout.html';
    }, 700);
    return;
  }

  const firstNameInput = document.getElementById('fn');
  const lastNameInput = document.getElementById('ln');
  const emailInput = document.getElementById('ce');
  const phoneInput = document.getElementById('ph');
  const orderList = document.querySelector('.order__list');
  const countBadge = document.querySelector('.order__head .count');
  const submitBtn = document.querySelector('.btn-cta');

  // Pre-fill user data from database/session
  const currentUser = SketchAPI.getCurrentUser();
  if (currentUser) {
    if (currentUser.name) {
      const parts = currentUser.name.trim().split(' ');
      if (firstNameInput && !firstNameInput.value) firstNameInput.value = parts[0] || '';
      if (lastNameInput && !lastNameInput.value) lastNameInput.value = parts.slice(1).join(' ') || '';
    }
    if (currentUser.email && emailInput && !emailInput.value) {
      emailInput.value = currentUser.email;
      emailInput.readOnly = true; // Email is tied to user account
    }
    if (currentUser.phone && phoneInput && !phoneInput.value) {
      phoneInput.value = currentUser.phone.replace('+91', '').trim();
    }
  }

  // Render Checkout Basket
  const renderCheckoutBasket = () => {
    const totals = SketchCart.getTotals();
    const { items, count, subtotal, discount, coupon, tax, total } = totals;

    if (items.length === 0) {
      if (orderList) {
        orderList.innerHTML = `
          <li style="padding: 24px 0; text-align: center; color: var(--muted-2);">
            Your basket is empty.<br><br>
            <a href="menu.html" class="btn btn--primary btn--sm">Browse Menu</a>
          </li>
        `;
      }
      if (countBadge) countBadge.textContent = '0 Items';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Basket is Empty';
      }
      return;
    }

    if (countBadge) countBadge.textContent = `${count} ${count === 1 ? 'Item' : 'Items'}`;

    if (orderList) {
      orderList.innerHTML = items
        .map(
          (item) => `
        <li class="order-item">
          <img src="${item.image || 'images/thumb-1.jpg'}" alt="${item.name}" width="52" height="52" style="object-fit: cover; border-radius: 6px;">
          <div>
            <div class="order-item__row">
              <span>${item.name}</span>
              <span>&#8377;${(item.price * item.quantity).toFixed(2)}</span>
            </div>
            <p>Qty: ${item.quantity} &bull; &#8377;${item.price.toFixed(2)} each</p>
          </div>
        </li>
      `
        )
        .join('');

      let summaryRows = `
        <li style="display: flex; justify-content: space-between; padding: 10px 0 6px; font-size: 13.5px; color: #736259; border-top: 1px solid #e2ddd5;">
          <span>Subtotal</span>
          <span>&#8377;${subtotal.toFixed(2)}</span>
        </li>
      `;

      if (coupon && discount > 0) {
        summaryRows += `
          <li style="display: flex; justify-content: space-between; padding: 4px 0; font-size: 13.5px; color: #4caf50; font-weight: 600;">
            <span>Discount (${coupon.code})</span>
            <span>-&#8377;${discount.toFixed(2)}</span>
          </li>
        `;
      }

      summaryRows += `
        <li style="display: flex; justify-content: space-between; padding: 4px 0; font-size: 13.5px; color: #736259;">
          <span>GST (5%)</span>
          <span>&#8377;${tax.toFixed(2)}</span>
        </li>
        <li style="display: flex; justify-content: space-between; padding: 10px 0; font-size: 16px; font-weight: 700; color: var(--accent-dark); border-top: 1px dashed #d8c2b6; margin-top: 6px;">
          <span>Order Total</span>
          <span>&#8377;${total.toFixed(2)}</span>
        </li>
      `;

      orderList.innerHTML += summaryRows;
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `Place Order — &#8377;${total.toFixed(2)}`;
    }
  };

  renderCheckoutBasket();

  // Handle Form Submission -> Direct Order Placement
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const totals = SketchCart.getTotals();
    if (totals.items.length === 0) {
      SketchUI.showToast('Your basket is empty. Please add items before placing order.', 'error');
      return;
    }

    const firstName = firstNameInput ? firstNameInput.value.trim() : '';
    const lastName = lastNameInput ? lastNameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const phone = phoneInput ? phoneInput.value.trim() : '';

    if (!firstName || !lastName) {
      SketchUI.showToast('Please enter your first and last name.', 'error');
      if (!firstName && firstNameInput) firstNameInput.focus();
      else if (lastNameInput) lastNameInput.focus();
      return;
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!email || !emailRegex.test(email)) {
      SketchUI.showToast('Please enter a valid email address.', 'error');
      if (emailInput) emailInput.focus();
      return;
    }

    if (!phone || phone.length < 8) {
      SketchUI.showToast('Please enter a valid mobile number for order updates.', 'error');
      if (phoneInput) phoneInput.focus();
      return;
    }

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Placing Your Order...';

    const orderPayload = {
      customer: {
        name: `${firstName} ${lastName}`.trim(),
        email,
        phone,
      },
      items: totals.items,
      couponCode: totals.coupon ? totals.coupon.code : '',
    };

    try {
      const res = await SketchAPI.createOrder(orderPayload);

      if (res.success && res.data) {
        SketchUI.showToast(`Order #${res.data.orderNumber} placed successfully!`, 'success');
        sessionStorage.setItem('sketch_last_order', JSON.stringify(res.data));
        SketchCart.clearCart();
        setTimeout(() => {
          window.location.href = `order-confirmed.html?order=${res.data.orderNumber}`;
        }, 500);
      } else {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
        SketchUI.showToast(res.message || 'Failed to place order. Please try again.', 'error');
      }
    } catch (err) {
      console.error('Checkout error:', err);
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
      SketchUI.showToast('An unexpected error occurred while placing order.', 'error');
    }
  });
});

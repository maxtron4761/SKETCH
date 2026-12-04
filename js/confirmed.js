/**
 * Sketch Cafe - Order Confirmed Receipt Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  const chipEl = document.querySelector('.chip');
  const guestDetailsEl = document.querySelector('.receipt__meta div:first-child strong');
  const pickupEl = document.querySelector('.receipt__meta .accent');
  const itemsUl = document.querySelector('.receipt__items ul');
  const totalsDiv = document.querySelector('.totals');

  let order = null;

  // 1. Try sessionStorage first (most immediate from checkout)
  const stored = sessionStorage.getItem('sketch_last_order');
  if (stored) {
    try {
      order = JSON.parse(stored);
    } catch (e) {}
  }

  // 2. If not in session, check URL query param ?order=SC-...
  const urlParams = new URLSearchParams(window.location.search);
  const orderParam = urlParams.get('order');

  if (!order && orderParam) {
    const res = await SketchAPI.getOrderById(orderParam);
    if (res.success && res.data) {
      order = res.data;
    }
  }

  if (!order) return; // Keep default template design if viewed directly

  // Update receipt with dynamic placed order
  if (chipEl) {
    chipEl.innerHTML = `ORDER RECEIVED &bull; #${order.orderNumber}`;
  }

  if (guestDetailsEl && order.customer) {
    guestDetailsEl.textContent = `${order.customer.firstName} ${order.customer.lastName}`.toUpperCase();
  }

  if (pickupEl && order.pickupTime) {
    pickupEl.textContent = order.pickupTime;
  }

  if (itemsUl && order.items && order.items.length > 0) {
    itemsUl.innerHTML = order.items
      .map(
        (item) => `
      <li>
        <span class="qtybox">${item.quantity}</span>
        <div>
          <strong>${item.name}</strong>
          <small>Freshly handcrafted for your order</small>
        </div>
        <b>&#8377;${(item.price * item.quantity).toFixed(2)}</b>
      </li>
    `
      )
      .join('');
  }

  if (totalsDiv) {
    let discountHtml = '';
    if (order.discount && order.discount > 0) {
      discountHtml = `
        <p style="color: #4caf50;"><span>Discount Applied</span><span>-₹${order.discount.toFixed(2)}</span></p>
      `;
    }

    totalsDiv.innerHTML = `
      <p><span>Subtotal</span><span>₹${order.subtotal.toFixed(2)}</span></p>
      ${discountHtml}
      <p><span>GST (5%)</span><span>₹${order.tax.toFixed(2)}</span></p>
      <p class="totals__grand"><span>Order Total</span><strong>₹${order.total.toFixed(2)}</strong></p>
    `;
  }
});

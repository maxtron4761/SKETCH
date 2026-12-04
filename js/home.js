/**
 * Sketch Cafe - Customer Home Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Personalize greeting if user is logged in
  const userRaw = localStorage.getItem('sketch_user');
  if (userRaw) {
    try {
      const user = JSON.parse(userRaw);
      const greetingHeading = document.querySelector('.customer-header h1');
      if (greetingHeading && user.name) {
        greetingHeading.innerHTML = `Welcome Back, <em>${user.name}</em>`;
      }
    } catch (e) {}
  }

  // 2. Handle "+ Add" buttons on Recommended items
  const recommendCards = document.querySelectorAll('.recommend-card');
  recommendCards.forEach((card) => {
    const titleEl = card.querySelector('.item-title');
    const priceEl = card.querySelector('.item-price');
    const addBtn = card.querySelector('.add-cart-btn');

    if (!titleEl || !priceEl || !addBtn) return;

    addBtn.addEventListener('click', () => {
      const name = titleEl.textContent.trim();
      const price = parseFloat(priceEl.textContent.replace(/[^0-9.]/g, '')) || 0;

      SketchCart.addToCart({
        name,
        price,
        quantity: 1,
      });

      SketchUI.showToast(`Added ${name} to your cart!`, 'success');

      const oldText = addBtn.textContent;
      addBtn.textContent = '✓ Added';
      addBtn.style.background = '#2e4934';
      addBtn.style.color = '#fff';

      setTimeout(() => {
        addBtn.textContent = oldText;
        addBtn.style.background = '';
        addBtn.style.color = '';
      }, 1200);
    });
  });

  // 3. Handle "1-Click Reorder" buttons
  const orderCards = document.querySelectorAll('.order-card-dark');
  orderCards.forEach((card) => {
    const reorderBtn = card.querySelector('.reorder-btn');
    if (!reorderBtn) return;

    reorderBtn.addEventListener('click', () => {
      const itemRows = card.querySelectorAll('.order-item-row');
      let itemsAdded = 0;

      itemRows.forEach((row) => {
        const qtyName = row.querySelector('.qty-name');
        const priceEl = row.querySelector('.price');

        if (qtyName && priceEl) {
          const match = qtyName.textContent.match(/(\d+)\s*×\s*(.+)/);
          const qty = match ? parseInt(match[1], 10) : 1;
          const name = match ? match[2].trim() : qtyName.textContent.trim();
          const totalPrice = parseFloat(priceEl.textContent.replace(/[^0-9.]/g, '')) || 0;
          const unitPrice = totalPrice / qty;

          SketchCart.addToCart({
            name,
            price: unitPrice,
            quantity: qty,
          });
          itemsAdded += qty;
        }
      });

      SketchUI.showToast(`Reorder added to your basket (${itemsAdded} items)!`, 'success');

      const oldText = reorderBtn.textContent;
      reorderBtn.textContent = '✓ Reordered!';
      setTimeout(() => {
        reorderBtn.textContent = oldText;
      }, 1500);
    });
  });

  // 4. Fetch latest live order for authenticated customer (never exposes all customer orders publicly)
  try {
    if (SketchAPI.isAuthenticated()) {
      const res = await SketchAPI.getMyOrders();
      const orders = res && res.success ? (res.orders || res.data) : null;
      if (Array.isArray(orders) && orders.length > 0) {
        const latestOrder = orders[0];
        const ordersGrid = document.querySelector('.orders-grid');
        if (ordersGrid && latestOrder.orderNumber) {
          // Prepend fresh live order card if not already rendered
          const existingLive = document.getElementById(`order-${latestOrder.orderNumber}`);
          if (!existingLive) {
            const liveCard = document.createElement('div');
            liveCard.id = `order-${latestOrder.orderNumber}`;
            liveCard.className = 'order-card-dark';
            liveCard.style.border = '1px solid #c47a47';

            const itemsListHtml = (latestOrder.items || [])
              .map(
                (i) => `
              <li class="order-item-row">
                <span class="qty-name">${i.quantity} × ${i.name}</span>
                <span class="price">&#8377;${(i.price * i.quantity).toFixed(2)}</span>
              </li>
            `
              )
              .join('');

            liveCard.innerHTML = `
              <div class="order-card-header">
                <span class="order-tag" style="background: #8b4c1d; color: #fff;">Your Recent Order</span>
                <span class="order-date">${latestOrder.orderNumber} &bull; ${latestOrder.status}</span>
              </div>
              <ul class="order-item-list">
                ${itemsListHtml}
              </ul>
              <div class="order-card-footer">
                <div class="total-sum">
                  <span class="total-sum-label">Order Total</span>
                  <span class="total-sum-amount">&#8377;${parseFloat(latestOrder.total || 0).toFixed(2)}</span>
                </div>
                <button class="reorder-btn live-reorder-btn" type="button">1-Click Reorder</button>
              </div>
            `;

            liveCard.querySelector('.live-reorder-btn').addEventListener('click', () => {
              (latestOrder.items || []).forEach((i) => {
                SketchCart.addToCart({
                  name: i.name,
                  price: i.price,
                  quantity: i.quantity,
                });
              });
              SketchUI.showToast(`Added order #${latestOrder.orderNumber} to cart!`, 'success');
            });

            ordersGrid.insertBefore(liveCard, ordersGrid.firstChild);
          }
        }
      }
    }
  } catch (e) {
    console.warn('Orders fetch notice:', e.message);
  }
});

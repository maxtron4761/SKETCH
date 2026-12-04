/**
 * Sketch Cafe - Past Orders Controller
 * Fetches authenticated user's orders from backend (MongoDB Atlas / JSON Fallback)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('orders-container');
  const refreshBtn = document.getElementById('refresh-orders-btn');

  // Check Authentication
  if (!SketchAPI.isAuthenticated()) {
    sessionStorage.setItem('sketch_redirect_after_login', 'orders.html');
    if (container) {
      container.innerHTML = `
        <div class="empty-orders">
          <h3>Sign in to view your orders</h3>
          <p style="color: var(--muted-2); margin: 10px 0 20px;">You need to be signed in to access your order history.</p>
          <a href="login.html?redirect=orders.html" class="btn btn--primary">Sign In</a>
        </div>
      `;
    }
    return;
  }

  const getStatusBadge = (status) => {
    const s = (status || 'Received').toLowerCase();
    let badgeClass = 'badge-received';
    if (s.includes('prep')) badgeClass = 'badge-preparing';
    else if (s.includes('ready')) badgeClass = 'badge-ready';
    else if (s.includes('complete')) badgeClass = 'badge-completed';
    else if (s.includes('cancel')) badgeClass = 'badge-cancelled';

    return `<span class="badge-pill ${badgeClass}">${status || 'Received'}</span>`;
  };

  const loadOrders = async () => {
    if (!container) return;
    container.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--muted-2);">
        Loading your verified order history...
      </div>
    `;

    try {
      const res = await SketchAPI.getMyOrders();

      if (!res.success || !Array.isArray(res.orders) || res.orders.length === 0) {
        container.innerHTML = `
          <div class="empty-orders">
            <h3>No orders placed yet</h3>
            <p style="color: var(--muted-2); margin: 10px 0 20px;">Your delicious brews and treats will show up here once you place an order.</p>
            <a href="menu.html" class="btn btn--primary">Explore Menu</a>
          </div>
        `;
        return;
      }

      container.innerHTML = res.orders
        .map((order) => {
          const orderNum = order.orderNumber || order.id || 'SC-00000';
          const dateStr = order.createdAt
            ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Recent Order';

          const itemsHtml = (order.items || [])
            .map(
              (item) => `
            <tr>
              <td><strong>${item.name}</strong></td>
              <td style="text-align: center; color: var(--muted-2);">Qty: ${item.quantity}</td>
              <td style="text-align: right; font-weight: 600;">&#8377;${((item.price || 0) * (item.quantity || 1)).toFixed(2)}</td>
            </tr>
          `
            )
            .join('');

          let discountRow = '';
          if (order.discount && order.discount > 0) {
            discountRow = `
              <tr>
                <td colspan="2" style="color: #4caf50; font-weight: 600;">Discount ${order.couponCode ? `(${order.couponCode})` : ''}</td>
                <td style="text-align: right; color: #4caf50; font-weight: 600;">-&#8377;${parseFloat(order.discount).toFixed(2)}</td>
              </tr>
            `;
          }

          return `
            <article class="order-card">
              <header class="order-card__head">
                <div>
                  <span class="order-card__num">#${orderNum}</span>
                  <span class="order-card__date">${dateStr}</span>
                </div>
                <div>
                  ${getStatusBadge(order.status)}
                </div>
              </header>
              <div class="order-card__body">
                <table class="order-items-table">
                  <tbody>
                    ${itemsHtml}
                    <tr>
                      <td colspan="2" style="color: var(--muted-2); padding-top: 10px;">Subtotal</td>
                      <td style="text-align: right; padding-top: 10px;">&#8377;${parseFloat(order.subtotal || 0).toFixed(2)}</td>
                    </tr>
                    ${discountRow}
                    <tr>
                      <td colspan="2" style="color: var(--muted-2);">GST (5%)</td>
                      <td style="text-align: right;">&#8377;${parseFloat(order.tax || 0).toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <footer class="order-card__foot">
                <div class="order-total-block">
                  <small>ORDER TOTAL</small>
                  <strong>&#8377;${parseFloat(order.total || 0).toFixed(2)}</strong>
                </div>
                <div>
                  <a href="order-confirmed.html?order=${orderNum}" class="btn btn--light btn--sm" style="margin-right: 8px;">View Receipt</a>
                  <button class="btn-reorder" data-order='${JSON.stringify(order.items || []).replace(/'/g, "&#39;")}' type="button">Reorder Items</button>
                </div>
              </footer>
            </article>
          `;
        })
        .join('');

      // Attach reorder listeners
      container.querySelectorAll('.btn-reorder').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          try {
            const items = JSON.parse(e.currentTarget.getAttribute('data-order'));
            if (Array.isArray(items) && items.length > 0) {
              items.forEach((item) => {
                SketchCart.addItem({
                  id: item.id || item.name,
                  name: item.name,
                  price: item.price,
                  image: item.image || 'images/thumb-1.jpg',
                  quantity: item.quantity || 1,
                });
              });
              SketchUI.showToast('Items added to basket!', 'success');
              setTimeout(() => {
                window.location.href = 'cart.html';
              }, 400);
            }
          } catch (err) {
            console.error('Reorder error:', err);
          }
        });
      });
    } catch (err) {
      console.error('Error loading orders:', err);
      container.innerHTML = `
        <div class="empty-orders">
          <p style="color: #d32f2f;">Failed to retrieve order history from server.</p>
          <button id="retry-orders-btn" class="btn btn--light btn--sm" style="margin-top: 12px;">Try Again</button>
        </div>
      `;
      const retryBtn = document.getElementById('retry-orders-btn');
      if (retryBtn) retryBtn.addEventListener('click', loadOrders);
    }
  };

  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadOrders);
  }

  await loadOrders();
});

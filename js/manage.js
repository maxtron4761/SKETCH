/**
 * Sketch Cafe - Staff Portal & Data Manager Controller
 * Implements interactive frontend CRUD testing for Reservations, Orders, and JSON file
 */

document.addEventListener('DOMContentLoaded', () => {
  // Tab Switching
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => b.classList.remove('active'));
      tabContents.forEach((c) => (c.style.display = 'none'));

      btn.classList.add('active');
      const targetId = btn.getAttribute('data-tab');
      const targetContent = document.getElementById(targetId);
      if (targetContent) targetContent.style.display = 'block';

      if (targetId === 'tab-reservations') loadReservations();
      if (targetId === 'tab-orders') loadOrders();
      if (targetId === 'tab-contacts') loadContacts();
      if (targetId === 'tab-json') loadJsonMaster();
    });
  });

  // Server Status
  const loadStatus = async () => {
    const statusDot = document.getElementById('server-status-dot');
    const statusText = document.getElementById('server-status-text');
    const statusSub = document.getElementById('server-status-sub');
    const mongoBadge = document.getElementById('mongo-badge');

    const res = await SketchAPI.getStatus();
    if (res.success && res.status === 'ONLINE') {
      if (statusDot) statusDot.className = 'status-dot';
      if (statusText) statusText.textContent = 'Server Online (Express.js)';
      if (statusSub) statusSub.textContent = `Node.js Backend &bull; Active Port: 5000 &bull; ${res.environment}`;

      if (mongoBadge) {
        if (res.database && res.database.connected) {
          mongoBadge.textContent = `MongoDB Atlas (${res.database.host})`;
          mongoBadge.style.background = '#e8f5e9';
          mongoBadge.style.color = '#2e7d32';
        } else {
          mongoBadge.textContent = 'MongoDB Atlas (Fallback to JSON Mode)';
          mongoBadge.style.background = '#fff3e0';
          mongoBadge.style.color = '#e65100';
        }
      }
    } else {
      if (statusDot) statusDot.className = 'status-dot offline';
      if (statusText) statusText.textContent = 'Backend Offline';
      if (statusSub) statusSub.textContent = 'Please run "npm start" in backend folder to start server on port 5000.';
    }
  };

  // 1. Table Reservations CRUD
  const loadReservations = async () => {
    const tbody = document.getElementById('reservations-tbody');
    const countEl = document.getElementById('res-count');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 20px;">Fetching reservations...</td></tr>';

    const res = await SketchAPI.getReservations();
    if (!res.success || !Array.isArray(res.data) || res.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 30px; color: #736259;">No reservations booked yet. <a href="reserve.html" style="color: #c47a47; text-decoration: underline;">Book a Table</a></td></tr>';
      if (countEl) countEl.textContent = '0';
      return;
    }

    if (countEl) countEl.textContent = res.data.length;

    tbody.innerHTML = res.data
      .map((item) => {
        const id = item._id || item.id;
        const statusClass =
          item.status === 'Confirmed'
            ? 'badge-confirmed'
            : item.status === 'Cancelled'
            ? 'badge-cancelled'
            : 'badge-pending';

        return `
        <tr data-id="${id}">
          <td><code style="font-size: 11px; background: #eee8e0; padding: 2px 6px; border-radius: 4px;">${id.substring(0, 10)}...</code></td>
          <td><strong>${item.name || 'Guest'}</strong></td>
          <td>${item.email}</td>
          <td>${item.date} &bull; ${item.time}</td>
          <td>${item.partySize}</td>
          <td>${item.seatingPreference || 'Indoor'}</td>
          <td>
            <select class="res-status-select" data-id="${id}" style="padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; border: 1px solid var(--border);">
              <option value="Confirmed" ${item.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
              <option value="Seated" ${item.status === 'Seated' ? 'selected' : ''}>Seated</option>
              <option value="Completed" ${item.status === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Cancelled" ${item.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </td>
          <td>
            <button class="action-btn action-btn--delete delete-res-btn" data-id="${id}" type="button">Delete</button>
          </td>
        </tr>
      `;
      })
      .join('');

    // Attach Update listeners
    tbody.querySelectorAll('.res-status-select').forEach((select) => {
      select.addEventListener('change', async (e) => {
        const id = e.target.getAttribute('data-id');
        const newStatus = e.target.value;
        const updateRes = await SketchAPI.updateReservation(id, { status: newStatus });
        if (updateRes.success) {
          SketchUI.showToast(`Reservation #${id.substring(0, 8)} status updated to ${newStatus}`, 'success');
        } else {
          SketchUI.showToast('Failed to update status', 'error');
        }
      });
    });

    // Attach Delete listeners
    tbody.querySelectorAll('.delete-res-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.getAttribute('data-id');
        if (confirm(`Are you sure you want to delete reservation ${id}?`)) {
          const delRes = await SketchAPI.deleteReservation(id);
          if (delRes.success) {
            SketchUI.showToast('Reservation deleted successfully', 'info');
            loadReservations();
          } else {
            SketchUI.showToast('Failed to delete reservation', 'error');
          }
        }
      });
    });
  };

  // 2. Orders CRUD
  const loadOrders = async () => {
    const tbody = document.getElementById('orders-tbody');
    const countEl = document.getElementById('orders-count');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 20px;">Fetching orders...</td></tr>';

    const res = await SketchAPI.getOrders();
    if (!res.success) {
      if (res.status === 401 || res.status === 403) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 30px; color: #c62828;">🔒 Authentication required. Please sign in with staff or administrator credentials to manage customer orders. <a href="login.html" style="color: #8b4c1d; font-weight: 700; text-decoration: underline; margin-left: 6px;">Sign In</a></td></tr>';
      } else {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 30px; color: #c62828;">Failed to load orders: ${res.message || 'Error'}</td></tr>`;
      }
      if (countEl) countEl.textContent = '0';
      return;
    }

    if (!Array.isArray(res.data) || res.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 30px; color: #736259;">No customer orders placed yet. <a href="menu.html" style="color: #c47a47; text-decoration: underline;">Explore Menu</a></td></tr>';
      if (countEl) countEl.textContent = '0';
      return;
    }

    if (countEl) countEl.textContent = res.data.length;

    tbody.innerHTML = res.data
      .map((order) => {
        const id = order.orderNumber || order._id || order.id;
        const itemsSummary = (order.items || []).map((i) => `${i.quantity}× ${i.name}`).join(', ');

        return `
        <tr data-id="${id}">
          <td><strong style="color: #8b4c1d;">${order.orderNumber || id}</strong></td>
          <td>${order.customer ? `${order.customer.firstName} ${order.customer.lastName}` : 'Guest'}</td>
          <td>${order.customer ? `${order.customer.email}<br><small style="color: #736259;">${order.customer.phone}</small>` : ''}</td>
          <td style="max-width: 220px; font-size: 12px;">${itemsSummary}</td>
          <td><strong>&#8377;${parseFloat(order.total || 0).toFixed(2)}</strong></td>
          <td style="font-size: 12px;">${order.pickupTime || 'ASAP'}</td>
          <td>
            <select class="order-status-select" data-id="${id}" style="padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; border: 1px solid var(--border);">
              <option value="Received" ${order.status === 'Received' ? 'selected' : ''}>Received</option>
              <option value="Preparing" ${order.status === 'Preparing' ? 'selected' : ''}>Preparing</option>
              <option value="Ready for Pickup" ${order.status === 'Ready for Pickup' ? 'selected' : ''}>Ready for Pickup</option>
              <option value="Completed" ${order.status === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </td>
          <td>
            <button class="action-btn action-btn--delete delete-order-btn" data-id="${id}" type="button">Delete</button>
          </td>
        </tr>
      `;
      })
      .join('');

    // Attach Status Update
    tbody.querySelectorAll('.order-status-select').forEach((select) => {
      select.addEventListener('change', async (e) => {
        const id = e.target.getAttribute('data-id');
        const newStatus = e.target.value;
        const updateRes = await SketchAPI.updateOrder(id, { status: newStatus });
        if (updateRes.success) {
          SketchUI.showToast(`Order status updated to ${newStatus}`, 'success');
        } else {
          SketchUI.showToast('Failed to update order status', 'error');
        }
      });
    });

    // Attach Delete
    tbody.querySelectorAll('.delete-order-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.getAttribute('data-id');
        if (confirm(`Are you sure you want to delete order ${id}?`)) {
          const delRes = await SketchAPI.deleteOrder(id);
          if (delRes.success) {
            SketchUI.showToast('Order deleted successfully', 'info');
            loadOrders();
          } else {
            SketchUI.showToast('Failed to delete order', 'error');
          }
        }
      });
    });
  };

  // 3. Contacts
  const loadContacts = async () => {
    const tbody = document.getElementById('contacts-tbody');
    const countEl = document.getElementById('contacts-count');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;">Fetching inquiries...</td></tr>';

    const res = await SketchAPI.getContacts();
    if (!res.success || !Array.isArray(res.data) || res.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 30px; color: #736259;">No inquiries submitted yet.</td></tr>';
      if (countEl) countEl.textContent = '0';
      return;
    }

    if (countEl) countEl.textContent = res.data.length;

    tbody.innerHTML = res.data
      .map((item) => {
        const id = item._id || item.id;
        const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Recent';

        return `
        <tr>
          <td><strong>${item.name}</strong></td>
          <td>${item.email}</td>
          <td><span style="font-weight: 600; color: #8b4c1d;">${item.subject || 'Inquiry'}</span></td>
          <td style="max-width: 280px; font-size: 12.5px;">${item.message}</td>
          <td style="font-size: 11.5px; color: #736259;">${dateStr}</td>
          <td>
            <button class="action-btn action-btn--delete delete-contact-btn" data-id="${id}" type="button">Delete</button>
          </td>
        </tr>
      `;
      })
      .join('');

    tbody.querySelectorAll('.delete-contact-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.getAttribute('data-id');
        if (confirm(`Delete message from ${id}?`)) {
          const delRes = await SketchAPI.deleteContact(id);
          if (delRes.success) {
            SketchUI.showToast('Contact message deleted', 'info');
            loadContacts();
          }
        }
      });
    });
  };

  // 4. JSON Master Log
  const loadJsonMaster = async () => {
    const pre = document.getElementById('json-raw-output');
    if (!pre) return;

    pre.textContent = 'Reading backend/data/submissions.json...';
    const res = await SketchAPI.getJsonSubmissions();
    if (res.success && Array.isArray(res.data)) {
      pre.textContent = JSON.stringify(res.data, null, 2);
    } else {
      pre.textContent =
        res.status === 401 || res.status === 403
          ? '🔒 Staff or Administrator authentication required to view raw submissions.'
          : (res.message || 'Error reading submissions.json or file is empty.');
    }
  };

  // 5. Test Direct JSON POST button
  const testJsonBtn = document.getElementById('add-test-submission-btn');
  if (testJsonBtn) {
    testJsonBtn.addEventListener('click', async () => {
      const sample = {
        type: 'evaluation-test-submission',
        evaluator: 'Web Project Evaluation 2 & 3',
        timestamp: new Date().toISOString(),
        feedback: 'Verified JSON file append and retrieval functionality.',
      };

      const res = await SketchAPI.saveJsonSubmission(sample);
      if (res.success) {
        SketchUI.showToast('Saved directly to backend/data/submissions.json!', 'success');
        loadJsonMaster();
      } else {
        SketchUI.showToast('Failed to save to JSON file', 'error');
      }
    });
  }

  // Refresh All
  const refreshBtn = document.getElementById('refresh-all-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      loadStatus();
      loadReservations();
      loadOrders();
      loadContacts();
      loadJsonMaster();
      SketchUI.showToast('Data refreshed from backend', 'info');
    });
  }

  // Initial load
  loadStatus();
  loadReservations();
});

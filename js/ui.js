/**
 * Sketch Cafe - UI Helper Utilities (Toast Notifications, Header Auth State, Weather Banner)
 */

const UI = {
  /**
   * Displays an elegant toast message matching Sketch Cafe colors
   */
  showToast(message, type = 'info') {
    let container = document.getElementById('sketch-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'sketch-toast-container';
      container.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 99999;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-width: 380px;
        pointer-events: none;
      `;
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const isSuccess = type === 'success';
    const isError = type === 'error';

    const bgColor = isSuccess ? '#2e4934' : isError ? '#6b2020' : '#2c1810';
    const icon = isSuccess ? '✓' : isError ? '✕' : 'ℹ';

    toast.style.cssText = `
      background: ${bgColor};
      color: #fff;
      padding: 12px 18px;
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.25);
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      font-size: 13.5px;
      line-height: 1.4;
      display: flex;
      align-items: center;
      gap: 12px;
      border-left: 4px solid ${isSuccess ? '#4caf50' : isError ? '#f44336' : '#c47a47'};
      opacity: 0;
      transform: translateY(12px);
      transition: opacity 0.25s ease, transform 0.25s ease;
      pointer-events: auto;
    `;

    toast.innerHTML = `
      <span style="font-weight: 700; font-size: 16px;">${icon}</span>
      <span style="flex: 1;">${message}</span>
      <button style="background: none; border: 0; color: rgba(255,255,255,0.7); cursor: pointer; font-size: 16px;" aria-label="Close">&times;</button>
    `;

    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    const close = () => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      setTimeout(() => toast.remove(), 250);
    };

    toast.querySelector('button').addEventListener('click', close);
    setTimeout(close, 4000);
  },

  /**
   * Initializes header user status and navigation links
   */
  initAuthUI() {
    const user = window.SketchAPI ? window.SketchAPI.getCurrentUser() : null;
    const isAuth = window.SketchAPI ? window.SketchAPI.isAuthenticated() : false;

    // 1. Update Avatar
    const avatars = document.querySelectorAll('.avatar');
    avatars.forEach((avatar) => {
      if (isAuth && user && user.name) {
        avatar.setAttribute('title', `Hi, ${user.name} • View Profile & Orders`);
        avatar.href = 'profile.html';
        avatar.innerHTML = `<span style="font-size: 12.5px; font-weight: 700; color: #fff;">${user.name.charAt(0).toUpperCase()}</span>`;
      } else {
        avatar.setAttribute('title', 'Sign In or Register');
        avatar.href = 'login.html';
        avatar.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        `;
      }
    });

    // 2. Ensure "Orders" link exists in main navigation
    const navs = document.querySelectorAll('nav.nav, nav.nav-links');
    navs.forEach((nav) => {
      const existingOrdersLink = nav.querySelector('a[href="orders.html"]');
      if (!existingOrdersLink) {
        const ordersA = document.createElement('a');
        ordersA.href = 'orders.html';
        ordersA.className = nav.classList.contains('nav-links') ? 'nav-pill' : '';
        ordersA.textContent = 'Orders';

        // Check if current page is orders.html
        if (window.location.pathname.endsWith('orders.html')) {
          ordersA.classList.add(nav.classList.contains('nav-links') ? 'active' : 'is-active');
        }

        // Insert before Contact
        const contactLink = nav.querySelector('a[href="contact.html"], a[href="#contact"]');
        if (contactLink) {
          nav.insertBefore(ordersA, contactLink);
        } else {
          nav.appendChild(ordersA);
        }
      }
    });
  },

  /**
   * Mount campus live weather badge if hero exists
   */
  async initWeatherWidget() {
    const heroContent = document.querySelector('.hero__content, .customer-header');
    if (!heroContent) return;

    if (document.getElementById('campus-weather-badge')) return;

    try {
      const res = await window.SketchAPI.getWeather();
      if (res && res.success && res.data) {
        const { temperature, condition, icon } = res.data;
        const badge = document.createElement('div');
        badge.id = 'campus-weather-badge';
        badge.style.cssText = `
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 14px;
          padding: 6px 14px;
          background: rgba(196, 122, 71, 0.12);
          border: 1px solid rgba(196, 122, 71, 0.25);
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
          color: #8b4c1d;
          letter-spacing: 0.02em;
        `;
        badge.innerHTML = `
          <span>${icon}</span>
          <span>${temperature}°C ${condition}</span>
          <span style="opacity: 0.6;">•</span>
          <span>BMU Campus</span>
        `;
        heroContent.insertBefore(badge, heroContent.firstChild);
      }
    } catch (e) {
      console.warn('Weather widget notice:', e.message);
    }
  },
};

document.addEventListener('DOMContentLoaded', () => {
  UI.initAuthUI();
  UI.initWeatherWidget();
});

window.addEventListener('sketch:auth-changed', () => {
  UI.initAuthUI();
});

window.SketchUI = UI;

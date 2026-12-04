/**
 * Sketch Cafe - Menu Page Controller
 * Adds click-to-add functionality and "+ Add" buttons to all menu items
 */

document.addEventListener('DOMContentLoaded', () => {
  const menuItems = document.querySelectorAll('.menu-item');

  menuItems.forEach((item) => {
    const nameEl = item.querySelector('.menu-item__name');
    const priceEl = item.querySelector('.menu-item__price');

    if (!nameEl || !priceEl) return;

    const name = nameEl.textContent.trim();
    const priceText = priceEl.textContent.replace(/[^0-9.]/g, '');
    const price = parseFloat(priceText) || 0;

    // Create an elegant "+ Add" button
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'menu-item__add-btn';
    addBtn.style.cssText = `
      margin-left: 10px;
      padding: 3px 10px;
      background: var(--accent);
      color: #fff;
      border: 0;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      letter-spacing: 0.04em;
      transition: transform 0.15s ease, background 0.15s ease;
      vertical-align: middle;
    `;
    addBtn.textContent = '+ Add';

    addBtn.addEventListener('mouseenter', () => {
      addBtn.style.transform = 'scale(1.05)';
      addBtn.style.background = '#8b4c1d';
    });

    addBtn.addEventListener('mouseleave', () => {
      addBtn.style.transform = 'scale(1)';
      addBtn.style.background = 'var(--accent)';
    });

    const handleAddItem = (e) => {
      e.stopPropagation();
      SketchCart.addToCart({
        name,
        price,
        quantity: 1,
      });
      SketchUI.showToast(`Added ${name} (₹${price.toFixed(2)}) to your basket!`, 'success');

      // Visual feedback on button
      const oldText = addBtn.textContent;
      addBtn.textContent = '✓ Added';
      addBtn.style.background = '#2e4934';
      setTimeout(() => {
        addBtn.textContent = oldText;
        addBtn.style.background = 'var(--accent)';
      }, 1200);
    };

    addBtn.addEventListener('click', handleAddItem);
    priceEl.appendChild(addBtn);
  });
});

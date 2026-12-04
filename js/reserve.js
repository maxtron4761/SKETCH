/**
 * Sketch Cafe - Table Reservation Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('.reserve__card form');
  if (!form) return;

  const dateInput = document.getElementById('date');
  const partySelect = document.getElementById('party');
  const timeSelect = document.getElementById('time');
  const seatSelect = document.getElementById('seat');
  const nameInput = document.getElementById('rname');
  const phoneInput = document.getElementById('rphone');
  const emailInput = document.getElementById('remail');
  const notesInput = document.getElementById('notes');
  const submitBtn = form.querySelector('.reserve__submit');

  // Set min date to today
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);
  }

  // Pre-fill user profile details if logged in
  const userRaw = localStorage.getItem('sketch_user');
  let loggedInUser = null;
  if (userRaw) {
    try {
      loggedInUser = JSON.parse(userRaw);
      if (loggedInUser.email && emailInput && !emailInput.value) {
        emailInput.value = loggedInUser.email;
      }
      if (loggedInUser.name && nameInput && !nameInput.value) {
        nameInput.value = loggedInUser.name;
      }
      if (loggedInUser.phone && phoneInput && !phoneInput.value) {
        phoneInput.value = loggedInUser.phone;
      }
    } catch (e) {}
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Client-side validation
    const date = dateInput.value;
    const party = partySelect.value;
    const time = timeSelect.value;
    const seat = seatSelect.value;
    const email = emailInput.value.trim();
    const name = (nameInput && nameInput.value.trim()) || (loggedInUser && loggedInUser.name) || email.split('@')[0];
    const phone = (phoneInput && phoneInput.value.trim()) || (loggedInUser && loggedInUser.phone) || '';
    const notes = notesInput ? notesInput.value.trim() : '';

    if (!date) {
      SketchUI.showToast('Please select a reservation date.', 'error');
      dateInput.focus();
      return;
    }

    if (!party) {
      SketchUI.showToast('Please select your party size.', 'error');
      partySelect.focus();
      return;
    }

    if (!time) {
      SketchUI.showToast('Please select a time slot.', 'error');
      timeSelect.focus();
      return;
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!email || !emailRegex.test(email)) {
      SketchUI.showToast('Please enter a valid email address.', 'error');
      emailInput.focus();
      return;
    }

    // Submit state
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Securing Table...';

    const payload = {
      name,
      email,
      phone,
      date,
      time,
      partySize: party,
      seatingPreference: seat || 'Indoor',
      notes,
    };
    if (loggedInUser && (loggedInUser._id || loggedInUser.id)) {
      payload.userId = loggedInUser._id || loggedInUser.id;
    }

    const res = await SketchAPI.createReservation(payload);

    submitBtn.disabled = false;
    submitBtn.innerHTML = originalBtnText;

    if (res.success && res.data) {
      const refId = res.data.id || res.data._id || 'CONFIRMED';
      SketchUI.showToast(`Table confirmed! Reference #${refId}`, 'success');

      // Render confirmation banner inside card
      let confBox = document.getElementById('reservation-confirmation-box');
      if (!confBox) {
        confBox = document.createElement('div');
        confBox.id = 'reservation-confirmation-box';
        confBox.style.cssText = `
          margin-top: 24px;
          padding: 20px;
          background: #f4efe7;
          border: 1px solid #c47a47;
          border-radius: 8px;
          text-align: center;
        `;
        form.parentNode.appendChild(confBox);
      }

      confBox.innerHTML = `
        <h3 style="color: #8b4c1d; margin-bottom: 8px; font-family: 'Playfair Display', serif; font-size: 20px;">
          ✓ Table Reserved Successfully!
        </h3>
        <p style="color: #2c1810; font-size: 14px; margin-bottom: 6px;">
          Booking Reference: <strong style="color: #c47a47;">#${refId}</strong>
        </p>
        <p style="color: #685950; font-size: 13px;">
          We look forward to hosting you on <strong>${date}</strong> at <strong>${time}</strong> (${party}, ${seat || 'Indoor'}).
        </p>
        <button id="book-another-btn" type="button" style="
          margin-top: 14px;
          padding: 8px 18px;
          background: #8b4c1d;
          color: #fff;
          border: 0;
          border-radius: 9999px;
          font-size: 12px;
          cursor: pointer;
          font-weight: 600;
        ">Book Another Table</button>
      `;

      form.reset();
      form.style.display = 'none';

      document.getElementById('book-another-btn').addEventListener('click', () => {
        confBox.remove();
        form.style.display = 'block';
      });
    } else {
      SketchUI.showToast(res.message || 'Failed to book reservation. Please try again.', 'error');
    }
  });
});

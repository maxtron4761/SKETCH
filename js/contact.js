/**
 * Sketch Cafe - Contact Form Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const nameInput = document.getElementById('cname');
  const emailInput = document.getElementById('cemail');
  const subjectSelect = document.getElementById('csubject');
  const messageInput = document.getElementById('cmessage');
  const submitBtn = form.querySelector('.reserve__submit');

  // Pre-fill if user is logged in
  const userRaw = localStorage.getItem('sketch_user');
  if (userRaw) {
    try {
      const user = JSON.parse(userRaw);
      if (user.name && nameInput && !nameInput.value) nameInput.value = user.name;
      if (user.email && emailInput && !emailInput.value) emailInput.value = user.email;
    } catch (e) {}
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = nameInput ? nameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const subject = subjectSelect ? subjectSelect.value : 'General Inquiry';
    const message = messageInput ? messageInput.value.trim() : '';

    if (!name) {
      SketchUI.showToast('Please enter your name.', 'error');
      nameInput.focus();
      return;
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!email || !emailRegex.test(email)) {
      SketchUI.showToast('Please enter a valid email address.', 'error');
      emailInput.focus();
      return;
    }

    if (!message) {
      SketchUI.showToast('Please enter your message.', 'error');
      messageInput.focus();
      return;
    }

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Sending Message...';

    const res = await SketchAPI.sendContact({ name, email, subject, message });

    submitBtn.disabled = false;
    submitBtn.innerHTML = originalBtnText;

    if (res.success) {
      SketchUI.showToast('Thank you! Your message has reached the Sketch Cafe team.', 'success');
      form.reset();

      // Show confirmation box
      let msgBox = document.getElementById('contact-success-box');
      if (!msgBox) {
        msgBox = document.createElement('div');
        msgBox.id = 'contact-success-box';
        msgBox.style.cssText = `
          margin-top: 20px;
          padding: 16px;
          background: #f4efe7;
          border: 1px solid #4caf50;
          border-radius: 8px;
          text-align: center;
          color: #2c1810;
        `;
        form.parentNode.appendChild(msgBox);
      }
      msgBox.innerHTML = `
        <h4 style="color: #2e4934; margin-bottom: 6px;">✓ Message Dispatched Successfully</h4>
        <p style="font-size: 13.5px; color: #685950;">We will review your inquiry and reply to <strong>${email}</strong> shortly.</p>
      `;
      setTimeout(() => {
        if (msgBox) msgBox.remove();
      }, 7000);
    } else {
      SketchUI.showToast(res.message || 'Failed to send message. Please try again.', 'error');
    }
  });
});

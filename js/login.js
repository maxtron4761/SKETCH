/**
 * Sketch Cafe - Login & Registration Controller
 * Handles user authentication, registration with name/email/phone, and redirect back to checkout/cart
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('.login__card form');
  if (!form) return;

  const headTitle = document.querySelector('.login__head h1');
  const headSub = document.querySelector('.login__head p');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const submitBtn = form.querySelector('.login__submit');
  const altText = document.querySelector('.login__alt');

  // Detect redirect target from URL query or sessionStorage
  const urlParams = new URLSearchParams(window.location.search);
  const redirectTarget =
    urlParams.get('redirect') || sessionStorage.getItem('sketch_redirect_after_login') || '';

  if (redirectTarget) {
    SketchUI.showToast('Please sign in or create an account to proceed.', 'info');
  }

  let isRegisterMode = false;
  let nameFieldWrapper = null;
  let phoneFieldWrapper = null;

  // Toggle mode function
  const setupToggle = () => {
    const toggleLink = document.querySelector('.login__alt a');
    if (!toggleLink) return;

    toggleLink.addEventListener('click', (e) => {
      e.preventDefault();
      isRegisterMode = !isRegisterMode;

      if (isRegisterMode) {
        if (headTitle) headTitle.textContent = 'Create Account';
        if (headSub) headSub.textContent = 'Join Sketch Cafe to book tables, reorder, and earn slow-brew points';
        if (submitBtn) submitBtn.innerHTML = 'Create Account &rarr;';
        if (altText) altText.innerHTML = 'Already have an account? <a href="#">Sign in</a>';

        // Add Full Name field
        if (!nameFieldWrapper) {
          nameFieldWrapper = document.createElement('div');
          nameFieldWrapper.className = 'field';
          nameFieldWrapper.id = 'name-field-wrap';
          nameFieldWrapper.innerHTML = `
            <label for="reg-name">Full Name *</label>
            <input id="reg-name" type="text" placeholder="e.g. Rahul Sharma" required>
          `;
          form.insertBefore(nameFieldWrapper, form.firstChild);
        } else {
          nameFieldWrapper.style.display = 'flex';
        }

        // Add Mobile Number field
        if (!phoneFieldWrapper) {
          phoneFieldWrapper = document.createElement('div');
          phoneFieldWrapper.className = 'field';
          phoneFieldWrapper.id = 'phone-field-wrap';
          phoneFieldWrapper.innerHTML = `
            <label for="reg-phone">Mobile Number *</label>
            <input id="reg-phone" type="tel" placeholder="e.g. 9876543210" required>
          `;
          const emailField = emailInput.closest('.field');
          emailField.parentNode.insertBefore(phoneFieldWrapper, emailField.nextSibling);
        } else {
          phoneFieldWrapper.style.display = 'flex';
        }
      } else {
        if (headTitle) headTitle.textContent = 'Welcome';
        if (headSub) headSub.textContent = 'Sign in to manage reservations and orders';
        if (submitBtn) submitBtn.innerHTML = 'Sign In <span aria-hidden="true">&rarr;</span>';
        if (altText) altText.innerHTML = "Don't have an account? <a href='#'>Sign up</a>";
        if (nameFieldWrapper) nameFieldWrapper.style.display = 'none';
        if (phoneFieldWrapper) phoneFieldWrapper.style.display = 'none';
      }

      setupToggle(); // Reattach listener to new anchor
    });
  };

  setupToggle();

  // Handle Form Submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = emailInput ? emailInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!email || !emailRegex.test(email)) {
      SketchUI.showToast('Please enter a valid email address.', 'error');
      if (emailInput) emailInput.focus();
      return;
    }

    if (!password || password.length < 6) {
      SketchUI.showToast('Password must be at least 6 characters long.', 'error');
      if (passwordInput) passwordInput.focus();
      return;
    }

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = isRegisterMode ? 'Creating Account...' : 'Signing In...';

    const handleSuccessRedirect = (user, message) => {
      SketchUI.showToast(message, 'success');
      sessionStorage.removeItem('sketch_redirect_after_login');

      setTimeout(() => {
        if (redirectTarget) {
          window.location.href = redirectTarget;
        } else {
          window.location.href = 'home.html';
        }
      }, 600);
    };

    if (isRegisterMode) {
      const nameInput = document.getElementById('reg-name');
      const phoneInput = document.getElementById('reg-phone');
      const name = nameInput ? nameInput.value.trim() : '';
      const phone = phoneInput ? phoneInput.value.trim() : '';

      if (!name) {
        SketchUI.showToast('Please enter your full name.', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
        if (nameInput) nameInput.focus();
        return;
      }

      if (!phone || phone.length < 8) {
        SketchUI.showToast('Please enter a valid mobile number.', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
        if (phoneInput) phoneInput.focus();
        return;
      }

      const res = await SketchAPI.register({ name, email, phone, password });
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;

      if (res.success && res.user) {
        SketchAPI.setAuth(res.user, res.token);
        handleSuccessRedirect(res.user, `Account created! Welcome, ${res.user.name}.`);
      } else {
        SketchUI.showToast(res.message || 'Registration failed. Try again.', 'error');
      }
    } else {
      const res = await SketchAPI.login({ email, password });
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;

      if (res.success && res.user) {
        SketchAPI.setAuth(res.user, res.token);
        handleSuccessRedirect(res.user, `Welcome back, ${res.user.name}!`);
      } else {
        SketchUI.showToast(res.message || 'Invalid email or password.', 'error');
      }
    }
  });
});

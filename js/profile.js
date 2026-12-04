/**
 * Sketch Cafe - User Profile Page Controller
 * Retrieves real user data from MongoDB/JSON backend and handles profile updates & logout
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Check Authentication
  if (!SketchAPI.isAuthenticated()) {
    SketchUI.showToast('Please sign in to view your profile.', 'info');
    sessionStorage.setItem('sketch_redirect_after_login', 'profile.html');
    setTimeout(() => {
      window.location.href = 'login.html?redirect=profile.html';
    }, 600);
    return;
  }

  const avatarEl = document.getElementById('profile-avatar');
  const nameHeading = document.getElementById('profile-display-name');
  const emailP = document.getElementById('profile-display-email');
  const phoneSpan = document.getElementById('profile-display-phone');
  const roleSpan = document.getElementById('profile-display-role');
  const idSpan = document.getElementById('profile-display-id');

  const profileForm = document.getElementById('profile-form');
  const nameInput = document.getElementById('profile-name');
  const emailInput = document.getElementById('profile-email');
  const phoneInput = document.getElementById('profile-phone');
  const saveBtn = document.getElementById('profile-save-btn');
  const logoutBtn = document.getElementById('profile-logout-btn');

  // Load User Profile from Backend API
  const loadProfile = async () => {
    const res = await SketchAPI.getUserProfile();
    if (res.success && res.user) {
      const user = res.user;

      if (avatarEl) avatarEl.textContent = (user.name || 'U').charAt(0).toUpperCase();
      if (nameHeading) nameHeading.textContent = user.name || 'Sketch Guest';
      if (emailP) emailP.textContent = user.email || '';
      if (phoneSpan) phoneSpan.textContent = `📱 Mobile: ${user.phone || 'Not provided'}`;
      if (roleSpan) roleSpan.textContent = `👑 ${user.role ? user.role.toUpperCase() : 'CUSTOMER'}`;
      if (idSpan) idSpan.textContent = `ID: ${(user.id || user._id || '').substring(0, 12)}...`;

      if (nameInput) nameInput.value = user.name || '';
      if (emailInput) emailInput.value = user.email || '';
      if (phoneInput) phoneInput.value = user.phone || '';

      // Update cached user in localStorage
      localStorage.setItem('sketch_user', JSON.stringify(user));
    } else {
      SketchUI.showToast(res.message || 'Unable to fetch profile from server.', 'error');
    }
  };

  await loadProfile();

  // Handle Profile Update Form
  if (profileForm) {
    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const newName = nameInput.value.trim();
      const newPhone = phoneInput.value.trim();

      if (!newName) {
        SketchUI.showToast('Name cannot be empty.', 'error');
        nameInput.focus();
        return;
      }

      if (!newPhone || newPhone.length < 8) {
        SketchUI.showToast('Please enter a valid mobile number.', 'error');
        phoneInput.focus();
        return;
      }

      const origText = saveBtn.textContent;
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving Changes...';

      const updateRes = await SketchAPI.updateUserProfile({
        name: newName,
        phone: newPhone,
      });

      saveBtn.disabled = false;
      saveBtn.textContent = origText;

      if (updateRes.success && updateRes.user) {
        SketchUI.showToast('Profile updated successfully!', 'success');
        localStorage.setItem('sketch_user', JSON.stringify(updateRes.user));
        window.dispatchEvent(new CustomEvent('sketch:auth-changed', { detail: { user: updateRes.user } }));
        await loadProfile();
      } else {
        SketchUI.showToast(updateRes.message || 'Failed to update profile.', 'error');
      }
    });
  }

  // Handle Logout
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if (confirm('Are you sure you want to sign out?')) {
        await SketchAPI.logout();
        SketchUI.showToast('Signed out successfully.', 'info');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 500);
      }
    });
  }
});

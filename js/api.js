/**
 * Sketch Cafe - Centralized API Service
 * Handles all backend HTTP calls, authentication headers, error normalization, and user sessions
 */

const API_BASE_URL = (() => {
  if (typeof window === 'undefined') return 'http://localhost:3000';
  const { protocol, port } = window.location;
  if (protocol !== 'file:' && (port === '3000' || port === '5000')) {
    return '';
  }
  return 'http://localhost:3000';
})();

/**
 * Universal fetch wrapper with timeout, Authorization header, and standardized response format
 */
const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = localStorage.getItem('sketch_auth_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout || 12000);

    const response = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // Auto-clear invalid/expired token on 401
      if (response.status === 401 && endpoint !== '/api/auth/login' && endpoint !== '/api/auth/register') {
        console.warn('Session expired or unauthorized. Clearing stored auth token.');
        localStorage.removeItem('sketch_auth_token');
        localStorage.removeItem('sketch_user');
      }

      return {
        success: false,
        status: response.status,
        message: data.message || `Request failed with status ${response.status}`,
        data: null,
      };
    }

    return {
      success: true,
      status: response.status,
      ...data,
    };
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    return {
      success: false,
      status: 0,
      message:
        error.name === 'AbortError'
          ? 'Network request timed out. Please check if backend server is running.'
          : 'Unable to reach backend server. Please verify backend is running on port 5000.',
      error: error.message,
    };
  }
};

const API = {
  // Session / Auth State Helpers
  isAuthenticated: () => {
    return Boolean(localStorage.getItem('sketch_auth_token') && localStorage.getItem('sketch_user'));
  },

  getCurrentUser: () => {
    try {
      const raw = localStorage.getItem('sketch_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  setAuth: (user, token) => {
    if (token) localStorage.setItem('sketch_auth_token', token);
    if (user) localStorage.setItem('sketch_user', JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('sketch:auth-changed', { detail: { user } }));
  },

  clearAuth: () => {
    localStorage.removeItem('sketch_auth_token');
    localStorage.removeItem('sketch_user');
    window.dispatchEvent(new CustomEvent('sketch:auth-changed', { detail: { user: null } }));
  },

  // Authentication
  login: (credentials) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  register: (userData) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),
  logout: () => {
    API.clearAuth();
    return apiRequest('/api/auth/logout', { method: 'POST' });
  },
  getMe: () => apiRequest('/api/auth/me'),

  // Profile Management
  getUserProfile: () => apiRequest('/api/users/profile'),
  updateUserProfile: (data) =>
    apiRequest('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Menu Catalog
  getMenu: () => apiRequest('/api/menu'),

  // Orders (Protected)
  createOrder: (data) =>
    apiRequest('/api/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getMyOrders: () => apiRequest('/api/orders/my-orders'),
  getOrders: () => apiRequest('/api/orders'),
  getOrderById: (id) => apiRequest(`/api/orders/${id}`),
  updateOrder: (id, data) =>
    apiRequest(`/api/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteOrder: (id) =>
    apiRequest(`/api/orders/${id}`, {
      method: 'DELETE',
    }),

  // Coupons
  applyCoupon: (code) =>
    apiRequest('/api/coupons/apply', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  // Table Reservations
  createReservation: (data) =>
    apiRequest('/api/reservations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getReservations: () => apiRequest('/api/reservations'),
  getReservationById: (id) => apiRequest(`/api/reservations/${id}`),
  updateReservation: (id, data) =>
    apiRequest(`/api/reservations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteReservation: (id) =>
    apiRequest(`/api/reservations/${id}`, {
      method: 'DELETE',
    }),

  // Contact / Inquiries
  sendContact: (data) =>
    apiRequest('/api/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getContacts: () => apiRequest('/api/contact'),
  deleteContact: (id) =>
    apiRequest(`/api/contact/${id}`, {
      method: 'DELETE',
    }),

  // Local JSON Storage (Evaluation 2)
  getJsonSubmissions: () => apiRequest('/api/json/submissions'),
  saveJsonSubmission: (data) =>
    apiRequest('/api/json/submissions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteJsonSubmission: (id) =>
    apiRequest(`/api/json/submissions/${id}`, {
      method: 'DELETE',
    }),

  // External Weather API & System Status
  getWeather: () => apiRequest('/api/weather'),
  getStatus: () => apiRequest('/api/status'),
};

window.SketchAPI = API;

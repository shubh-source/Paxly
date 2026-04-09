import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000', // Update this for production
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  signup: (data) => api.post('/auth/register', { ...data, role: 'partner' }),
};

export const partnerApi = {
  getMyTheatres: () => api.get('/theatre/partner/my'),
  addTheatre: (data) => api.post('/theatre/partner/add', data),
  getMyBookings: () => api.get('/theatre/partner/bookings'),
  updateBookingStatus: (id, status) => api.patch(`/theatre/partner/bookings/${id}/status`, { status }),
};

export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  getPendingTheatres: () => api.get('/admin/theatres/pending'),
  approveTheatre: (id) => api.patch(`/admin/theatres/${id}/approve`),
  getAllBookings: () => api.get('/admin/bookings'),
};

export default api;

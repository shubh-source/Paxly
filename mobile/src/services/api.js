import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// ⚠️ Change this to your backend URL when deploying
export const API_BASE = 'http://localhost:8000';
export const WS_BASE  = 'ws://localhost:8000';

const api = axios.create({ baseURL: `${API_BASE}/api` });

api.interceptors.request.use(async cfg => {
  const token = await SecureStore.getItemAsync('ros_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export const register = (name, email, password) => api.post('/auth/register', { name, email, password }).then(r => r.data);
export const login    = (email, password)       => api.post('/auth/login', { email, password }).then(r => r.data);
export const getMe    = ()                       => api.get('/auth/me').then(r => r.data);
export const updateMe = (data)                   => api.put('/auth/me', data).then(r => r.data);

export const generateInvite = () => api.post('/couple/invite/generate').then(r => r.data);
export const acceptInvite   = (code) => api.post('/couple/invite/accept', { code }).then(r => r.data);
export const getSpace       = () => api.get('/couple/space').then(r => r.data);

export const getMessages  = (skip=0, limit=50) => api.get('/chat/messages', { params:{skip,limit} }).then(r => r.data);
export const uploadMedia  = (formData) => api.post('/chat/upload-media', formData, { headers:{'Content-Type':'multipart/form-data'} }).then(r => r.data);
export const addReaction  = (id, emoji) => api.post(`/chat/messages/${id}/react`, { emoji }).then(r => r.data);

export const submitMood    = (mood_type, note='') => api.post('/mood/', { mood_type, note }).then(r => r.data);
export const getTodayMoods = () => api.get('/mood/today').then(r => r.data);
export const getMoodHistory= (limit=30) => api.get('/mood/history', { params:{limit} }).then(r => r.data);

export const getMemories  = () => api.get('/memories/').then(r => r.data);
export const deleteMemory = (id) => api.delete(`/memories/${id}`).then(r => r.data);
export const createMemory = (formData) => api.post('/memories/', formData, { headers:{'Content-Type':'multipart/form-data'} }).then(r => r.data);

export const getPlaces     = (category, lat, lng) => api.get('/explore/places', { params:{category,lat,lng} }).then(r => r.data);
export const getCategories = () => api.get('/explore/categories').then(r => r.data);

export const askAI = (messages) => api.post('/ai/chat', { messages }).then(r => r.data);

export default api;

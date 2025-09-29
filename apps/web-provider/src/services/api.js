import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API,
  // if you use httpOnly cookies for auth, set this to true and configure the backend to set cookies.
  withCredentials: false
});

// attach token from localStorage (simple JWT-based auth)
// If you use cookies, you can remove this interceptor.
api.interceptors.request.use(cfg => {
  try {
    const token = localStorage.getItem('token');
    if (token) cfg.headers.Authorization = `Bearer ${token}`;
  } catch (e) {
    // ignore
  }
  return cfg;
}, err => Promise.reject(err));

export default api;



//NOTE IMP:
//CHANGE PORT NUMBER, BUYER ME BHI PORT NUMBER SAME HAI
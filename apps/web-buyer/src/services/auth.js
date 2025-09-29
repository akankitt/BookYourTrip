import api from './api';

export async function login(email, password) {
  const res = await api.post('/api/auth/login', { email, password });
  // if backend returns token, store it
  if (res.data?.token) localStorage.setItem('token', res.data.token);
  return res.data;
}

export async function me() {
  return (await api.get('/api/auth/me')).data;
}

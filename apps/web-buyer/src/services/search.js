import api from './api';

export function searchTrains({ from, to, date, cls }) {
  return api.get('/api/search', { params: { from, to, date, class: cls } });
}

import api from './api';

export function createTrain(payload) {
  return api.post('/api/provider/trains', payload);
}

export function createSchedule(payload) {
  return api.post('/api/provider/schedules', payload);
}

async function callLLM(promptObj){
  const text = (promptObj.user || '').toLowerCase();
  if(text.includes('search')) return JSON.stringify({ tool:'search', params:{ from:'NDLS', to:'BCT', date:'2025-10-01', class:'3A' }, explain:'search' });
  if(text.includes('reserve')||text.includes('book')) return JSON.stringify({ tool:'reserve', params:{ scheduleId:'SCHEDULE_ID', seatsRequested:2, seatPreference:'lower', holdTTLSeconds:300 }, explain:'reserve' });
  if(text.trim() === 'yes' || text.includes('confirm')) return JSON.stringify({ tool:'confirm', params:{ reservationId:'RES_ID', paymentMethod:'card' }, explain:'confirm' });
  if(text.includes('cancel')) return JSON.stringify({ tool:'cancel', params:{ bookingId:'BOOKING_ID', reason:'user' }, explain:'cancel' });
  return JSON.stringify({ tool:'none', params:{}, explain:'clarify' });
}
module.exports = { callLLM };

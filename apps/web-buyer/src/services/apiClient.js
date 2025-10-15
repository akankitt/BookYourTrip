import axios from 'axios';

// 1. --- INSTANCE CREATION ---
export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_GATEWAY_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json'
    }
});


// 2. --- TOKEN MANAGEMENT ---
let accessToken = null;

const setAccessToken = (token) => {
    accessToken = token;
};

export const getAccessToken = () => accessToken;


// 3. --- AXIOS INTERCEPTORS ---
apiClient.interceptors.request.use(
    (config) => {
        if (accessToken) {
            config.headers['Authorization'] = `Bearer ${accessToken}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        
        if (originalRequest.url === '/api/auth/refresh') {
            console.error("Refresh token is invalid or expired. Logging out.");
            return Promise.reject(error);
        }

        if (error.response.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
                const { data } = await apiClient.post('/api/auth/refresh');
                setAccessToken(data.accessToken);
                
                originalRequest.headers['Authorization'] = `Bearer ${data.accessToken}`;
                return apiClient(originalRequest);
            } catch (refreshError) {
                console.error("Session expired. Please log in again.");
                setAccessToken(null);
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    }
);


// 4. --- API SERVICE FUNCTIONS ---

// --- AUTH FUNCTIONS ---
export const signup = async (name, email, password, role) => {
    const { data } = await apiClient.post('/api/auth/signup', { name, email, password, role });
    return data;
};

export const login = async (email, password) => {
    const { data } = await apiClient.post('/api/auth/login', { email, password });
    setAccessToken(data.accessToken);
    return data;
};

export const logout = async () => {
    await apiClient.post('/api/auth/logout');
    setAccessToken(null);
};

export const getMe = async () => {
    const { data } = await apiClient.get('/api/auth/me');
    return data;
};


// --- BUYER-SPECIFIC FUNCTIONS ---

export const searchForTrains = async (searchParams) => {
    const { data } = await apiClient.get('/api/search', { params: searchParams });
    return data;
};

export const createBooking = async (bookingDetails) => {
    const { data } = await apiClient.post('/api/booking', bookingDetails);
    return data;
};

/**
 * Fetches the status and details of a specific booking.
 * @param {string} bookingId - The ID of the booking to check.
 */
export const getBookingStatus = async (bookingId) => {
  const { data } = await apiClient.get(`/api/booking/${bookingId}`);
  return data;
};

export const initiatePaymentForBooking = async (bookingId) => {
  const { data } = await apiClient.post(`/api/booking/${bookingId}/initiate-payment`);
  return data;
};

export const getUserBookings = async () => {
    const { data } = await apiClient.get('/api/booking/user-bookings');
    return data;
};

export const cancelBooking = async (bookingId) => {
    const { data } = await apiClient.post(`/api/booking/${bookingId}/cancel`);
    return data;
};
/**
 * Sends a message to the AI agent and gets a response.
 * @param {string} query - The user's message.
 * @param {string} [conversationId] - The ID of the ongoing conversation.
 */
export const sendChatMessage = async (query, conversationId) => {
  const payload = { query };
  if (conversationId) {
    payload.conversationId = conversationId;
  }
  // The endpoint is /api/agent/chat based on your gateway and agent routes
  const { data } = await apiClient.post('/api/agent/chat', payload);
  return data; // Expected to return { response, conversationId }
};


/**
 * Changes the user's email address.
 * @param {object} payload - { newEmail, currentPassword }
 */
export const changeUserEmail = async (payload) => {
  const { data } = await apiClient.put('/api/user/profile/change-email', payload);
  return data;
};

/**
 * Changes the user's password.
 * @param {object} payload - { currentPassword, newPassword }
 */
export const changeUserPassword = async (payload) => {
  const { data } = await apiClient.put('/api/user/profile/change-password', payload);
  return data;
};
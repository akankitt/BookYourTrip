import axios from 'axios';

// 1. --- INSTANCE CREATION ---
// This section is identical. It sets up the connection to your API gateway.
export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_GATEWAY_URL,
    withCredentials: true, // Important for sending the httpOnly refresh token cookie
    headers: {
        'Content-Type': 'application/json'
    }
});


// 2. --- TOKEN MANAGEMENT ---
// This in-memory token management is also identical.
let accessToken = null;

const setAccessToken = (token) => {
    accessToken = token;
};

export const getAccessToken = () => accessToken;


// 3. --- AXIOS INTERCEPTORS ---
// This entire block for automatically refreshing expired access tokens is the
// core of your session management and is completely reusable. It does not
// need any changes.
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
        
        // Prevents a retry loop if the refresh call itself fails
        if (originalRequest.url === '/api/auth/refresh') {
            console.error("Refresh token is invalid or expired. Logging out.");
            // Here you would trigger a logout in your UI
            return Promise.reject(error);
        }

        // If the access token is expired (401) and we haven't retried yet
        if (error.response.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
                // Get a new access token using the refresh token cookie
                const { data } = await apiClient.post('/api/auth/refresh');
                setAccessToken(data.accessToken);
                
                // Update the headers for the original request and retry it
                originalRequest.headers['Authorization'] = `Bearer ${data.accessToken}`;
                return apiClient(originalRequest);
            } catch (refreshError) {
                console.error("Session expired. Please log in again.");
                setAccessToken(null);
                // Here you would trigger a global logout state change
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    }
);


// 4. --- API SERVICE FUNCTIONS (THE ONLY PART THAT CHANGES) ---

// --- AUTH FUNCTIONS (Identical) ---
export const signup = async (name, email, password, role) => {
    // This function is reusable for both 'provider' and 'buyer' roles
    const { data } = await apiClient.post('/api/auth/signup', { name, email, password, role });
    return data;
};

export const login = async (email, password) => {
    const { data } = await apiClient.post('/api/auth/login', { email, password });
    setAccessToken(data.accessToken);
    return data; // Returns { user, accessToken }
};

export const logout = async () => {
    await apiClient.post('/api/auth/logout');
    setAccessToken(null);
};

export const getMe = async () => {
    const { data } = await apiClient.get('/api/auth/me');
    return data; // Returns the current logged-in user's data
};


// // --- BUYER-SPECIFIC FUNCTIONS ---

// /**
//  * Searches for available trains based on query parameters.
//  * @param {object} searchParams - { from: string, to: string, date: string }
//  */
// export const searchForTrains = async (searchParams) => {
//     const { data } = await apiClient.get('/api/search', { params: searchParams });
//     return data; // Expected to return an array of train objects
// };

// /**
//  * Creates a new booking for a user.
//  * @param {object} bookingDetails - { trainId: string, passengers: array, seatNumbers: array }
//  */
// export const createBooking = async (bookingDetails) => {
//     const { data } = await apiClient.post('/api/booking', bookingDetails);
//     return data; // Expected to return the newly created booking object
// };

// /**
//  * Fetches all bookings for the currently authenticated user.
//  */
// export const getUserBookings = async () => {
//     const { data } = await apiClient.get('/api/user/bookings');
//     return data; // Expected to return an array of the user's bookings
// };

// /**
//  * Cancels a specific booking by its ID.
//  * @param {string} bookingId - The ID of the booking to cancel.
//  */
// export const cancelBooking = async (bookingId) => {
//     const { data } = await apiClient.delete(`/api/booking/${bookingId}`);
//     return data; // Expected to return a confirmation message
// };

// --- SEARCH/SCHEDULE FUNCTIONS ---

/**
 * Searches for available train schedules based on criteria.
 * NOTE: This assumes an endpoint exists on your API gateway.
 * @param {object} searchParams - { from, to, date }
 * @returns {Promise<Array>} - A list of available schedule objects.
 */
export const searchSchedules = async (searchParams) => {
    // The endpoint might be /api/search or /api/schedules. Adjust as needed.
    const { data } = await apiClient.get('/api/search', { params: searchParams });
    return data;
};

// --- BOOKING FUNCTIONS (These are the same as before) ---

/**
 * Creates a temporary seat reservation (hold).
 * @param {object} reservationData - { scheduleId, userId, fromIndex, toIndex, coachId, seatsBooked }
 * @returns {Promise<object>} - { reservationId, expiresAt, totalAmount }
 */
export const reserveTickets = async (reservationData) => {
    const { data } = await apiClient.post('/api/booking/reserve', reservationData);
    return data;
};

/**
 * Confirms a booking using a reservation ID.
 * @param {string} reservationId - The ID received from the reserveTickets call.
 * @returns {Promise<object>} - { bookingId, bookingRef, message }
 */
export const confirmBooking = async (reservationId) => {
    const { data } = await apiClient.post('/api/booking/confirm', { reservationId });
    return data;
};
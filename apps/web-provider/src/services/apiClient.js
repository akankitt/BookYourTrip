import axios from 'axios';

// 1. --- INSTANCE CREATION ---
// Create a new Axios instance with a custom, centralized configuration.
export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_GATEWAY_URL, // The single entry point for all API calls
    withCredentials: true, // Crucial for automatically sending the httpOnly refresh token cookie
    headers: {
        'Content-Type': 'application/json' // Ensures all POST/PUT requests are sent as JSON
    }
});


// 2. --- TOKEN MANAGEMENT ---
// Simple in-memory storage for the short-lived access token.
let accessToken = null;

const setAccessToken = (token) => {
    accessToken = token;
};

export const getAccessToken = () => accessToken;


// 3. --- AXIOS INTERCEPTORS ---
// Interceptors are powerful functions that Axios calls for every request or response.
// They are the perfect place to manage authentication logic centrally.

// --- Request Interceptor ---
// This function runs automatically BEFORE every request is sent.
apiClient.interceptors.request.use(
    (config) => {
        // If we have an access token in memory, attach it to the Authorization header.
        if (accessToken) {
            config.headers['Authorization'] = `Bearer ${accessToken}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// --- Response Interceptor ---
// This function runs automatically AFTER a response is received.
apiClient.interceptors.response.use(
    // If the response is successful (e.g., status 200), just pass it through.
    (response) => response,

    // If the response has an error, this is where the magic happens.
    async (error) => {
        const originalRequest = error.config;
        
        // --- A) Handle Validation Errors (from express-validator) ---
        if (error.response?.status === 400 && error.response.data?.errors) {
            // Transform the array of errors from the backend into a more usable object.
            const validationErrors = error.response.data.errors.reduce((acc, currentError) => {
                acc[currentError.path] = currentError.msg; // e.g., { password: 'Password is too short' }
                return acc;
            }, {});
            // Reject with a special object so our components know it's a validation error.
            return Promise.reject({ isValidationError: true, errors: validationErrors });
        }

        // --- B) Handle Automatic Token Refresh for Expired Sessions ---
        // The condition checks four things:
        // 1. Is the error a 401 Unauthorized?
        // 2. Have we NOT already retried this request?
        // 3. Was the failed request NOT the login endpoint itself? (Crucial fix for login errors)
        // 4. Was the failed request NOT the refresh endpoint itself? (Crucial fix for infinite loops)
        if (
            error.response?.status === 401 && 
            !originalRequest._retry && 
            originalRequest.url !== '/api/auth/login' && 
            originalRequest.url !== '/api/auth/refresh'
        ) {
            originalRequest._retry = true; // Mark this request as having been retried.
            try {
                console.log('Access token expired. Attempting to refresh...');
                const { data } = await apiClient.post('/api/auth/refresh');
                
                // If refresh is successful, update the token and retry the original request.
                setAccessToken(data.accessToken);
                apiClient.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
                
                console.log('Token refreshed successfully. Retrying original request...');
                return apiClient(originalRequest);
                
            } catch (refreshError) {
                console.error("Session has fully expired. Please log in again.");
                setAccessToken(null);
                // The refresh attempt failed, so we must reject to prevent further action.
                return Promise.reject(refreshError);
            }
        }

        // --- C) For all other errors, just pass them along ---
        // This includes the "Invalid credentials" error from the login page.
        return Promise.reject(error);
    }
);


// 4. --- API SERVICE FUNCTIONS ---
// These are the clean, async functions that your React components will call.

// --- Auth Service ---
export const signup = async (name, email, password, role) => {
    const { data } = await apiClient.post('/api/auth/signup', { name, email, password, role });
    return data;
};

export const login = async (email, password) => {
    const { data } = await apiClient.post('/api/auth/login', { email, password });
    setAccessToken(data.accessToken); // Save the initial access token on successful login
    return data;
};

export const logout = async () => {
    await apiClient.post('/api/auth/logout');
    setAccessToken(null); // Clear the access token from memory on logout
};

export const getMe = async () => {
    const { data } = await apiClient.get('/api/auth/me');
    return data;
};

// --- Provider Service (Trains) ---
export const createTrain = async (trainData) => {
    const { data } = await apiClient.post('/api/provider/trains', trainData);
    return data;
};

export const getProviderTrains = async () => {
    const { data } = await apiClient.get('/api/provider/trains');
    return data;
};

export const updateTrain = async (trainId, updateData) => {
    const { data } = await apiClient.put(`/api/provider/trains/${trainId}`, updateData);
    return data;
};

export const deleteTrain = async (trainId) => {
    const { data } = await apiClient.delete(`/api/provider/trains/${trainId}`);
    return data;
};

// --- Provider Service (Schedules) ---
export const createSchedule = async (scheduleData) => {
    const { data } = await apiClient.post('/api/provider/schedules', scheduleData);
    return data;
};

export const getAllProviderSchedules = async () => {
    console.log('🔍 [API CLIENT] Calling getAllProviderSchedules...');
    try {
        const { data } = await apiClient.get('/api/provider/schedules');
        console.log('✅ [API CLIENT] getAllProviderSchedules success:', { 
            dataType: typeof data, 
            isArray: Array.isArray(data), 
            length: data?.length,
            data 
        });
        return data;
    } catch (error) {
        console.error('❌ [API CLIENT] getAllProviderSchedules error:', {
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message
        });
        throw error;
    }
};

export const getSchedulesForTrain = async (trainId) => {
    const { data } = await apiClient.get(`/api/provider/schedules/train/${trainId}`);
    return data;
};

export const updateSchedule = async (scheduleId, scheduleData) => {
    const { data } = await apiClient.put(`/api/provider/schedules/${scheduleId}`, scheduleData);
    return data;
};

export const deleteSchedule = async (scheduleId) => {
    const { data } = await apiClient.delete(`/api/provider/schedules/${scheduleId}`);
    return data;
};

// --- Pricing Service ---
export const calculatePrice = async (scheduleId, fromIndex, toIndex, coachId) => {
    const { data } = await apiClient.post('/api/pricing/calculate-price', {
        scheduleId,
        fromIndex,
        toIndex,
        coachId
    });
    return data;
};

// --- Revenue Service ---
export const getProviderRevenue = async () => {
    const { data } = await apiClient.get('/api/booking/provider/revenue');
    return data;
};

/**
 * Changes the user's email address.
 * @param {object} payload - { newEmail, currentPassword }
 */
export const changeProviderEmail = async (payload) => {
  // This is handled by the user service
  const { data } = await apiClient.put('/api/user/profile/change-email', payload);
  return data;
};

/**
 * Changes the user's password.
 * @param {object} payload - { currentPassword, newPassword }
 */
export const changeProviderPassword = async (payload) => {
  // This is also handled by the user service
  const { data } = await apiClient.put('/api/user/profile/change-password', payload);
  return data;
};
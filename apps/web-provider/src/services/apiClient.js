import axios from 'axios';

export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_GATEWAY_URL,
    withCredentials: true,
    // This explicitly tells Axios to add the correct header to all requests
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
                apiClient.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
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


// 4. --- API SERVICE FUNCTIONS---

export const signup = async (name, email, password, role) => {
    const { data } = await apiClient.post('/api/auth/signup', { name, email, password, role });
    return data; // Returns { id, message }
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

export const createSchedule = async (scheduleData) => {
    const { data } = await apiClient.post('/api/provider/schedules', scheduleData);
    return data;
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
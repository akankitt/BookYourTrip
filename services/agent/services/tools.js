const axios = require('axios');

// This internal client will be used by our tools to communicate with other services.
const internalApiClient = axios.create();
internalApiClient.defaults.headers.common['x-internal-secret'] = process.env.INTERNAL_API_SECRET;

// --- THIS IS THE FIX ---
// Add an interceptor to inject the x-user-info header if userInfo is provided in the request config.
internalApiClient.interceptors.request.use(config => {
    if (config.userInfo) {
        config.headers['x-user-info'] = JSON.stringify(config.userInfo);
    }
    return config;
}, error => {
    return Promise.reject(error);
});


// --- Helper functions to sanitize LLM output ---
const unwrapValue = (value) => {
    if (value === null || value === undefined) return value;
    if (typeof value === 'object') {
        if ('stringValue' in value) return unwrapValue(value.stringValue);
        if ('numberValue' in value) return unwrapValue(value.numberValue);
    }
    return value;
};

const ensureNonEmptyString = (value, fieldName) => {
    const unwrapped = unwrapValue(value);
    const stringValue = (typeof unwrapped === 'string' ? unwrapped : unwrapped?.toString?.())?.trim();
    if (!stringValue) {
        throw new Error(`${fieldName} must be a non-empty string.`);
    }
    return stringValue;
};

const ensureInteger = (value, fieldName) => {
    const unwrapped = unwrapValue(value);
    const numeric = Number(unwrapped);
    if (!Number.isInteger(numeric)) {
        throw new Error(`${fieldName} must be an integer.`);
    }
    return numeric;
};

// --- A NEW HELPER to find previous search results in the history ---
const findPreviousSearchResult = (history, trainNumber, coachType) => {
    // Search history backwards to find the most recent tool result from search_trains
    for (let i = history.length - 1; i >= 0; i--) {
        const turn = history[i];
        if (turn.role === 'function' && turn.parts[0].functionResponse?.name === 'search_trains') {
            try {
                const searchResults = JSON.parse(turn.parts[0].functionResponse.response.content);
                // Find the specific train the user is likely referring to
                const targetTrain = searchResults.find(t => t.trainNumber === trainNumber);
                if (targetTrain) {
                    // Find the specific coach
                    const targetCoach = targetTrain.coaches.find(c => c.type.toLowerCase().includes(coachType.toLowerCase()));
                    if (targetCoach) {
                        // Return the critical internal data block plus the specific coachId
                        return { ...targetTrain._internal, coachId: targetCoach.coachId };
                    }
                }
            } catch (e) {
                console.error("Error parsing previous search result from history:", e);
            }
        }
    }
    return null; // Return null if no context is found
};


const tools = [
    {
        name: 'search_trains',
        description: 'Searches for train journeys between two stations on a given date. This is the first step to find available trains, their prices, and all the necessary IDs for booking.',
        inputSchema: {
            type: 'object',
            properties: {
                from: { type: 'string', description: 'The IATA code of the departure station (e.g., "NDLS" for New Delhi).' },
                to: { type: 'string', description: 'The IATA code of the arrival station (e.g., "BCT" for Mumbai Central).' },
                date: { type: 'string', description: 'The date of travel in YYYY-MM-DD format.' },
            },
            required: ['from', 'to', 'date'],
        },
        execute: async (args, userInfo) => {
            console.log(`[AGENT-TOOL] Executing search_trains with raw args:`, args);
            try {
                const params = {
                    from: ensureNonEmptyString(args.from, 'from').toUpperCase(),
                    to: ensureNonEmptyString(args.to, 'to').toUpperCase(),
                    date: ensureNonEmptyString(args.date, 'date'),
                };
                console.log(`[AGENT-TOOL] Sanitized params for search-service:`, params);

                const response = await internalApiClient.get(`${process.env.SEARCH_SERVICE_URL}/`, { params });
                
                const simplifiedResults = (response.data.resultsByDate[params.date] || []).map(t => ({
                    trainName: t.trainName,
                    trainNumber: t.trainNumber,
                    departureTime: t.from.departureTime,
                    arrivalTime: t.to.arrivalTime,
                    durationFormatted: t.journeyDurationFormatted,
                    coaches: t.coaches.map(c => ({
                        type: c.type,
                        seatsAvailable: c.seatsLeft,
                        basePrice: c.price,
                        coachId: c.coachId
                    })),
                    _internal: {
                        trainId: t.trainId,
                        scheduleId: t.scheduleId,
                        fromIndex: t.from.index,
                        toIndex: t.to.index,
                        fromStationCode: t.from.stationCode,
                        toStationCode: t.to.stationCode
                    }
                }));

                if (simplifiedResults.length === 0) {
                    return "No trains were found for the specified route and date.";
                }

                return JSON.stringify(simplifiedResults);
            } catch (error) {
                console.error(`[AGENT-TOOL] FAILED to execute search_trains. Status: ${error.response?.status}, Data:`, error.response?.data);
                return `Error: The search service returned a status ${error.response?.status} with the message: ${error.response?.data?.error || 'Unknown connection error'}`;
            }
        },
    },
    {
        name: 'get_user_bookings',
        description: "Retrieves a list of the current user's past and upcoming bookings.",
        inputSchema: { type: 'object', properties: {} },
        execute: async (args, userInfo) => {
            console.log(`[AGENT-TOOL] Executing get_user_bookings for user:`, userInfo.userId);
            try {
                const response = await internalApiClient.get(`${process.env.BOOKING_SERVICE_URL}/user-bookings`, {
                    userInfo // Pass user info via interceptor
                });
                return JSON.stringify(response.data);
            } catch (error) {
                return `Error fetching user bookings: ${error.response?.data?.error || error.message}`;
            }
        },
    },
    {
        name: 'initiate_booking_reservation',
        description: 'Initiates a booking reservation for a specific train journey. The user MUST explicitly confirm this action. This tool will automatically find the necessary IDs from the conversation history based on the train number and coach type.',
        inputSchema: {
            type: 'object',
            properties: {
                trainNumber: { type: 'string', description: 'The train number of the journey to book. This is used to find context from the conversation history.' },
                coachType: { type: 'string', description: 'The type of coach to book (e.g., "Sleeper", "AC 2-Tier"). This is used to find context.' },
                numberOfSeats: { type: 'number', description: 'The number of seats to book.', default: 1 },
            },
            required: ['trainNumber', 'coachType'],
        },
        execute: async (args, userInfo, history) => {
            console.log(`[AGENT-TOOL] LLM requested to book:`, args);
            try {
                const context = findPreviousSearchResult(history, unwrapValue(args.trainNumber), unwrapValue(args.coachType));
                
                if (!context) {
                    return "Error: I'm sorry, I couldn't find the details of the train you want to book in our conversation. Could you please ask me to search for the train again?";
                }
                console.log("[AGENT-TOOL] Found booking context in history:", context);
                
                const bookingPayload = {
                    trainId: context.trainId,
                    scheduleId: context.scheduleId,
                    fromIndex: context.fromIndex,
                    toIndex: context.toIndex,
                    fromStationCode: context.fromStationCode,
                    toStationCode: context.toStationCode,
                    coachId: context.coachId,
                    numberOfSeats: ensureInteger(args.numberOfSeats) || 1,
                };

                const response = await internalApiClient.post(process.env.BOOKING_SERVICE_URL, bookingPayload, {
                    userInfo // Pass user info via interceptor
                });
                return JSON.stringify(response.data);
            } catch (error) {
                console.error(`[AGENT-TOOL] FAILED to execute initiate_booking_reservation. Status: ${error.response?.status}, Data:`, error.response?.data);
                return `Error initiating booking: ${error.response?.data?.error || 'Unknown error'}`;
            }
        },
    },
];

// Helper to find a tool by its name
const findTool = (name) => tools.find(t => t.name === name);

// Format tools for the Gemini API
const geminiTools = tools.map(t => ({
    name: t.name,
    description: t.description,
    parameters: t.inputSchema,
}));

module.exports = { findTool, geminiTools };

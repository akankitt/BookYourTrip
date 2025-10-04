const axios = require('axios');

// This internal client will be used by our tools to communicate with other services.
const internalApiClient = axios.create();
internalApiClient.defaults.headers.common['x-internal-secret'] = process.env.INTERNAL_API_SECRET;

const tools = [
    {
        name: 'search_trains',
        description: 'Searches for train journeys between two stations on a given date. Use this to find available trains, their prices, and schedules before attempting to book.',
        inputSchema: {
            type: 'object',
            properties: {
                from: { type: 'string', description: 'The IATA code of the departure station (e.g., "NDLS" for New Delhi).' },
                to: { type: 'string', description: 'The IATA code of the arrival station (e.g., "BCT" for Mumbai Central).' },
                date: { type: 'string', description: 'The date of travel in YYYY-MM-DD format.' },
            },
            required: ['from', 'to', 'date'],
        },
        execute: async (args) => {
            console.log(`[AGENT-TOOL] Executing search_trains with args:`, args);
            try {
                if (!process.env.SEARCH_SERVICE_URL) {
                    throw new Error('SEARCH_SERVICE_URL env variable is not configured.');
                }

                const params = {
                    from: args.from?.toUpperCase?.() || args.from,
                    to: args.to?.toUpperCase?.() || args.to,
                    date: args.date,
                };

                const response = await internalApiClient.get(`${process.env.SEARCH_SERVICE_URL}/`, { params });
                const data = response?.data;

                if (!data?.success) {
                    const message = data?.error || 'Search service returned an unexpected payload.';
                    return `Error: ${message}`;
                }

                const journeys = [];
                const resultsByDate = data.resultsByDate || {};

                for (const [journeyDate, journeysForDate] of Object.entries(resultsByDate)) {
                    if (!Array.isArray(journeysForDate)) continue;

                    for (const journey of journeysForDate) {
                        const coachSummaries = Array.isArray(journey.coaches)
                            ? journey.coaches.map((coach) => ({
                                coachId: coach.coachId,
                                type: coach.type,
                                seatsLeft: coach.seatsLeft,
                                totalSeats: coach.totalSeats,
                                price: coach.price,
                            }))
                            : [];

                        journeys.push({
                            journeyDate,
                            trainId: journey.trainId,
                            trainNumber: journey.trainNumber,
                            trainName: journey.trainName,
                            departure: {
                                stationCode: journey.from?.stationCode,
                                time: journey.from?.departureTime,
                                dayOffset: journey.from?.dayOffset,
                            },
                            arrival: {
                                stationCode: journey.to?.stationCode,
                                time: journey.to?.arrivalTime,
                                dayOffset: journey.to?.dayOffset,
                            },
                            durationMinutes: journey.journeyDuration,
                            durationFormatted: journey.journeyDurationFormatted,
                            coaches: coachSummaries,
                            _internal: {
                                scheduleId: journey.scheduleId,
                                trainId: journey.trainId,
                                fromIndex: journey.from?.index,
                                toIndex: journey.to?.index,
                            },
                        });
                    }
                }

                return JSON.stringify(journeys);
            } catch (error) {
                const status = error.response?.status;
                const payload = error.response?.data;
                console.error(`[AGENT-TOOL] FAILED to execute search_trains. Status: ${status}, Data:`, payload || error.message);
                return `Error: The search service returned a status ${status ?? 'UNKNOWN'} with the message: ${payload?.error || error.message}`;
            }
        },
    },
    {
        name: 'get_user_bookings',
        description: "Retrieves a list of the current user's past and upcoming bookings.",
        inputSchema: { type: 'object', properties: {} }, // No input args needed
        execute: async (args, userInfo) => {
            console.log(`[AGENT-TOOL] Executing get_user_bookings for user:`, userInfo.userId);
            try {
                // We need to pass the user info header to the booking service
                const response = await internalApiClient.get(`${process.env.BOOKING_SERVICE_URL}/user-bookings`, {
                    headers: { 'x-user-info': JSON.stringify(userInfo) }
                });
                return JSON.stringify(response.data);
            } catch (error) {
                return `Error fetching user bookings: ${error.response?.data?.error || error.message}`;
            }
        },
    },
    {
        name: 'initiate_booking_reservation',
        description: 'Initiates a booking reservation for a specific train journey. This is the first step before payment. The user MUST explicitly confirm this action.',
        inputSchema: {
            type: 'object',
            properties: {
                trainId: { type: 'string', description: 'The train identifier of the journey returned by search_trains.' },
                scheduleId: { type: 'string', description: 'The unique ID of the schedule for the journey.' },
                fromIndex: { type: 'number', description: 'The starting stop index of the journey.' },
                toIndex: { type: 'number', description: 'The ending stop index of the journey.' },
                fromStationCode: { type: 'string', description: 'The departure station code.' },
                toStationCode: { type: 'string', description: 'The arrival station code.' },
                coachId: { type: 'string', description: 'The specific ID of the coach to book (e.g., "S1").' },
                numberOfSeats: { type: 'number', description: 'The number of seats to book.', default: 1 },
                trainNumber: { type: 'string', description: 'Optional human-readable train number for confirmation.' }
            },
            required: ['trainId', 'scheduleId', 'fromIndex', 'toIndex', 'fromStationCode', 'toStationCode', 'coachId'],
        },
        execute: async (args, userInfo) => {
            console.log(`[AGENT-TOOL] Executing initiate_booking_reservation for user:`, userInfo.userId);
            try {
                if (!process.env.BOOKING_SERVICE_URL) {
                    throw new Error('BOOKING_SERVICE_URL env variable is not configured.');
                }

                // The booking service needs the x-user-info header
                const payload = {
                    trainId: args.trainId,
                    scheduleId: args.scheduleId,
                    fromIndex: args.fromIndex,
                    toIndex: args.toIndex,
                    fromStationCode: args.fromStationCode,
                    toStationCode: args.toStationCode,
                    coachId: args.coachId,
                    numberOfSeats: args.numberOfSeats ?? 1,
                };

                const response = await internalApiClient.post(process.env.BOOKING_SERVICE_URL, payload, {
                    headers: { 'x-user-info': JSON.stringify(userInfo) }
                });
                return JSON.stringify(response.data); // Should contain { bookingId, message }
            } catch (error) {
                const status = error.response?.status;
                const payload = error.response?.data;
                console.error(`[AGENT-TOOL] FAILED to execute initiate_booking_reservation. Status: ${status}, Data:`, payload || error.message);
                return `Error initiating booking: ${payload?.error || error.message}`;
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
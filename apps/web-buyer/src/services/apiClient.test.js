import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock axios before importing anything else
vi.mock('axios', () => {
  const mockAxios = {
    create: vi.fn(() => mockAxios),
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() },
    },
  };
  return { default: mockAxios };
});

// Import apiClient and functions after mocking
import axios from 'axios';
import { 
  apiClient,
  login, 
  logout, 
  getMe, 
  signup,
  searchForTrains,
  createBooking,
  getBookingStatus
} from './apiClient';

describe('API Client Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('axios instance creation', () => {
    it('should have apiClient available', () => {
      // Just verify the apiClient is exported and available
      expect(apiClient).toBeDefined();
      expect(apiClient.get).toBeDefined();
      expect(apiClient.post).toBeDefined();
    });
  });

  describe('Authentication API calls', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('login - should call POST /api/auth/login', async () => {
      const mockUser = { id: '123', email: 'test@test.com' };
      apiClient.post.mockResolvedValue({ data: mockUser });

      await login('test@test.com', 'pass123');

      expect(apiClient.post).toHaveBeenCalledWith('/api/auth/login', { 
        email: 'test@test.com', 
        password: 'pass123' 
      });
    });

    it('logout - should call POST /api/auth/logout', async () => {
      apiClient.post.mockResolvedValue({ data: {} });

      await logout();

      expect(apiClient.post).toHaveBeenCalledWith('/api/auth/logout');
    });

    it('getMe - should call GET /api/auth/me and return user data', async () => {
      const mockUser = { id: '123', email: 'test@test.com' };
      apiClient.get.mockResolvedValue({ data: mockUser });

      const result = await getMe();

      expect(apiClient.get).toHaveBeenCalledWith('/api/auth/me');
      expect(result).toEqual(mockUser);
    });

    it('signup - should call POST /api/auth/signup', async () => {
      const mockResponse = { message: 'User created' };
      apiClient.post.mockResolvedValue({ data: mockResponse });

      await signup('Test User', 'test@test.com', 'pass123', 'buyer');

      expect(apiClient.post).toHaveBeenCalledWith('/api/auth/signup', {
        name: 'Test User',
        email: 'test@test.com',
        password: 'pass123',
        role: 'buyer'
      });
    });
  });

  describe('Buyer API calls', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('searchForTrains - should call GET /api/search with params', async () => {
      const mockTrains = { trains: [] };
      apiClient.get.mockResolvedValue({ data: mockTrains });

      const searchParams = { from: 'CityA', to: 'CityB', date: '2024-12-20' };
      const result = await searchForTrains(searchParams);

      expect(apiClient.get).toHaveBeenCalledWith('/api/search', { params: searchParams });
      expect(result).toEqual(mockTrains);
    });

    it('createBooking - should call POST /api/booking', async () => {
      const mockBooking = { booking: { id: 'booking-123' } };
      apiClient.post.mockResolvedValue({ data: mockBooking });

      const bookingData = { trainId: '123', seats: 2 };
      const result = await createBooking(bookingData);

      expect(apiClient.post).toHaveBeenCalledWith('/api/booking', bookingData);
      expect(result).toEqual(mockBooking);
    });

    it('getBookingStatus - should call GET /api/booking/:bookingId', async () => {
      const mockBooking = { booking: { id: 'booking-123', status: 'confirmed' } };
      apiClient.get.mockResolvedValue({ data: mockBooking });

      const bookingId = 'booking-123';
      const result = await getBookingStatus(bookingId);

      expect(apiClient.get).toHaveBeenCalledWith(`/api/booking/${bookingId}`);
      expect(result).toEqual(mockBooking);
    });
  });

  describe('API error handling', () => {
    it('should propagate errors from API calls', async () => {
      const error = new Error('Network error');
      apiClient.get.mockRejectedValue(error);

      await expect(getMe()).rejects.toThrow('Network error');
    });
  });
});

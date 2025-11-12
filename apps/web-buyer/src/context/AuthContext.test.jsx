import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import * as apiClient from '../services/apiClient';

// Mock the API client module
vi.mock('../services/apiClient', () => ({
  apiClient: {
    post: vi.fn(),
  },
  login: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
  signup: vi.fn(),
}));

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AuthProvider initialization', () => {
    it('should initialize with null user and loading state', async () => {
      apiClient.apiClient.post.mockRejectedValue(new Error('No session'));
      
      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      // Initially loading should be true, but it quickly becomes false
      // after the session check completes
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
      expect(result.current.user).toBe(null);
    });

    it('should check for active session on mount', async () => {
      const mockUser = { id: '123', email: 'buyer@test.com', role: 'buyer' };
      
      apiClient.apiClient.post.mockResolvedValue({});
      apiClient.getMe.mockResolvedValue(mockUser);

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(apiClient.apiClient.post).toHaveBeenCalledWith('/api/auth/refresh');
      expect(apiClient.getMe).toHaveBeenCalled();
    });

    it('should reject non-buyer users and logout', async () => {
      const mockProvider = { id: '123', email: 'provider@test.com', role: 'provider' };
      
      apiClient.apiClient.post.mockResolvedValue({});
      apiClient.getMe.mockResolvedValue(mockProvider);
      apiClient.logout.mockResolvedValue({});

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.user).toBeNull();
      expect(apiClient.logout).toHaveBeenCalled();
    });

    it('should handle session check failure gracefully', async () => {
      apiClient.apiClient.post.mockRejectedValue(new Error('No session'));

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('signup', () => {
    it('should call API signup with correct parameters', async () => {
      apiClient.apiClient.post.mockRejectedValue(new Error('No session'));
      apiClient.signup.mockResolvedValue({ message: 'User created' });

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.signup('Test User', 'test@test.com', 'Password123!', 'buyer');
      });

      expect(apiClient.signup).toHaveBeenCalledWith(
        'Test User',
        'test@test.com',
        'Password123!',
        'buyer'
      );
    });
  });

  describe('login', () => {
    it('should login buyer successfully and set user', async () => {
      const mockUser = { id: '123', email: 'buyer@test.com', role: 'buyer' };
      
      apiClient.apiClient.post.mockRejectedValue(new Error('No session'));
      apiClient.login.mockResolvedValue({});
      apiClient.getMe.mockResolvedValue(mockUser);

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.login('buyer@test.com', 'password123');
      });

      expect(apiClient.login).toHaveBeenCalledWith('buyer@test.com', 'password123');
      expect(apiClient.getMe).toHaveBeenCalled();
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should reject provider login and throw error', async () => {
      const mockProvider = { id: '123', email: 'provider@test.com', role: 'provider' };
      
      apiClient.apiClient.post.mockRejectedValue(new Error('No session'));
      apiClient.login.mockResolvedValue({});
      apiClient.getMe.mockResolvedValue(mockProvider);
      apiClient.logout.mockResolvedValue({});

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await expect(async () => {
        await act(async () => {
          await result.current.login('provider@test.com', 'password123');
        });
      }).rejects.toThrow('Invalid credentials for this site.');

      expect(apiClient.logout).toHaveBeenCalled();
      expect(result.current.user).toBeNull();
    });

    it('should handle login failure', async () => {
      apiClient.apiClient.post.mockRejectedValue(new Error('No session'));
      apiClient.login.mockRejectedValue(new Error('Invalid credentials'));

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await expect(async () => {
        await act(async () => {
          await result.current.login('wrong@test.com', 'wrongpass');
        });
      }).rejects.toThrow('Invalid credentials');
    });
  });

  describe('logout', () => {
    it('should logout user and clear state', async () => {
      const mockUser = { id: '123', email: 'buyer@test.com', role: 'buyer' };
      
      apiClient.apiClient.post.mockResolvedValue({});
      apiClient.getMe.mockResolvedValue(mockUser);
      apiClient.logout.mockResolvedValue({});

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => {
        expect(result.current.user).toEqual(mockUser);
      });

      await act(async () => {
        await result.current.logout();
      });

      expect(apiClient.logout).toHaveBeenCalled();
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('updateUser', () => {
    it('should update user state', async () => {
      apiClient.apiClient.post.mockRejectedValue(new Error('No session'));

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      const newUserData = { id: '456', email: 'updated@test.com', name: 'Updated User' };

      act(() => {
        result.current.updateUser(newUserData);
      });

      expect(result.current.user).toEqual(newUserData);
    });
  });
});

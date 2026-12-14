import api from './api';
import {
  RegisterTenantPayload,
  AuthResponse,
  LoginPayload,
  LoginResponse,
  UserData,
  UpdateProfilePayload,
  ChangePasswordPayload,
  OfficialsMap
} from '../types/auth';

export const authService = {
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', payload);
    return response.data;
  },

  requestOtp: async (email: string): Promise<{ message: string }> => {
    const response = await api.post('/auth/request-otp', { email });
    return response.data;
  },

  register: async (data: FormData | Record<string, unknown>): Promise<AuthResponse> => {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    const response = await api.post('/auth/register', data, isFormData ? {
      headers: { 'Content-Type': 'multipart/form-data' }
    } : undefined);
    return response.data;
  },

  registerTenant: async (payload: RegisterTenantPayload): Promise<AuthResponse> => {
    try {
      const response = await api.post<AuthResponse>('/auth/register', payload);
      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(error.response.data.message || 'Terjadi kesalahan saat pendaftaran');
      }
      throw new Error('Gagal terhubung ke server');
    }
  },

  getMe: async (): Promise<UserData> => {
    const response = await api.get('/auth/me');
    const user = response.data.data;
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    }
    return user;
  },

  updateProfile: async (payload: UpdateProfilePayload): Promise<UserData> => {
    const response = await api.put('/auth/profile', payload);
    const user = response.data.data;
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    }
    return user;
  },

  changePassword: async (payload: ChangePasswordPayload): Promise<{ success: boolean; message: string }> => {
    const response = await api.put('/auth/change-password', payload);
    return response.data;
  },

  getOfficials: async (): Promise<OfficialsMap> => {
    const response = await api.get('/auth/officials');
    return response.data.data;
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    }
  },
};

import api from './api';
import { Contract } from '../types/contract';

export const contractService = {
  getContracts: async (): Promise<Contract[]> => {
    const response = await api.get('/contracts');
    return response.data.data;
  },

  getContractById: async (id: number): Promise<Contract> => {
    const response = await api.get(`/contracts/${id}`);
    return response.data.data;
  },

  updateContractStatusByTenant: async (id: number, payload: any): Promise<any> => {
    const response = await api.put(`/contracts/tenant/${id}/status`, payload);
    return response.data.data;
  },

  terminateContract: async (id: number): Promise<any> => {
    const response = await api.put(`/contracts/${id}/terminate`);
    return response.data.data;
  },

  updateContract: async (id: number, payload: Partial<Contract>): Promise<Contract> => {
    const response = await api.put(`/contracts/${id}`, payload);
    return response.data.data;
  },

  // Tenant methods
  getTenantContracts: async (): Promise<Contract[]> => {
    const response = await api.get('/contracts/tenant');
    return response.data.data;
  },

  getTenantContractById: async (id: number): Promise<Contract> => {
    const response = await api.get(`/contracts/tenant/${id}`);
    return response.data.data;
  },

  updateTenantContractStatus: async (id: number, payload: { status: string, tenant_signature?: string }): Promise<Contract> => {
    const response = await api.put(`/contracts/tenant/${id}/status`, payload);
    return response.data.data;
  },

  extendContract: async (id: number, newEndDate: string): Promise<any> => {
    const response = await api.post(`/contracts/tenant/${id}/extend`, { new_end_date: newEndDate });
    return response.data;
  },

  uploadSignature: async (id: number, formData: FormData): Promise<any> => {
    const response = await api.post(`/contracts/tenant/${id}/upload-signature`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  verifyContract: async (id: number): Promise<any> => {
    const response = await api.put(`/contracts/${id}/verify`);
    return response.data;
  },

  approveContractByKadis: async (id: number, signedFile?: File | null): Promise<any> => {
    if (signedFile) {
      const formData = new FormData();
      formData.append('signed_file', signedFile);
      const response = await api.patch(`/contracts/${id}/approve-kadis`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    }
    const response = await api.patch(`/contracts/${id}/approve-kadis`);
    return response.data;
  },

  rejectContractByKadis: async (id: number, reason: string): Promise<any> => {
    const response = await api.patch(`/contracts/${id}/reject-kadis`, { reason });
    return response.data;
  },

  createEmergencyContract: async (payload: any): Promise<any> => {
    const response = await api.post('/contracts/emergency', payload);
    return response.data;
  },

  getEmergencyActiveContracts: async (): Promise<Contract[]> => {
    const response = await api.get('/contracts/emergency-active');
    return response.data.data;
  }
};

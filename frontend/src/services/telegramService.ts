import { MonitoringStatus } from '../types';
import { apiRequest } from './apiClient';

class TelegramService {
  async getStatus(): Promise<MonitoringStatus> {
    return apiRequest<MonitoringStatus>('/api/v1/monitoring/status');
  }
}

export const telegramService = new TelegramService();

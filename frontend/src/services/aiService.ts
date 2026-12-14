import { AIRecommendation, AIStatus } from '../types';
import { apiRequest } from './apiClient';

export interface AISummaryResult {
  period: string;
  generatedAt: string;
  summary: string;
  source: 'gemini' | 'heuristic_fallback';
  validationPassed: boolean;
  latencyMs: number;
  fallbackReason?: string;
  metricsSnapshot: {
    totalRevenue: number;
    foodCostPercent: number;
    grossMarginPercent: number;
    lowStockCount: number;
  };
}

export interface AIRecommendationsResult {
  generatedAt: string;
  recommendations: AIRecommendation[];
  source: 'gemini' | 'heuristic_fallback';
  validationPassed: boolean;
  latencyMs: number;
  fallbackReason?: string;
}

class AIService {
  async getStatus(): Promise<AIStatus> {
    return apiRequest<AIStatus>('/api/v1/ai/status');
  }

  async generateOperationalSummary(period: string): Promise<AISummaryResult> {
    return apiRequest<AISummaryResult>('/api/v1/ai/summary', {
      method: 'POST',
      body: JSON.stringify({ period }),
    });
  }

  async generateRecommendations(): Promise<AIRecommendationsResult> {
    return apiRequest<AIRecommendationsResult>('/api/v1/ai/recommendations', {
      method: 'POST',
    });
  }
}

export const aiService = new AIService();

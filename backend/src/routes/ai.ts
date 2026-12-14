import { Router } from 'express';
import { requireRole } from '../middleware/authenticate';
import { AI_PERIODS, AIService } from '../services/aiService';
import { sendError, sendSuccess } from '../utils/respond';

export function createAiRouter(aiService: AIService): Router {
  const router = Router();

  router.use(requireRole('admin', 'manager'));

  router.get('/status', (_req, res) => {
    return sendSuccess(res, 200, 'AI service status retrieved.', aiService.getStatus());
  });

  router.post('/summary', async (req, res, next) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.period !== undefined && typeof body.period !== 'string') {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid period parameter.', [
          { field: 'period', message: 'period must be a string.' },
        ]);
      }
      const period = typeof body.period === 'string' && body.period.trim() ? body.period.trim() : 'all recorded sales';
      if (!(AI_PERIODS as readonly string[]).includes(period)) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Unsupported reporting period.', [
          { field: 'period', message: `Choose one of: ${AI_PERIODS.join(', ')}.` },
        ]);
      }
      const result = await aiService.generateOperationalSummary(period);
      return sendSuccess(res, 200, 'Operational summary generated.', result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/recommendations', async (_req, res, next) => {
    try {
      const result = await aiService.generateRecommendations();
      return sendSuccess(res, 200, 'Operational recommendations generated.', result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

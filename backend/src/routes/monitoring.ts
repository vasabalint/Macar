import { Router } from 'express';
import { requireRole } from '../middleware/authenticate';
import { MonitoringService } from '../services/monitoringService';
import { TelegramService } from '../services/telegramService';
import { sendError, sendSuccess } from '../utils/respond';

export function createMonitoringRouter(
  monitoring: MonitoringService,
  telegram: TelegramService
): Router {
  const router = Router();

  router.use(requireRole('admin', 'manager'));

  router.get('/status', (_req, res) => {
    return sendSuccess(res, 200, 'Monitoring telemetry retrieved.', monitoring.getStatus());
  });

  router.post('/simulate', async (req, res, next) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const scenario = typeof body.scenario === 'string' ? body.scenario.trim() : '';
      if (!scenario) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Simulation scenario is required.', [
          { field: 'scenario', message: 'Provide a valid scenario name.' },
        ]);
      }
      const result = await monitoring.simulateIncident(scenario);
      return sendSuccess(res, 200, result.message, {
        ...result,
        status: monitoring.getStatus(),
      });
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Unknown simulation scenario')) {
        return sendError(res, 400, 'VALIDATION_ERROR', err.message, [
          { field: 'scenario', message: err.message },
        ]);
      }
      next(err);
    }
  });

  router.post('/test-alert', async (_req, res, next) => {
    try {
      const alert = await monitoring.sendTestAlert();
      return sendSuccess(res, 200, 'Test alert processed.', {
        alert,
        status: monitoring.getStatus(),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/config', requireRole('admin'), (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.chatId !== 'string' || !body.chatId.trim()) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Valid chatId is required.', [
        { field: 'chatId', message: 'chatId must be a non-empty string.' },
      ]);
    }
    telegram.setChatId(body.chatId);
    return sendSuccess(res, 200, 'Telegram Chat ID updated on server.', telegram.getPublicStatus());
  });

  router.delete('/alerts', (_req, res) => {
    monitoring.clearAlerts();
    return sendSuccess(res, 200, 'Alert history cleared.', null);
  });

  return router;
}

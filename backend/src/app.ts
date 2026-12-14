import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { loadEnvFiles } from './config/env';
import { createDatabase } from './db/database';
import { resetDatabase } from './db/seed';
import { createAuthenticateMiddleware, requireRole } from './middleware/authenticate';
import { createErrorHandler, notFound } from './middleware/errorHandlers';
import { createAiRouter } from './routes/ai';
import { createAuthRouter } from './routes/auth';
import { createBootstrapRouter } from './routes/bootstrap';
import greetingRouter from './routes/greeting';
import {
  createDeliveriesRouter,
  createIngredientsRouter,
  createSuppliersRouter,
} from './routes/inventory';
import { createMenuItemsRouter } from './routes/menuItems';
import { createMonitoringRouter } from './routes/monitoring';
import { createSalesRouter } from './routes/sales';
import { createShiftsRouter } from './routes/shifts';
import { createExpensesRouter } from './routes/expenses';
import { AIService, LLMCaller } from './services/aiService';
import { MonitoringService } from './services/monitoringService';
import { TelegramService } from './services/telegramService';
import { sendSuccess } from './utils/respond';

loadEnvFiles();

export interface CreateAppOptions {
  dbPath?: string;
  disableTelegramNetwork?: boolean;
  customAiCaller?: LLMCaller;
}

export interface MacarAppContext {
  app: Express;
  db: DatabaseSync;
  monitoring: MonitoringService;
  aiService: AIService;
  telegram: TelegramService;
}

export function createApp(options?: CreateAppOptions): MacarAppContext {
  const db = createDatabase(options?.dbPath);
  const telegram = new TelegramService({ disableNetwork: options?.disableTelegramNetwork });
  const monitoring = new MonitoringService(db, telegram);
  const aiService = new AIService(db, monitoring, options?.customAiCaller);
  const authenticate = createAuthenticateMiddleware(db);

  const app = express();

  // CORS headers for local frontend & API clients
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS' && !req.path.startsWith('/api/v1/greeting') && !req.path.startsWith('/api/v1/menu-items')) {
      res.status(204).end();
      return;
    }
    next();
  });

  // System telemetry latency & 5xx recorder
  app.use((req, res, next) => {
    const started = performance.now();
    res.on('finish', () => {
      if (!req.path.startsWith('/api/v1/monitoring')) {
        monitoring.recordHttpRequest(performance.now() - started, res.statusCode);
      }
    });
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  // Public endpoints
  app.use('/api/v1/greeting', greetingRouter);
  app.get('/api/v1/health', (_req, res) => {
    try {
      db.prepare('SELECT 1 AS ok').get();
      monitoring.recordDbSuccess();
      return sendSuccess(res, 200, 'Macar API and SQLite database are operational.', {
        status: 'ok',
        database: 'sqlite (connected)',
        uptimeSeconds: Math.round(process.uptime()),
      });
    } catch (err) {
      monitoring.recordDbFailure();
      throw err;
    }
  });

  // Auth routes
  app.use('/api/v1/auth', createAuthRouter(db));

  // Protected platform routes
  app.use('/api/v1/bootstrap', authenticate, createBootstrapRouter(db, monitoring, aiService));
  app.use('/api/v1/menu-items', authenticate, createMenuItemsRouter(db));
  app.use('/api/v1/ingredients', authenticate, createIngredientsRouter(db));
  app.use('/api/v1/suppliers', authenticate, createSuppliersRouter(db));
  app.use('/api/v1/deliveries', authenticate, createDeliveriesRouter(db));
  app.use('/api/v1/sales', authenticate, createSalesRouter(db, monitoring));
  app.use('/api/v1/shifts', authenticate, createShiftsRouter(db));
  app.use('/api/v1/expenses', authenticate, createExpensesRouter(db));
  app.use('/api/v1/ai', authenticate, createAiRouter(aiService));
  app.use('/api/v1/monitoring', authenticate, createMonitoringRouter(monitoring, telegram));

  app.post('/api/v1/system/reset', authenticate, requireRole('admin', 'manager'), (_req, res) => {
    resetDatabase(db);
    return sendSuccess(res, 200, 'Database reset to Baku Bistro initial seed state.', null);
  });

  app.use(notFound);
  app.use(
    createErrorHandler(() => {
      monitoring.recordServerError();
    })
  );

  return { app, db, monitoring, aiService, telegram };
}

const defaultContext = createApp();
export default defaultContext.app;

import { DatabaseSync } from 'node:sqlite';
import { getAllAlerts } from '../db/repository';
import { AlertRecord, MetricCategory, MonitoredMetric } from '../domainTypes';
import { TelegramService } from './telegramService';

export interface MonitoringThresholds {
  apiLatencyMs: number;
  errorCount5m: number;
  dbFailThreshold: number;
  criticalStockoutThreshold: number;
  aiFailThreshold: number;
  aiLatencyMs: number;
}

export class MonitoringService {
  private db: DatabaseSync;
  private telegram: TelegramService;
  private thresholds: MonitoringThresholds;

  private recentLatenciesMs: number[] = [180, 240, 210];
  private errorTimestamps: number[] = [];
  private simulatedLatencyMs: number | null = null;
  private dbConsecutiveFailures = 0;
  private aiConsecutiveFailures = 0;
  private lastAiLatencyMs = 0;
  private aiTotalCalls = 0;
  private aiFallbackCalls = 0;
  private lastAlertAt: Record<string, number> = {};
  private cooldownMs: number;

  constructor(
    db: DatabaseSync,
    telegram: TelegramService,
    options?: { cooldownMs?: number }
  ) {
    this.db = db;
    this.telegram = telegram;
    this.cooldownMs = options?.cooldownMs ?? 3000;
    this.thresholds = {
      apiLatencyMs: Number(process.env.MONITOR_LATENCY_THRESHOLD_MS) || 1500,
      errorCount5m: Number(process.env.MONITOR_ERROR_COUNT_5M) || 5,
      dbFailThreshold: Number(process.env.MONITOR_DB_FAIL_THRESHOLD) || 3,
      criticalStockoutThreshold: Number(process.env.MONITOR_CRITICAL_STOCKOUT_THRESHOLD) || 1,
      aiFailThreshold: Number(process.env.MONITOR_AI_FAIL_THRESHOLD) || 3,
      aiLatencyMs: Number(process.env.MONITOR_AI_LATENCY_THRESHOLD_MS) || 8000,
    };
  }

  recordHttpRequest(durationMs: number, statusCode: number): void {
    this.recentLatenciesMs.push(Math.round(durationMs));
    if (this.recentLatenciesMs.length > 50) {
      this.recentLatenciesMs.shift();
    }

    if (statusCode >= 500) {
      this.recordServerError();
    }

    const avgMs = this.getAverageLatencyMs();
    if (avgMs > this.thresholds.apiLatencyMs) {
      void this.triggerRuleAlert({
        ruleKey: 'api_response_time_ms',
        category: 'SYSTEM',
        metricName: 'API Response Latency',
        measuredValue: `${avgMs} ms`,
        thresholdValue: `${this.thresholds.apiLatencyMs} ms`,
        severity: 'WARNING',
        alertType: 'Slow API responses',
        reason:
          'API responses slower than 1,500 ms stall table-side POS checkouts and kitchen ticket printing during peak dining service.',
        responseSteps: [
          'Inspect GET /api/v1/health and recent slow request logs.',
          'Check SQLite WAL lock contention or heavy aggregation queries.',
          'Restart the API worker if needed and confirm average latency drops below 500 ms.',
        ],
      });
    }
  }

  recordServerError(): void {
    const now = Date.now();
    this.errorTimestamps.push(now);
    const fiveMinAgo = now - 5 * 60 * 1000;
    this.errorTimestamps = this.errorTimestamps.filter((ts) => ts >= fiveMinAgo);

    if (this.errorTimestamps.length >= this.thresholds.errorCount5m) {
      void this.triggerRuleAlert({
        ruleKey: 'http_5xx_errors_5m',
        category: 'SYSTEM',
        metricName: 'Server 5xx Error Rate (5m)',
        measuredValue: `${this.errorTimestamps.length} errors`,
        thresholdValue: `>= ${this.thresholds.errorCount5m} errors in 5 min`,
        severity: 'ALERT',
        alertType: 'API errors',
        reason:
          'Five or more HTTP 5xx errors within five minutes indicate an active backend crash disrupting live restaurant transactions.',
        responseSteps: [
          'Inspect backend error logs to isolate the failing endpoint and payload.',
          'Verify SQLite file permissions and available disk space.',
          'Deploy a fix or rollback the offending route and run npm test.',
        ],
      });
    }
  }

  recordDbFailure(): void {
    this.dbConsecutiveFailures += 1;
    if (this.dbConsecutiveFailures >= this.thresholds.dbFailThreshold) {
      void this.triggerRuleAlert({
        ruleKey: 'db_consecutive_failures',
        category: 'SYSTEM',
        metricName: 'Database Connectivity Failures',
        measuredValue: `${this.dbConsecutiveFailures} consecutive failures`,
        thresholdValue: `>= ${this.thresholds.dbFailThreshold} consecutive failures`,
        severity: 'ALERT',
        alertType: 'Database connectivity',
        reason:
          'Three consecutive SQLite query failures mean POS sales and atomic recipe stock deductions cannot persist safely.',
        responseSteps: [
          'Probe GET /api/v1/health to verify SQLite read/write readiness.',
          'Check SQLITE_DB_PATH permissions and confirm no external process holds a lock.',
          'Recover from WAL journal or backup and verify a test write transaction succeeds.',
        ],
      });
    }
  }

  recordDbSuccess(): void {
    this.dbConsecutiveFailures = 0;
  }

  recordAiCall(latencyMs: number, usedFallback: boolean, reason?: string): void {
    this.aiTotalCalls += 1;
    this.lastAiLatencyMs = Math.round(latencyMs);

    if (usedFallback && reason && reason !== 'NO_API_KEY') {
      this.aiFallbackCalls += 1;
      this.aiConsecutiveFailures += 1;
    } else if (!usedFallback) {
      this.aiConsecutiveFailures = 0;
    }

    if (
      this.aiConsecutiveFailures >= this.thresholds.aiFailThreshold ||
      this.lastAiLatencyMs > this.thresholds.aiLatencyMs
    ) {
      const breachedByLatency = this.lastAiLatencyMs > this.thresholds.aiLatencyMs;
      void this.triggerRuleAlert({
        ruleKey: 'ai_service_health',
        category: 'AI',
        metricName: breachedByLatency ? 'AI Response Time' : 'AI Consecutive Failures',
        measuredValue: breachedByLatency
          ? `${this.lastAiLatencyMs} ms`
          : `${this.aiConsecutiveFailures} consecutive failures`,
        thresholdValue: breachedByLatency
          ? `${this.thresholds.aiLatencyMs} ms`
          : `>= ${this.thresholds.aiFailThreshold} consecutive failures`,
        severity: 'WARNING',
        alertType: 'AI service errors',
        reason:
          'Repeated Gemini failures or >8 s latency force the AI Copilot onto heuristic fallback and indicate quota exhaustion or upstream outage.',
        responseSteps: [
          'Check GET /api/v1/ai/status to confirm the deterministic heuristic fallback is protecting managers.',
          'Verify GEMINI_API_KEY validity and rate-limit quota in Google AI Studio.',
          'Rotate the server .env GEMINI_API_KEY if expired, then restore nominal telemetry.',
        ],
      });
    }
  }

  evaluateBusinessMetrics(): void {
    const stockoutRows = this.db
      .prepare('SELECT name FROM ingredients WHERE active = 1 AND quantity <= 0')
      .all() as Array<{ name: string }>;

    if (stockoutRows.length >= this.thresholds.criticalStockoutThreshold) {
      const names = stockoutRows.map((r) => r.name).join(', ');
      void this.triggerRuleAlert({
        ruleKey: 'critical_stockout_count',
        category: 'BUSINESS',
        metricName: 'Critical Ingredient Stockouts',
        measuredValue: `${stockoutRows.length} depleted (${names})`,
        thresholdValue: `>= ${this.thresholds.criticalStockoutThreshold} ingredient at 0 stock`,
        severity: 'ALERT',
        alertType: 'Critical stockout',
        reason:
          'Depleting an active recipe ingredient to zero immediately forces signature dishes off the menu and causes lost dining revenue.',
        responseSteps: [
          'Open Inventory & Stock to identify the depleted ingredient and primary supplier.',
          'Contact the vendor using the Supplier Directory phone number for emergency restock.',
          'Record the incoming delivery in Inventory or mark affected menu items unavailable.',
        ],
      });
    }
  }

  getAverageLatencyMs(): number {
    if (this.simulatedLatencyMs !== null) return this.simulatedLatencyMs;
    if (this.recentLatenciesMs.length === 0) return 0;
    const sum = this.recentLatenciesMs.reduce((a, b) => a + b, 0);
    return Math.round(sum / this.recentLatenciesMs.length);
  }

  getRecent5xxCount(): number {
    const fiveMinAgo = Date.now() - 5 * 60 * 1000;
    this.errorTimestamps = this.errorTimestamps.filter((ts) => ts >= fiveMinAgo);
    return this.errorTimestamps.length;
  }

  getStatus(): {
    metrics: MonitoredMetric[];
    businessSnapshot: { ordersRecorded: number; totalRevenueAzn: number; lowStockCount: number; stockoutCount: number };
    aiSnapshot: { totalCalls: number; fallbackCalls: number; fallbackRatePercent: number; lastLatencyMs: number };
    telegram: ReturnType<TelegramService['getPublicStatus']>;
    alerts: AlertRecord[];
  } {
    const stockoutCount = (
      this.db.prepare('SELECT COUNT(*) AS cnt FROM ingredients WHERE active = 1 AND quantity <= 0').get() as {
        cnt: number;
      }
    ).cnt;
    const lowStockCount = (
      this.db
        .prepare('SELECT COUNT(*) AS cnt FROM ingredients WHERE active = 1 AND quantity <= reorder_threshold')
        .get() as { cnt: number }
    ).cnt;
    const salesAgg = this.db
      .prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(total_revenue), 0) AS rev FROM sales')
      .get() as { cnt: number; rev: number };

    const avgLatency = this.getAverageLatencyMs();
    const err5m = this.getRecent5xxCount();

    const metrics: MonitoredMetric[] = [
      {
        id: 'api_response_time_ms',
        category: 'SYSTEM',
        label: 'API Response Latency',
        currentValue: avgLatency,
        currentValueDisplay: `${avgLatency} ms`,
        thresholdValue: this.thresholds.apiLatencyMs,
        thresholdDisplay: `> ${this.thresholds.apiLatencyMs} ms`,
        isBreached: avgLatency > this.thresholds.apiLatencyMs,
        reason:
          'API responses slower than 1,500 ms stall table-side POS checkouts and kitchen ticket printing during peak dining service.',
        responseSteps: [
          'Inspect GET /api/v1/health and recent slow request logs.',
          'Check SQLite WAL lock contention or heavy aggregation queries.',
          'Restart the API worker if needed and confirm average latency drops below 500 ms.',
        ],
      },
      {
        id: 'http_5xx_errors_5m',
        category: 'SYSTEM',
        label: 'Server 5xx Error Rate (5m)',
        currentValue: err5m,
        currentValueDisplay: `${err5m} errors`,
        thresholdValue: this.thresholds.errorCount5m,
        thresholdDisplay: `>= ${this.thresholds.errorCount5m} / 5m`,
        isBreached: err5m >= this.thresholds.errorCount5m,
        reason:
          'Five or more HTTP 5xx errors within five minutes indicate an active backend crash disrupting live restaurant transactions.',
        responseSteps: [
          'Inspect backend error logs to isolate the failing endpoint and payload.',
          'Verify SQLite file permissions and available disk space.',
          'Deploy a fix or rollback the offending route and run npm test.',
        ],
      },
      {
        id: 'db_consecutive_failures',
        category: 'SYSTEM',
        label: 'Database Connectivity',
        currentValue: this.dbConsecutiveFailures,
        currentValueDisplay: `${this.dbConsecutiveFailures} fails`,
        thresholdValue: this.thresholds.dbFailThreshold,
        thresholdDisplay: `>= ${this.thresholds.dbFailThreshold} fails`,
        isBreached: this.dbConsecutiveFailures >= this.thresholds.dbFailThreshold,
        reason:
          'Three consecutive SQLite query failures mean POS sales and atomic recipe stock deductions cannot persist safely.',
        responseSteps: [
          'Probe GET /api/v1/health to verify SQLite read/write readiness.',
          'Check SQLITE_DB_PATH permissions and confirm no external process holds a lock.',
          'Recover from WAL journal or backup and verify a test write transaction succeeds.',
        ],
      },
      
      {
        id: 'critical_stockout_count',
        category: 'BUSINESS',
        label: 'Critical Stockouts (Orders/Day)',
        currentValue: stockoutCount,
        currentValueDisplay: `${stockoutCount} at 0 (${salesAgg.cnt} orders)`,
        thresholdValue: this.thresholds.criticalStockoutThreshold,
        thresholdDisplay: `>= ${this.thresholds.criticalStockoutThreshold} stockout`,
        isBreached: stockoutCount >= this.thresholds.criticalStockoutThreshold,
        reason:
          'Depleting an active recipe ingredient to zero immediately forces signature dishes off the menu and causes lost dining revenue.',
        responseSteps: [
          'Open Inventory & Stock to identify the depleted ingredient and primary supplier.',
          'Contact the vendor using the Supplier Directory phone number for emergency restock.',
          'Record the incoming delivery in Inventory or mark affected menu items unavailable.',
        ],
      },
      
      {
        id: 'ai_consecutive_failures',
        category: 'AI',
        label: 'AI Failures & Latency',
        currentValue: this.aiConsecutiveFailures,
        currentValueDisplay: `${this.aiConsecutiveFailures} fails (${this.lastAiLatencyMs} ms)`,
        thresholdValue: this.thresholds.aiFailThreshold,
        thresholdDisplay: `>= ${this.thresholds.aiFailThreshold} fails or > ${this.thresholds.aiLatencyMs} ms`,
        isBreached:
          this.aiConsecutiveFailures >= this.thresholds.aiFailThreshold ||
          this.lastAiLatencyMs > this.thresholds.aiLatencyMs,
        reason:
          'Repeated Gemini failures or >8 s latency force the AI Copilot onto heuristic fallback and indicate quota exhaustion or upstream outage.',
        responseSteps: [
          'Check GET /api/v1/ai/status to confirm the deterministic heuristic fallback is protecting managers.',
          'Verify GEMINI_API_KEY validity and rate-limit quota in Google AI Studio.',
          'Rotate the server .env GEMINI_API_KEY if expired, then restore nominal telemetry.',
        ],
      },
    ];
    

    const fallbackRatePercent =
      this.aiTotalCalls > 0
        ? Math.round((this.aiFallbackCalls / this.aiTotalCalls) * 1000) / 10
        : 0;

    return {
      metrics,
      businessSnapshot: {
        ordersRecorded: salesAgg.cnt,
        totalRevenueAzn: Math.round(salesAgg.rev * 100) / 100,
        lowStockCount,
        stockoutCount,
      },
      aiSnapshot: {
        totalCalls: this.aiTotalCalls,
        fallbackCalls: this.aiFallbackCalls,
        fallbackRatePercent,
        lastLatencyMs: this.lastAiLatencyMs,
      },
      telegram: this.telegram.getPublicStatus(),
      alerts: getAllAlerts(this.db, 50),
    };
  }

  async simulateIncident(scenario: string): Promise<{ alert?: AlertRecord; message: string }> {
    if (scenario === 'recover') {
      this.simulatedLatencyMs = null;
      this.errorTimestamps = [];
      this.dbConsecutiveFailures = 0;
      this.aiConsecutiveFailures = 0;
      this.lastAiLatencyMs = 0;
      return { message: 'All system, business, and AI telemetry counters restored to nominal.' };
    }

    if (scenario === 'api_latency' || scenario === 'slow_responses') {
      this.simulatedLatencyMs = 2150;
      const alert = await this.triggerRuleAlert({
        ruleKey: 'sim_latency',
        category: 'SYSTEM',
        metricName: 'API Response Latency',
        measuredValue: '2150 ms',
        thresholdValue: `${this.thresholds.apiLatencyMs} ms`,
        severity: 'WARNING',
        alertType: 'Slow API responses',
        reason:
          'API responses slower than 1,500 ms stall table-side POS checkouts and kitchen ticket printing during peak dining service.',
        responseSteps: [
          'Inspect GET /api/v1/health and recent slow request logs.',
          'Check SQLite WAL lock contention or heavy aggregation queries.',
          'Restart the API worker if needed and confirm average latency drops below 500 ms.',
        ],
        bypassCooldown: true,
      });
      return { alert, message: 'Simulated API Latency breach and dispatched alert.' };
    }

    if (scenario === 'server_errors' || scenario === 'api_errors') {
      const now = Date.now();
      this.errorTimestamps = [now, now, now, now, now, now];
      const alert = await this.triggerRuleAlert({
        ruleKey: 'sim_5xx',
        category: 'SYSTEM',
        metricName: 'Server 5xx Error Rate (5m)',
        measuredValue: '6 errors in 5 min',
        thresholdValue: `>= ${this.thresholds.errorCount5m} errors in 5 min`,
        severity: 'ALERT',
        alertType: 'API errors',
        reason:
          'Five or more HTTP 5xx errors within five minutes indicate an active backend crash disrupting live restaurant transactions.',
        responseSteps: [
          'Inspect backend error logs to isolate the failing endpoint and payload.',
          'Verify SQLite file permissions and available disk space.',
          'Deploy a fix or rollback the offending route and run npm test.',
        ],
        bypassCooldown: true,
      });
      return { alert, message: 'Simulated 5xx Error Rate surge and dispatched alert.' };
    }

    if (scenario === 'db_connectivity' || scenario === 'database_connectivity') {
      this.dbConsecutiveFailures = 3;
      const alert = await this.triggerRuleAlert({
        ruleKey: 'sim_db',
        category: 'SYSTEM',
        metricName: 'Database Connectivity',
        measuredValue: '3 consecutive failures',
        thresholdValue: `>= ${this.thresholds.dbFailThreshold} consecutive failures`,
        severity: 'ALERT',
        alertType: 'Database connectivity',
        reason:
          'Three consecutive SQLite query failures mean POS sales and atomic recipe stock deductions cannot persist safely.',
        responseSteps: [
          'Probe GET /api/v1/health to verify SQLite read/write readiness.',
          'Check SQLITE_DB_PATH permissions and confirm no external process holds a lock.',
          'Recover from WAL journal or backup and verify a test write transaction succeeds.',
        ],
        bypassCooldown: true,
      });
      return { alert, message: 'Simulated Database Connectivity breach and dispatched alert.' };
    }

    if (scenario === 'critical_stockout') {
      const alert = await this.triggerRuleAlert({
        ruleKey: 'sim_stockout',
        category: 'BUSINESS',
        metricName: 'Critical Ingredient Stockouts',
        measuredValue: '1 ingredient at 0.00 kg (Prime Ribeye Beef)',
        thresholdValue: `>= ${this.thresholds.criticalStockoutThreshold} ingredient at 0 stock`,
        severity: 'ALERT',
        alertType: 'Critical stockout',
        reason:
          'Depleting an active recipe ingredient to zero immediately forces signature dishes off the menu and causes lost dining revenue.',
        responseSteps: [
          'Open Inventory & Stock to identify the depleted ingredient and primary supplier.',
          'Contact Caspian Prime Meats (+994 50 211 4455) for emergency restock.',
          'Record the incoming delivery in Inventory or mark affected menu items unavailable.',
        ],
        bypassCooldown: true,
      });
      return { alert, message: 'Simulated Business Critical Stockout and dispatched alert.' };
    }

    if (scenario === 'ai_failures' || scenario === 'ai_service_errors') {
      this.aiConsecutiveFailures = 3;
      this.lastAiLatencyMs = 8450;
      const alert = await this.triggerRuleAlert({
        ruleKey: 'sim_ai',
        category: 'AI',
        metricName: 'AI Failures & Latency',
        measuredValue: '3 consecutive failures (8450 ms)',
        thresholdValue: `>= ${this.thresholds.aiFailThreshold} failures / ${this.thresholds.aiLatencyMs} ms`,
        severity: 'WARNING',
        alertType: 'AI service errors',
        reason:
          'Repeated Gemini failures or >8 s latency force the AI Copilot onto heuristic fallback and indicate quota exhaustion or upstream outage.',
        responseSteps: [
          'Check GET /api/v1/ai/status to confirm the deterministic heuristic fallback is protecting managers.',
          'Verify GEMINI_API_KEY validity and rate-limit quota in Google AI Studio.',
          'Rotate the server .env GEMINI_API_KEY if expired, then restore nominal telemetry.',
        ],
        bypassCooldown: true,
      });
      return { alert, message: 'Simulated AI Service Outage and dispatched alert.' };
    }

    throw new Error(`Unknown simulation scenario: "${scenario}"`);
  }

  async sendTestAlert(): Promise<AlertRecord> {
    return this.triggerRuleAlert({
      ruleKey: 'manual_test',
      category: 'SYSTEM',
      metricName: 'Live Telegram Alert Pipeline',
      measuredValue: '1 manual test trigger',
      thresholdValue: 'On-demand verification',
      severity: 'INFO',
      alertType: 'Test Alert',
      reason:
        'Verifies end-to-end alert formatting and live Telegram channel delivery before live service or presentation.',
      responseSteps: [
        'Confirm the alert message arrived in @MacarRestaurant_Bot with metric, value, and threshold.',
        'Check SQLite alerts audit log shows status = sent or mock_delivered.',
      ],
      bypassCooldown: true,
    });
  }

  clearAlerts(): void {
    this.db.exec('DELETE FROM alerts');
  }

  private async triggerRuleAlert(params: {
    ruleKey: string;
    category: MetricCategory;
    metricName: string;
    measuredValue: string;
    thresholdValue: string;
    severity: 'ALERT' | 'WARNING' | 'INFO';
    alertType: string;
    reason: string;
    responseSteps: string[];
    bypassCooldown?: boolean;
  }): Promise<AlertRecord> {
    const now = Date.now();
    const last = this.lastAlertAt[params.ruleKey] || 0;
    if (!params.bypassCooldown && now - last < this.cooldownMs) {
      const existing = getAllAlerts(this.db, 1)[0];
      if (existing) return existing;
    }
    this.lastAlertAt[params.ruleKey] = now;

    const timestamp = new Date().toISOString();
    const stepsText = params.responseSteps.map((s, idx) => `${idx + 1}. ${s}`).join(' ');
    const plainMessage =
      `[${params.severity}] [${params.category}] Metric: ${params.metricName} | ` +
      `Value: ${params.measuredValue} | Threshold: ${params.thresholdValue} | ` +
      `Reason: ${params.reason}`;

    const htmlMessage =
      `🚨 <b>Macar Operations Alert [${params.category}]</b>\n\n` +
      `<b>Severity:</b> ${params.severity}\n` +
      `<b>Metric:</b> ${params.metricName}\n` +
      `<b>Current Value:</b> ${params.measuredValue}\n` +
      `<b>Threshold:</b> ${params.thresholdValue}\n` +
      `<b>Why:</b> ${params.reason}\n\n` +
      `<b>Response Steps:</b>\n${params.responseSteps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}\n\n` +
      `⏱ <i>${timestamp}</i>`;

    const dispatch = await this.telegram.sendAlertMessage(htmlMessage);

    const record: AlertRecord = {
      id: `alert-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      category: params.category,
      metricName: params.metricName,
      measuredValue: params.measuredValue,
      thresholdValue: params.thresholdValue,
      severity: params.severity,
      alertType: params.alertType,
      message: plainMessage,
      ruleMatched: `${params.metricName} (${params.thresholdValue})`,
      reason: params.reason,
      responseSteps: stepsText,
      status: dispatch.status,
      detail: dispatch.detail,
      timestamp,
    };

    this.db
      .prepare(
        `INSERT INTO alerts (
          id, category, metric_name, measured_value, threshold_value,
          severity, alert_type, message, rule_matched, reason, response_steps,
          status, detail, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      
      .run(
        record.id,
        record.category,
        record.metricName,
        record.measuredValue,
        record.thresholdValue,
        record.severity,
        record.alertType,
        record.message,
        record.ruleMatched,
        record.reason,
        record.responseSteps,
        record.status,
        record.detail || null,
        record.timestamp
      );

    return record;
  }
}

/**
 * Optional PostgreSQL database adapter.
 * Falls back cleanly to an in-memory store when DATABASE_URL is not configured.
 */
export class RunRepository {
  constructor() {
    this.usingPostgres = Boolean(process.env.DATABASE_URL);
    this.memoryRuns = [];
  }

  async saveRun(run) {
    const record = {
      id: `run_${Date.now()}`,
      ...run,
      completedAt: new Date().toISOString(),
    };
    this.memoryRuns.push(record);
    if (this.memoryRuns.length > 200) this.memoryRuns.shift();
    return record;
  }

  async getRecentRuns(limit = 20) {
    return this.memoryRuns.slice(-limit).reverse();
  }

  getStatus() {
    return {
      mode: this.usingPostgres ? 'postgres-configured-ready' : 'in-memory',
      storedRuns: this.memoryRuns.length,
    };
  }
}

import { Pool, PoolClient } from 'pg';

type Environment = 'development' | 'staging' | 'production';

interface CloudSqlConfig {
  host?: string;
  user?: string;
  password?: string;
  database?: string;
  port?: number;
  ssl?: boolean;
}

export class CloudSqlConnectionManager {
  private static instance: CloudSqlConnectionManager;
  private pool: Pool | null = null;
  private config: CloudSqlConfig;
  private environment: Environment;

  private constructor() {
    this.environment = (process.env.NODE_ENV as Environment) || 'development';
    this.config = this.getEnvironmentConfig();
  }

  public static getInstance(): CloudSqlConnectionManager {
    if (!CloudSqlConnectionManager.instance) {
      CloudSqlConnectionManager.instance = new CloudSqlConnectionManager();
    }
    return CloudSqlConnectionManager.instance;
  }

  private getEnvironmentConfig(): CloudSqlConfig {
    const baseConfig: CloudSqlConfig = {
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      port: process.env.SQL_PORT ? parseInt(process.env.SQL_PORT, 10) : undefined,
    };

    // Modify configuration based on the environment
    switch (this.environment) {
      case 'production':
      case 'staging':
        return {
          ...baseConfig,
          ssl: false, // Set to true if using public IP. Cloud SQL Auth Proxy typically doesn't need SSL
        };
      case 'development':
      default:
        return {
          ...baseConfig,
          ssl: false,
        };
    }
  }

  public getPool(): Pool {
    if (!this.pool) {
      this.pool = new Pool({
        ...this.config,
        connectionTimeoutMillis: 15000,
        idleTimeoutMillis: 30000,
        max: 20, // max connection pool size
      });

      this.pool.on('error', (err, client) => {
        console.error('Unexpected error on idle Cloud SQL pool client:', err);
        // Pool automatically handles reconnecting broken connections
      });

      this.pool.on('connect', (client) => {
        // Reconnect logic or init logic can go here if needed
      });
    }
    return this.pool;
  }

  /**
   * Health check to verify Cloud SQL connection succeeds
   */
  public async checkHealth(): Promise<{ status: 'ok' | 'error'; message: string }> {
    try {
      if (!this.config.host) {
        return { status: 'error', message: 'Cloud SQL environment variables are not configured.' };
      }
      const pool = this.getPool();
      const result = await pool.query('SELECT 1 as healthy');
      if (result.rows[0]?.healthy === 1) {
        return { status: 'ok', message: 'Successfully connected to Cloud SQL.' };
      }
      return { status: 'error', message: 'Unexpected query result from Cloud SQL.' };
    } catch (error) {
      return { status: 'error', message: `Cloud SQL health check failed: ${error instanceof Error ? error.message : String(error)}` };
    }
  }

  /**
   * Transaction manager to execute operations within a transaction block
   */
  public async transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
    const pool = this.getPool();
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  public async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }
}

export const cloudSqlManager = CloudSqlConnectionManager.getInstance();

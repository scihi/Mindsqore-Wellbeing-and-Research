# MindSqore Database Configuration Guide

MindSqore supports seamlessly switching between a local SQLite database (for fast prototyping) and a managed PostgreSQL database (such as Google Cloud SQL, for scalable cloud deployments).

The application dynamically detects which database to use on boot based solely on environment variables.

## Switching to PostgreSQL

To enable PostgreSQL via the `PostgresAdapter`, you must provide the following environment variables:

```env
SQL_HOST=your-postgres-host
SQL_USER=your-database-user
SQL_PASSWORD=your-secure-password
SQL_DB_NAME=your-database-name
```

*When running in Google AI Studio, these values are automatically injected if you provision a Cloud SQL database using the `cloudsql-setup` skill.*

## Switching to SQLite (Default)

To revert to the file-based SQLite database (`better-sqlite3`), simply **unset or remove** the `SQL_HOST` environment variable.

No code modifications are necessary. The `DatabaseAdapterFactory` dynamically orchestrates connection strategies without modifying frontend or repository layers.

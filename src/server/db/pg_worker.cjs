const { runAsWorker } = require('synckit');
const pg = require('pg');
const { Pool } = pg;

// Parse int8 (COUNT returns this) as parseInt to match SQLite
pg.types.setTypeParser(20, function(val) {
  return parseInt(val, 10);
});

let pool = null;

function convertQuery(sql) {
  let paramIdx = 1;
  let pgSql = "";
  let inString = false;
  let quoteChar = null;
  let escape = false;

  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    if (escape) {
      pgSql += char;
      escape = false;
      continue;
    }
    if (char === '\\') {
      pgSql += char;
      escape = true;
      continue;
    }
    if (char === "'" || char === '"') {
      if (!inString) {
        inString = true;
        quoteChar = char;
      } else if (char === quoteChar) {
        inString = false;
        quoteChar = null;
      }
      pgSql += char;
      continue;
    }
    if (char === '?' && !inString) {
      pgSql += `$${paramIdx++}`;
    } else {
      pgSql += char;
    }
  }
  
  return pgSql;
}

runAsWorker(async (action, sql, params) => {
  if (!pool) {
    const portVal = process.env.SQL_PORT ? parseInt(process.env.SQL_PORT, 10) : 5432;
    const sslVal = process.env.SQL_SSL === 'true' || process.env.SQL_SSL === 'require'
      ? { rejectUnauthorized: false }
      : false;

    pool = new Pool({
      host: process.env.SQL_HOST,
      port: portVal,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      ssl: sslVal,
    });
  }
  
  try {
    const pgSql = convertQuery(sql);
    
    if (action === 'get') {
      const res = await pool.query(pgSql, params);
      return res.rows[0];
    } else if (action === 'all') {
      const res = await pool.query(pgSql, params);
      return res.rows;
    } else if (action === 'run') {
      const res = await pool.query(pgSql, params);
      return { changes: res.rowCount };
    } else if (action === 'exec') {
      // Remove PRAGMA commands which are SQLite specific
      const cleanSql = sql.split(';').filter(s => !s.trim().toUpperCase().startsWith('PRAGMA')).join(';');
      if (cleanSql.trim().length > 0) {
        await pool.query(cleanSql);
      }
      return;
    }
  } catch (error) {
    console.error("PG Worker Error - Action:", action, "SQL:", sql, "Params:", params, "Converted:", convertQuery(sql));
    throw error;
  }
});

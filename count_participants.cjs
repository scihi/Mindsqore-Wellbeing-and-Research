const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('mindscore.db');

db.get('SELECT count(*) as count FROM participant_sessions', (err, row) => {
  if (err) console.error(err);
  else console.log('Participant sessions count:', row.count);
});
db.close();

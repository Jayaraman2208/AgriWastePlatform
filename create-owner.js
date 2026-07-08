const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
const dbPath = path.join(__dirname, 'data', 'agriwaste.db');
const db = new sqlite3.Database(dbPath);
async function create() {
    const hashedPassword = await bcrypt.hash('owner123', 10);
    db.run(`INSERT OR REPLACE INTO users (id, name, email, password, phone, user_type) VALUES (1, 'Platform Owner', 'owner@agriwaste.com', ?, '9999999999', 'owner')`, [hashedPassword], (err) => { if (err) console.error(err); else console.log('✓ Owner created'); db.close(); });
}
create();

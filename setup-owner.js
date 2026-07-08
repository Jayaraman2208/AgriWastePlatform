const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'data', 'agriwaste.db');
const db = new sqlite3.Database(dbPath);

async function setup() {
    const hashedPassword = await bcrypt.hash('owner123', 10);
    
    db.run(`INSERT OR REPLACE INTO users (id, name, email, password, phone, user_type, is_verified) 
            VALUES (1, 'Platform Owner', 'owner@agriwaste.com', ?, '9999999999', 'owner', 1)`, 
        [hashedPassword], 
        function(err) {
            if (err) console.error('Error:', err);
            else console.log('✓ Owner account ready');
            db.close();
        });
}

setup();

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'data', 'agriwaste.db');
const db = new sqlite3.Database(dbPath);

async function createSampleData() {
    // Create sample farmer
    const farmerPassword = await bcrypt.hash('farmer123', 10);
    db.run(`INSERT OR IGNORE INTO users (name, email, password, phone, user_type) 
            VALUES ('Raj Farmer', 'farmer@demo.com', ?, '9876543210', 'farmer')`, [farmerPassword]);
    
    // Create sample buyer
    const buyerPassword = await bcrypt.hash('buyer123', 10);
    db.run(`INSERT OR IGNORE INTO users (name, email, password, phone, user_type) 
            VALUES ('Green Industries', 'buyer@demo.com', ?, '9876543211', 'buyer')`, [buyerPassword]);
    
    // Get farmer ID
    db.get(`SELECT id FROM users WHERE email = 'farmer@demo.com'`, (err, farmer) => {
        if (farmer) {
            // Add sample listings
            db.run(`INSERT OR IGNORE INTO listings (user_id, waste_type, quantity, unit, price, location) 
                    VALUES (?, 'Rice Husk', 1000, 'kg', 5, 'Punjab')`, [farmer.id]);
            db.run(`INSERT OR IGNORE INTO listings (user_id, waste_type, quantity, unit, price, location) 
                    VALUES (?, 'Coconut Shells', 500, 'kg', 8, 'Kerala')`, [farmer.id]);
        }
    });
    
    console.log('✓ Sample data created!');
    console.log('Demo Login:');
    console.log('  Farmer: farmer@demo.com / farmer123');
    console.log('  Buyer: buyer@demo.com / buyer123');
}

createSampleData();

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../frontend')));

// Ensure directories exist
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Database setup
const dbPath = path.join(dataDir, 'agriwaste.db');
const db = new sqlite3.Database(dbPath);

// Create tables
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        phone TEXT,
        user_type TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS listings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        waste_type TEXT NOT NULL,
        quantity REAL,
        unit TEXT,
        price REAL,
        location TEXT,
        description TEXT,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS buyer_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        waste_type TEXT NOT NULL,
        quantity_needed REAL,
        unit TEXT,
        budget REAL,
        location TEXT,
        description TEXT,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        listing_id INTEGER,
        buyer_id INTEGER,
        seller_id INTEGER,
        quantity REAL,
        total_price REAL,
        commission REAL,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    console.log('✓ Database tables created');
});

// ============= AUTHENTICATION =============
app.post('/api/register', async (req, res) => {
    const { name, email, password, phone, user_type } = req.body;
    
    if (!name || !email || !password) {
        return res.json({ success: false, error: 'All fields are required' });
    }
    
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        
        db.run(`INSERT INTO users (name, email, password, phone, user_type) VALUES (?, ?, ?, ?, ?)`,
            [name, email, hashedPassword, phone, user_type],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) {
                        return res.json({ success: false, error: 'Email already exists' });
                    }
                    return res.json({ success: false, error: err.message });
                }
                res.json({ success: true, message: 'Registration successful', userId: this.lastID });
            });
    } catch (error) {
        res.json({ success: false, error: 'Server error' });
    }
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
        if (err || !user) {
            return res.json({ success: false, error: 'Invalid credentials' });
        }
        
        try {
            const validPassword = await bcrypt.compare(password, user.password);
            if (!validPassword) {
                return res.json({ success: false, error: 'Invalid credentials' });
            }
            
            const token = jwt.sign({ id: user.id, email: user.email, type: user.user_type }, 'secret123');
            res.json({ 
                success: true, 
                token, 
                user: { 
                    id: user.id, 
                    name: user.name, 
                    email: user.email, 
                    type: user.user_type, 
                    phone: user.phone 
                } 
            });
        } catch (error) {
            res.json({ success: false, error: 'Server error' });
        }
    });
});

// ============= LISTINGS =============
app.get('/api/listings', (req, res) => {
    db.all(`SELECT l.*, u.name as seller_name, u.phone as seller_phone 
            FROM listings l 
            JOIN users u ON l.user_id = u.id 
            WHERE l.status = 'active' 
            ORDER BY l.created_at DESC`, 
        (err, rows) => {
            if (err) {
                console.error('Error fetching listings:', err);
                return res.json([]);
            }
            res.json(rows || []);
        });
});

app.post('/api/listings', (req, res) => {
    const { user_id, waste_type, quantity, unit, price, location, description } = req.body;
    
    if (!user_id || !waste_type || !quantity || !price) {
        return res.json({ success: false, error: 'Missing required fields' });
    }
    
    db.run(`INSERT INTO listings (user_id, waste_type, quantity, unit, price, location, description) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [user_id, waste_type, quantity, unit, price, location, description],
        function(err) {
            if (err) {
                console.error('Error creating listing:', err);
                return res.json({ success: false, error: err.message });
            }
            res.json({ success: true, listingId: this.lastID });
        });
});

// ============= BUYER REQUESTS =============
app.get('/api/buyer-requests', (req, res) => {
    db.all(`SELECT br.*, u.name as buyer_name, u.phone as buyer_phone 
            FROM buyer_requests br 
            JOIN users u ON br.user_id = u.id 
            WHERE br.status = 'active' 
            ORDER BY br.created_at DESC`,
        (err, rows) => {
            if (err) {
                console.error('Error fetching requests:', err);
                return res.json([]);
            }
            res.json(rows || []);
        });
});

app.post('/api/buyer-requests', (req, res) => {
    const { user_id, waste_type, quantity_needed, unit, budget, location, description } = req.body;
    
    if (!user_id || !waste_type || !quantity_needed) {
        return res.json({ success: false, error: 'Missing required fields' });
    }
    
    db.run(`INSERT INTO buyer_requests (user_id, waste_type, quantity_needed, unit, budget, location, description) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [user_id, waste_type, quantity_needed, unit, budget, location, description],
        function(err) {
            if (err) {
                console.error('Error creating request:', err);
                return res.json({ success: false, error: err.message });
            }
            res.json({ success: true, requestId: this.lastID });
        });
});

// ============= TRANSACTIONS (Commission) =============
app.post('/api/transactions', (req, res) => {
    const { listing_id, buyer_id, seller_id, quantity, total_price } = req.body;
    const commission = total_price * 0.10; // 10% platform commission
    
    db.run(`INSERT INTO transactions (listing_id, buyer_id, seller_id, quantity, total_price, commission) 
            VALUES (?, ?, ?, ?, ?, ?)`,
        [listing_id, buyer_id, seller_id, quantity, total_price, commission],
        function(err) {
            if (err) {
                console.error('Error creating transaction:', err);
                return res.json({ success: false, error: err.message });
            }
            
            // Update listing status
            db.run(`UPDATE listings SET status = 'sold' WHERE id = ?`, [listing_id]);
            
            res.json({ success: true, transactionId: this.lastID, commission: commission });
        });
});

app.get('/api/transactions/:userId', (req, res) => {
    const userId = req.params.userId;
    
    db.all(`SELECT t.*, l.waste_type, l.unit 
            FROM transactions t 
            JOIN listings l ON t.listing_id = l.id 
            WHERE t.seller_id = ? OR t.buyer_id = ?
            ORDER BY t.created_at DESC`,
        [userId, userId],
        (err, rows) => {
            if (err) {
                console.error('Error fetching transactions:', err);
                return res.json([]);
            }
            res.json(rows || []);
        });
});

// ============= DASHBOARD STATS =============
app.get('/api/dashboard/stats/:userId', (req, res) => {
    const userId = req.params.userId;
    
    db.get(`SELECT 
        (SELECT COUNT(*) FROM listings WHERE user_id = ?) as total_listings,
        (SELECT COUNT(*) FROM buyer_requests WHERE user_id = ?) as total_requests,
        (SELECT COUNT(*) FROM transactions WHERE seller_id = ? OR buyer_id = ?) as total_transactions,
        (SELECT COALESCE(SUM(commission), 0) FROM transactions WHERE seller_id = ? OR buyer_id = ?) as total_commission
    `, [userId, userId, userId, userId, userId, userId], (err, row) => {
        if (err) {
            console.error('Error fetching stats:', err);
            return res.json({ total_listings: 0, total_requests: 0, total_transactions: 0, total_commission: 0 });
        }
        res.json(row || { total_listings: 0, total_requests: 0, total_transactions: 0, total_commission: 0 });
    });
});

// ============= OWNER/ADMIN ENDPOINTS =============
app.get('/api/owner/all-transactions', (req, res) => {
    db.all(`SELECT t.*, 
            l.waste_type,
            seller.name as seller_name,
            buyer.name as buyer_name
            FROM transactions t 
            JOIN listings l ON t.listing_id = l.id 
            JOIN users seller ON t.seller_id = seller.id
            JOIN users buyer ON t.buyer_id = buyer.id
            ORDER BY t.created_at DESC`, 
        (err, rows) => {
            if (err) return res.json([]);
            res.json(rows || []);
        });
});

app.get('/api/owner/total-earnings', (req, res) => {
    db.get(`SELECT 
            COALESCE(SUM(commission), 0) as total_commission, 
            COUNT(*) as total_deals,
            COALESCE(SUM(total_price), 0) as total_volume
            FROM transactions`, 
        (err, row) => {
            res.json({ 
                total_earnings: row?.total_commission || 0, 
                total_deals: row?.total_deals || 0,
                total_volume: row?.total_volume || 0
            });
        });
});

// ============= FRONTEND ROUTE =============
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ============= START SERVER =============
app.listen(PORT, () => {
    console.log('========================================');
    console.log('🌾 AGRI-WASTE PLATFORM');
    console.log('✅ RUNNING on http://localhost:' + PORT);
    console.log('========================================');
    console.log('💰 Commission Rate: 10% on every deal');
    console.log('👑 Owner: owner@agriwaste.com / owner123');
    console.log('========================================');
});

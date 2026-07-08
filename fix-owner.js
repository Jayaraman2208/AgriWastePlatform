const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'data', 'agriwaste.db');
console.log('📁 Database path:', dbPath);

const db = new sqlite3.Database(dbPath);

async function fixOwnerAccount() {
    // Hash the password
    const hashedPassword = await bcrypt.hash('owner123', 10);
    
    // Check if owner exists
    db.get(`SELECT * FROM users WHERE email = 'owner@agriwaste.com'`, [], async (err, user) => {
        if (err) {
            console.error('Error:', err);
            return;
        }
        
        if (user) {
            // Update existing owner
            db.run(`UPDATE users 
                    SET password = ?, 
                        user_type = 'owner', 
                        phone = '9999999999', 
                        name = 'Platform Owner' 
                    WHERE email = 'owner@agriwaste.com'`, 
                [hashedPassword],
                function(err) {
                    if (err) {
                        console.error('Error updating owner:', err);
                    } else {
                        console.log('✅ Owner account UPDATED successfully!');
                    }
                    showOwnerInfo();
                }
            );
        } else {
            // Insert new owner
            db.run(`INSERT INTO users (name, email, password, phone, user_type) 
                    VALUES (?, ?, ?, ?, ?)`,
                ['Platform Owner', 'owner@agriwaste.com', hashedPassword, '9999999999', 'owner'],
                function(err) {
                    if (err) {
                        console.error('Error creating owner:', err);
                    } else {
                        console.log('✅ Owner account CREATED successfully!');
                    }
                    showOwnerInfo();
                }
            );
        }
    });
}

function showOwnerInfo() {
    console.log('\n========================================');
    console.log('👑 OWNER CREDENTIALS');
    console.log('========================================');
    console.log('📧 Email: owner@agriwaste.com');
    console.log('🔑 Password: owner123');
    console.log('========================================');
    
    // Verify
    db.get(`SELECT id, name, email, user_type, phone FROM users WHERE email = 'owner@agriwaste.com'`, [], (err, user) => {
        if (user) {
            console.log('\n✅ Verification Successful:');
            console.log(`   ID: ${user.id}`);
            console.log(`   Name: ${user.name}`);
            console.log(`   Email: ${user.email}`);
            console.log(`   Type: ${user.user_type}`);
            console.log(`   Phone: ${user.phone}`);
            console.log('\n👉 Owner account is ready to use!');
        } else {
            console.log('\n❌ Owner account not found. Please check database.');
        }
        console.log('========================================');
        db.close();
    });
}

fixOwnerAccount();

/**
 * Clear Database Script
 * Deletes all users and request records for a fresh start
 * NO CODE CHANGES - Just data clearing
 */

const mysql = require('mysql2');

const DB_HOST = 'localhost';
const DB_USER = 'root';
const DB_PASSWORD = 'deepu55';
const USER_DB = 'rakthdhan';
const REQUEST_DB = 'rakthdhan_requests';

console.log('🗑️  Starting database cleanup...\n');

// Connect to user database
const userDb = mysql.createConnection({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: USER_DB
});

// Connect to request database
const requestDb = mysql.createConnection({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: REQUEST_DB
});

userDb.connect((err) => {
    if (err) {
        console.error('❌ User database connection failed:', err.message);
        process.exit(1);
    }
    console.log('✅ Connected to user database (rakthdhan)');
});

requestDb.connect((err) => {
    if (err) {
        console.error('❌ Request database connection failed:', err.message);
        process.exit(1);
    }
    console.log('✅ Connected to request database (rakthdhan_requests)\n');
    startCleanup();
});

function startCleanup() {
    console.log('📋 Clearing data...\n');

    // Clear users table
    userDb.query('DELETE FROM users', (err, result) => {
        if (err) {
            console.error('❌ Error deleting users:', err.message);
        } else {
            console.log(`✅ Deleted ${result.affectedRows} user records`);
            
            // Show remaining count
            userDb.query('SELECT COUNT(*) as count FROM users', (err, rows) => {
                if (err) {
                    console.error('Error counting users:', err.message);
                } else {
                    console.log(`   Remaining users: ${rows[0].count}\n`);
                }
                clearRequests();
            });
        }
    });

    function clearRequests() {
        // Clear donations table first (has foreign key references)
        requestDb.query('DELETE FROM donations', (err, result) => {
            if (err) {
                console.error('❌ Error deleting donations:', err.message);
            } else {
                console.log(`✅ Deleted ${result.affectedRows} donation records`);
                
                requestDb.query('SELECT COUNT(*) as count FROM donations', (err, rows) => {
                    if (err) {
                        console.error('Error counting donations:', err.message);
                    } else {
                        console.log(`   Remaining donations: ${rows[0].count}\n`);
                    }
                    clearBloodRequests();
                });
            }
        });
    }

    function clearBloodRequests() {
        // Clear blood_requests table
        requestDb.query('DELETE FROM blood_requests', (err, result) => {
            if (err) {
                console.error('❌ Error deleting blood requests:', err.message);
            } else {
                console.log(`✅ Deleted ${result.affectedRows} blood request records`);
                
                requestDb.query('SELECT COUNT(*) as count FROM blood_requests', (err, rows) => {
                    if (err) {
                        console.error('Error counting blood requests:', err.message);
                    } else {
                        console.log(`   Remaining requests: ${rows[0].count}\n`);
                    }
                    finishCleanup();
                });
            }
        });
    }
}

function finishCleanup() {
    console.log('═══════════════════════════════════════════════════════');
    console.log('✨ DATABASE CLEARED SUCCESSFULLY! ✨');
    console.log('═══════════════════════════════════════════════════════');
    console.log('\n📊 Summary:');
    console.log('✅ All users deleted');
    console.log('✅ All blood requests deleted');
    console.log('✅ All donation records deleted');
    console.log('\n🆕 Website is now fresh and ready for testing!\n');
    
    userDb.end();
    requestDb.end();
    process.exit(0);
}

// Handle errors
userDb.on('error', (err) => {
    console.error('❌ User database error:', err.message);
    process.exit(1);
});

requestDb.on('error', (err) => {
    console.error('❌ Request database error:', err.message);
    process.exit(1);
});

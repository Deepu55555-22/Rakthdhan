const mysql = require('mysql2');

const userDb = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'deepu55',
    database: 'rakthdhan'
});

const requestDb = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'deepu55',
    database: 'rakthdhan_requests'
});

userDb.connect((err) => {
    if (err) {
        console.error('User DB connection error:', err);
        process.exit(1);
    }
    console.log('✅ Connected to rakthdhan database');
});

requestDb.connect((err) => {
    if (err) {
        console.error('Request DB connection error:', err);
        process.exit(1);
    }
    console.log('✅ Connected to rakthdhan_requests database');
});

// Delete all users
userDb.query('DELETE FROM users', (err) => {
    if (err) {
        console.error('Error deleting users:', err);
    } else {
        console.log('✅ Deleted all users from rakthdhan.users');
    }
});

// Delete all blood requests
requestDb.query('DELETE FROM blood_requests', (err) => {
    if (err) {
        console.error('Error deleting blood_requests:', err);
    } else {
        console.log('✅ Deleted all blood_requests from rakthdhan_requests.blood_requests');
    }
});

// Delete all donations
requestDb.query('DELETE FROM donations', (err) => {
    if (err) {
        console.error('Error deleting donations:', err);
    } else {
        console.log('✅ Deleted all donations from rakthdhan_requests.donations');
    }
    
    // After all deletes complete, close connections
    setTimeout(() => {
        console.log('\n✅ Database cleanup complete! Ready for fresh testing.');
        userDb.end();
        requestDb.end();
        process.exit(0);
    }, 500);
});

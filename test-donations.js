const mysql = require('mysql2');

const requestDb = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'deepu55',
    database: 'rakthdhan_requests'
});

requestDb.connect((err) => {
    if (err) {
        console.error('Database connection error:', err);
        process.exit(1);
    }
    console.log('Database connected');

    // Check if donations table exists
    requestDb.query(`SHOW TABLES LIKE 'donations'`, (err, tables) => {
        if (err) {
            console.error('Table check error:', err);
        } else {
            console.log('Donations table exists:', tables.length > 0);
        }

        // Count donations
        requestDb.query('SELECT COUNT(*) as count FROM donations', (err, results) => {
            if (err) {
                console.error('Count error:', err);
            } else {
                console.log('Total donations:', results[0].count);
            }

            // Get all donations with their details
            requestDb.query(`
                SELECT d.*, u.firstName, u.lastName
                FROM donations d
                LEFT JOIN rakthdhan.users u ON d.donorEmail = u.email
            `, (err, donations) => {
                if (err) {
                    console.error('Donations fetch error:', err);
                } else {
                    console.log('Donations data:', JSON.stringify(donations, null, 2));
                }

                // Get completed requests
                requestDb.query('SELECT id, patientName, status FROM blood_requests WHERE status = "completed"', (err, requests) => {
                    if (err) {
                        console.error('Requests fetch error:', err);
                    } else {
                        console.log('Completed requests:', JSON.stringify(requests, null, 2));
                    }

                    requestDb.end(() => {
                        console.log('Test complete');
                        process.exit(0);
                    });
                });
            });
        });
    });
});

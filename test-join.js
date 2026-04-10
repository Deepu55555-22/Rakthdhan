const mysql = require('mysql2');

const requestDb = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'deepu55',
    database: 'rakthdhan_requests'
});

requestDb.connect((err) => {
    if (err) {
        console.error('Connection error:', err);
        process.exit(1);
    }
    console.log('Connected');

    // Test cross-database JOIN
    const sql = `
        SELECT d.*, u.firstName, u.lastName 
        FROM donations d
        LEFT JOIN rakthdhan.users u ON d.donorEmail = u.email
        WHERE d.requestId = ?
    `;

    requestDb.query(sql, [2], (err, results) => {
        if (err) {
            console.error('Query error:', err);
        } else {
            console.log('Results:', JSON.stringify(results, null, 2));
        }
        requestDb.end();
    });
});

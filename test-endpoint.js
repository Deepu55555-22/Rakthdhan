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

    const status = 'completed';
    
    let sql = 'SELECT * FROM blood_requests';
    const params = [];
    
    if (status) {
        sql += ' WHERE status = ?';
        params.push(status);
    }

    sql += ' ORDER BY updatedAt DESC';

    console.log('SQL:', sql);
    console.log('Params:', params);

    requestDb.query(sql, params, (err, requests) => {
        if (err) {
            console.error('Query error:', err);
        } else {
            console.log(`Found ${requests.length} requests with status="${status}"`);
            
            Promise.all(
                requests.map(request => {
                    return new Promise((resolve) => {
                        const donationSql = `
                            SELECT d.*, u.firstName, u.lastName 
                            FROM donations d
                            LEFT JOIN rakthdhan.users u ON d.donorEmail = u.email
                            WHERE d.requestId = ?
                        `;
                        
                        requestDb.query(donationSql, [request.id], (err, donations) => {
                            if (err) {
                                console.error(`Error: ${err}`);
                                request.donations = [];
                            } else {
                                console.log(`Request ${request.id}: ${donations ? donations.length : 0} donations`);
                                request.donations = donations.map(d => ({
                                    donorName: d.firstName && d.lastName ? `${d.firstName} ${d.lastName}` : (d.donorEmail || 'Unknown'),
                                    donorEmail: d.donorEmail,
                                    unitsDonated: d.unitsDonated,
                                    donationDate: d.donationDate
                                }));
                            }
                            resolve(request);
                        });
                    });
                })
            ).then(enrichedRequests => {
                console.log('\nFinal result:');
                console.log(JSON.stringify(enrichedRequests, null, 2));
                requestDb.end();
            });
        }
    });
});

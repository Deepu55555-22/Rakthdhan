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
    console.log('Creating test blood request...');

    const now = new Date();
    const sql = `
        INSERT INTO blood_requests 
        (requesterName, patientName, bloodGroup, unitsNeeded, hospital, address, state, city, location, urgency, medicalCondition, phone, email, status, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        'John Smith',                                    // requesterName
        'Patient Name',                                  // patientName
        'O+',                                           // bloodGroup
        5,                                              // unitsNeeded
        'City Hospital',                                // hospital
        '123 Hospital Road',                            // address
        'Maharashtra',                                  // state
        'Pune',                                         // city
        'Pune, Maharashtra',                            // location
        'high',                                         // urgency
        'Emergency surgery needed',                     // medicalCondition
        '+919876543210',                               // phone
        'patient@example.com',                          // email
        'pending',                                      // status
        now,                                            // createdAt
        now                                             // updatedAt
    ];

    requestDb.query(sql, values, (err, result) => {
        if (err) {
            console.error('Error creating request:', err);
        } else {
            console.log('✅ Created test blood request with ID:', result.insertId);
        }
        requestDb.end();
    });
});

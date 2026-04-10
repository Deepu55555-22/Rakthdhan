// ====================================================
// BACKEND API ENDPOINTS FOR DONATION TRACKING
// Add these to your server.js file
// ====================================================

// 1. GET /requests?status=completed - Get completed requests with donor info
app.get('/requests', (req, res) => {
    const { status } = req.query;

    let query = `
        SELECT br.*,
               GROUP_CONCAT(
                   JSON_OBJECT(
                       'donorEmail', d.donorEmail,
                       'donorName', CONCAT(u.firstName, ' ', u.lastName),
                       'unitsDonated', d.unitsDonated,
                       'donationDate', d.donationDate
                   )
               ) as donations
        FROM blood_requests br
        LEFT JOIN donations d ON br.id = d.requestId
        LEFT JOIN users u ON d.donorEmail = u.email
    `;

    const params = [];
    if (status) {
        query += ' WHERE br.status = ?';
        params.push(status);
    }

    query += ' GROUP BY br.id ORDER BY br.updatedAt DESC';

    db.query(query, params, (err, results) => {
        if (err) {
            console.error('Error fetching requests:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        // Parse the donations JSON for each request
        const requests = results.map(row => ({
            ...row,
            donations: row.donations ? row.donations.split(',').map(d => JSON.parse(d)) : []
        }));

        res.json(requests);
    });
});

// 2. GET /request/:id - Get single request details
app.get('/request/:id', (req, res) => {
    const requestId = req.params.id;

    const query = 'SELECT * FROM blood_requests WHERE id = ?';
    db.query(query, [requestId], (err, results) => {
        if (err) {
            console.error('Error fetching request:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }

        res.json({ success: true, request: results[0] });
    });
});

// 3. POST /donations - Record a new donation
app.post('/donations', (req, res) => {
    const { requestId, donorEmail, unitsDonated, donationDate } = req.body;

    if (!requestId || !donorEmail || !unitsDonated || !donationDate) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const query = `
        INSERT INTO donations (requestId, donorEmail, unitsDonated, donationDate)
        VALUES (?, ?, ?, ?)
    `;

    db.query(query, [requestId, donorEmail, unitsDonated, donationDate], (err, result) => {
        if (err) {
            console.error('Error recording donation:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        // Update request status to assigned
        const updateQuery = 'UPDATE blood_requests SET status = "assigned" WHERE id = ?';
        db.query(updateQuery, [requestId], (updateErr) => {
            if (updateErr) {
                console.error('Error updating request status:', updateErr);
            }
        });

        res.json({ success: true, donationId: result.insertId });
    });
});

// 4. PUT /users/:email/donation - Update user's donation history
app.put('/users/:email/donation', (req, res) => {
    const email = req.params.email;
    const { lastDonation, totalDonations } = req.body;

    // First get current donation count
    const selectQuery = 'SELECT totalDonations FROM users WHERE email = ?';
    db.query(selectQuery, [email], (err, results) => {
        if (err) {
            console.error('Error fetching user:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const currentTotal = results[0].totalDonations || 0;
        const newTotal = currentTotal + (totalDonations || 1);

        const updateQuery = 'UPDATE users SET lastDonation = ?, totalDonations = ? WHERE email = ?';
        db.query(updateQuery, [lastDonation, newTotal, email], (updateErr) => {
            if (updateErr) {
                console.error('Error updating user donation:', updateErr);
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            res.json({ success: true, message: 'Donation history updated' });
        });
    });
});

// 5. PUT /request/:id/status - Update request status (existing endpoint, ensure it exists)
app.put('/request/:id/status', (req, res) => {
    const requestId = req.params.id;
    const { status } = req.body;

    if (!status) {
        return res.status(400).json({ success: false, message: 'Status is required' });
    }

    const query = 'UPDATE blood_requests SET status = ? WHERE id = ?';
    db.query(query, [status, requestId], (err, result) => {
        if (err) {
            console.error('Error updating request status:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }

        res.json({ success: true, message: 'Request status updated' });
    });
});

// ====================================================
// DONATION ELIGIBILITY CHECK ENDPOINT
// ====================================================

// GET /users/eligible/:bloodType - Get eligible donors for a blood type
app.get('/users/eligible/:bloodType', (req, res) => {
    const bloodType = req.params.bloodType;

    const query = `
        SELECT *,
               CASE
                   WHEN lastDonation IS NULL THEN 999
                   ELSE DATEDIFF(CURDATE(), lastDonation)
               END as daysSinceLastDonation
        FROM users
        WHERE blood = ?
        AND (lastDonation IS NULL OR DATEDIFF(CURDATE(), lastDonation) >= 56)
        ORDER BY daysSinceLastDonation DESC
    `;

    db.query(query, [bloodType], (err, results) => {
        if (err) {
            console.error('Error fetching eligible donors:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        res.json(results);
    });
});
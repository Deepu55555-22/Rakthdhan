/**
 * SIMPLIFIED REGISTRATION ROUTE
 * Matches frontend form: firstName, lastName, email, phone, blood, state, city, password
 * No password hashing, no dateOfBirth/age
 * Direct SQL INSERT with proper error handling
 */

const express = require('express');
const db = require('./db'); // your MySQL connection pool

const router = express.Router();

/**
 * POST /register
 * Register a new blood donor
 */
router.post('/register', (req, res) => {
    console.log('\n=== REGISTRATION REQUEST ===');
    console.log('Timestamp:', new Date().toISOString());
    console.log('Raw req.body:', JSON.stringify(req.body, null, 2));

    const {
        firstName,
        lastName,
        email,
        phone,
        blood,
        state,
        city,
        password
    } = req.body;

    // ===== VALIDATION =====
    console.log('Step 1: Validating required fields...');
    const missingFields = [];

    if (!firstName || firstName.trim() === '') missingFields.push('firstName');
    if (!lastName || lastName.trim() === '') missingFields.push('lastName');
    if (!email || email.trim() === '') missingFields.push('email');
    if (!phone || phone.trim() === '') missingFields.push('phone');
    if (!blood || blood.trim() === '') missingFields.push('blood');
    if (!state || state.trim() === '') missingFields.push('state');
    if (!city || city.trim() === '') missingFields.push('city');
    if (!password || password.trim() === '') missingFields.push('password');

    if (missingFields.length > 0) {
        console.warn('❌ Missing fields:', missingFields);
        return res.status(400).json({
            success: false,
            message: `Missing required fields: ${missingFields.join(', ')}`
        });
    }

    console.log('✓ All required fields present');

    // ===== INSERT INTO DATABASE =====
    console.log('Step 2: Preparing SQL INSERT query...');
    const insertSql = `
        INSERT INTO users
        (firstName, lastName, email, phone, blood, state, city, password)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        firstName,
        lastName,
        email,
        phone,
        blood,
        state,
        city,
        password
    ];

    console.log('SQL Query:', insertSql);
    console.log('Values to insert:', JSON.stringify(values, null, 2));

    console.log('Step 3: Executing INSERT query...');
    db.query(insertSql, values, (err, result) => {
        if (err) {
            console.error('❌ SQL INSERT ERROR:', err);
            console.error('Error Code:', err.code);
            console.error('Error Message:', err.message);
            console.error('SQL State:', err.sqlState);

            // Handle specific SQL errors
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({
                    success: false,
                    message: 'Email or phone already exists. Please use different credentials.'
                });
            }

            if (err.code === 'ER_BAD_FIELD_ERROR') {
                return res.status(500).json({
                    success: false,
                    message: 'Database column mismatch: ' + err.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Error storing data: ' + err.message
            });
        }

        // ===== SUCCESS: DATA INSERTED =====
        console.log('✓ User registered successfully');
        console.log('Insert ID:', result.insertId);
        console.log('Affected rows:', result.affectedRows);
        console.log('=== REGISTRATION COMPLETE ===\n');

        res.status(200).json({
            success: true,
            message: 'Registration successful! Please login.',
            userId: result.insertId
        });
    });
});

module.exports = router;

/**
 * ===== DATABASE TABLE STRUCTURE (REQUIRED) =====
 * 
 * CREATE TABLE users (
 *   id INT PRIMARY KEY AUTO_INCREMENT,
 *   firstName VARCHAR(100) NOT NULL,
 *   lastName VARCHAR(100) NOT NULL,
 *   email VARCHAR(255) NOT NULL UNIQUE,
 *   phone VARCHAR(20) NOT NULL UNIQUE,
 *   blood VARCHAR(5) NOT NULL,
 *   state VARCHAR(100) NOT NULL,
 *   city VARCHAR(100) NOT NULL,
 *   password VARCHAR(255) NOT NULL
 * );
 * 
 * ===== INTEGRATION INSTRUCTIONS =====
 * 
 * 1. In your main server.js:
 *    const registerRoute = require('./routes/register');
 *    app.use(registerRoute);
 * 
 * 2. Ensure middleware is set:
 *    app.use(express.json());
 *    app.use(express.urlencoded({ extended: true }));
 * 
 * 3. Test with frontend registration form
 */

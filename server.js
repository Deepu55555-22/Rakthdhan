console.log('Server file loaded');

const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DB_HOST = 'localhost';
const DB_USER = 'root';
const DB_PASSWORD = 'deepu55';
const USER_DB = 'rakthdhan';
const REQUEST_DB = 'rakthdhan_requests';

function mapStateToCountry(state) {
    const stateToCountry = {
        'Andhra Pradesh': 'India',
        'Arunachal Pradesh': 'India',
        'Assam': 'India',
        'Bihar': 'India',
        'Chhattisgarh': 'India',
        'Goa': 'India',
        'Gujarat': 'India',
        'Haryana': 'India',
        'Himachal Pradesh': 'India',
        'Jharkhand': 'India',
        'Karnataka': 'India',
        'Kerala': 'India',
        'Madhya Pradesh': 'India',
        'Maharashtra': 'India',
        'Manipur': 'India',
        'Meghalaya': 'India',
        'Mizoram': 'India',
        'Nagaland': 'India',
        'Odisha': 'India',
        'Punjab': 'India',
        'Rajasthan': 'India',
        'Sikkim': 'India',
        'Tamil Nadu': 'India',
        'Telangana': 'India',
        'Tripura': 'India',
        'Uttar Pradesh': 'India',
        'Uttarakhand': 'India',
        'West Bengal': 'India',
        'Delhi': 'India',
        'Jammu and Kashmir': 'India',
        'Ladakh': 'India',
        'Puducherry': 'India',
        'Chandigarh': 'India',
        'Andaman and Nicobar Islands': 'India',
        'Dadra and Nagar Haveli and Daman and Diu': 'India',
        'Lakshadweep': 'India'
    };
    return stateToCountry[state] || 'India';
}

let db;
let requestDb;

// Email configuration - Initialize lazily
let emailTransporter = null;

function loadEmailConfig() {
    try {
        const configPath = path.join(__dirname, 'email-config.json');
        if (fs.existsSync(configPath)) {
            return JSON.parse(fs.readFileSync(configPath, 'utf8'));
        }
    } catch (err) {
        console.warn('Could not load email-config.json:', err.message);
    }
    
    // Fallback to environment variables or defaults
    return {
        email_provider: process.env.EMAIL_PROVIDER || 'gmail',
        gmail: {
            user: process.env.GMAIL_USER || 'Rakthdhanhelpdesk@gmail.com',
            app_password: process.env.GMAIL_APP_PASSWORD || 'your_16_character_app_password_here'
        }
    };
}

function getEmailTransporter() {
    if (!emailTransporter) {
        const config = loadEmailConfig();
        
        if (config.email_provider === 'mailtrap' && config.mailtrap) {
            console.log('Using Mailtrap for email...');
            emailTransporter = nodemailer.createTransport({
                host: "smtp.mailtrap.io",
                port: 465,
                auth: {
                    user: config.mailtrap.user,
                    pass: config.mailtrap.password
                }
            });
        } else {
            console.log('Using Gmail for email...');
            emailTransporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: config.gmail.user,
                    pass: config.gmail.app_password
                }
            });
        }
    }
    return emailTransporter;
}

// Store reset tokens temporarily (in production, use Redis or database)
const resetTokens = new Map();

const masterConnection = mysql.createConnection({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true
});

masterConnection.connect((err) => {
    if (err) {
        console.error('MySQL master connection failed:', err);
        process.exit(1);
    }

    const createDatabases = `CREATE DATABASE IF NOT EXISTS ${USER_DB}; CREATE DATABASE IF NOT EXISTS ${REQUEST_DB};`;
    masterConnection.query(createDatabases, (createErr) => {
        if (createErr) {
            console.error('Failed to create databases:', createErr);
            process.exit(1);
        }

        masterConnection.end();
        initializeDatabaseConnections();
    });
});

function initializeDatabaseConnections() {
    db = mysql.createConnection({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        database: USER_DB,
        multipleStatements: true
    });

    requestDb = mysql.createConnection({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        database: REQUEST_DB,
        multipleStatements: true
    });

    db.connect((err) => {
        if (err) {
            console.error('User database connection failed:', err);
            return;
        }
        console.log('User database connected ✅');
        createUsersTable();
    });

    requestDb.connect((err) => {
        if (err) {
            console.error('Request database connection failed:', err);
            return;
        }
        console.log('Request database connected ✅');
        createRequestsTable();
        createDonationsTable();
    });
}

function createUsersTable() {
    const sql = `CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        firstName VARCHAR(100),
        lastName VARCHAR(100),
        email VARCHAR(255) UNIQUE,
        phone VARCHAR(50),
        dateOfBirth DATE,
        age INT,
        blood VARCHAR(10),
        state VARCHAR(100),
        city VARCHAR(100),
        password VARCHAR(255),
        totalDonations INT DEFAULT 0,
        lastDonation DATETIME NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`;

    db.query(sql, (err) => {
        if (err) {
            console.error('Failed to create users table:', err);
            return;
        }

        db.query("SHOW COLUMNS FROM users LIKE 'totalDonations'", (colErr, colResult) => {
            if (colErr) {
                console.error('Failed to check totalDonations column:', colErr);
                return;
            }
            if (colResult.length === 0) {
                db.query('ALTER TABLE users ADD COLUMN totalDonations INT DEFAULT 0', (alterErr) => {
                    if (alterErr) {
                        console.error('Failed to add totalDonations column:', alterErr);
                    }
                });
            }
        });

        db.query("SHOW COLUMNS FROM users LIKE 'lastDonation'", (colErr2, colResult2) => {
            if (colErr2) {
                console.error('Failed to check lastDonation column:', colErr2);
                return;
            }
            if (colResult2.length === 0) {
                db.query('ALTER TABLE users ADD COLUMN lastDonation DATETIME NULL', (alterErr2) => {
                    if (alterErr2) {
                        console.error('Failed to add lastDonation column:', alterErr2);
                    }
                });
            }
        });
    });
}

function createRequestsTable() {
    const sql = `CREATE TABLE IF NOT EXISTS blood_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        requesterName VARCHAR(255),
        patientName VARCHAR(255),
        bloodGroup VARCHAR(10),
        unitsNeeded INT,
        hospital VARCHAR(255),
        address TEXT,
        state VARCHAR(100),
        city VARCHAR(100),
        location VARCHAR(255),
        urgency VARCHAR(50),
        medicalCondition TEXT,
        phone VARCHAR(100),
        userPhone VARCHAR(100),
        email VARCHAR(255),
        status VARCHAR(50) DEFAULT 'pending',
        approvedBy VARCHAR(255),
        approvedAt DATETIME NULL,
        rejectedBy VARCHAR(255),
        rejectionReason TEXT,
        rejectedAt DATETIME NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`;

    requestDb.query(sql, (err) => {
        if (err) {
            console.error('Failed to create blood_requests table:', err);
        }

        requestDb.query("SHOW COLUMNS FROM blood_requests LIKE 'userPhone'", (colErr, colResult) => {
            if (colErr) {
                console.error('Failed to inspect blood_requests columns:', colErr);
                return;
            }
            if (colResult.length === 0) {
                requestDb.query('ALTER TABLE blood_requests ADD COLUMN userPhone VARCHAR(100) AFTER phone', (alterErr) => {
                    if (alterErr) {
                        console.error('Failed to add userPhone column to blood_requests:', alterErr);
                    } else {
                        console.log('✅ Added missing userPhone column to blood_requests');
                    }
                });
            }
        });
    });
}

// Create donations table for tracking donor assignments
function createDonationsTable() {
    const sql = `CREATE TABLE IF NOT EXISTS donations (
        id INT PRIMARY KEY AUTO_INCREMENT,
        requestId INT NOT NULL,
        donorEmail VARCHAR(255) NOT NULL,
        unitsDonated INT NOT NULL,
        donationDate DATETIME NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_donation (requestId, donorEmail),
        INDEX idx_requestId (requestId),
        INDEX idx_donorEmail (donorEmail)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`;

    requestDb.query(sql, (err) => {
        if (err) {
            console.error('Failed to create donations table:', err);
        } else {
            console.log('Donations table ready ✅');
        }
    });
}

function normalizeEmail(email) {
    return email ? email.trim().toLowerCase() : '';
}

function normalizePhoneNumber(phone) {
    const raw = String(phone || '').trim();
    if (!raw) return '';
    const digits = raw.replace(/\D/g, '');

    if (digits.length === 10) {
        return `+91${digits}`;
    }
    if (digits.length === 11 && digits.startsWith('0')) {
        return `+91${digits.slice(1)}`;
    }
    if (digits.length === 12 && digits.startsWith('91')) {
        return `+${digits}`;
    }
    if (raw.startsWith('+')) {
        return raw;
    }
    return raw;
}

function mapRequestForClient(row) {
    return {
        id: row.id,
        requesterName: row.requesterName,
        patientName: row.patientName,
        blood_type: row.bloodGroup,
        quantity: row.unitsNeeded,
        hospital: row.hospital,
        address: row.address,
        state: row.state,
        city: row.city,
        location: row.location,
        urgency: row.urgency,
        reason: row.medicalCondition,
        phone: normalizePhoneNumber(row.phone),
        userPhone: normalizePhoneNumber(row.userPhone),
        email: row.email,
        status: row.status,
        created_at: row.createdAt,
        updated_at: row.updatedAt
    };
}

function mapRequestForAdmin(row) {
    return {
        id: row.id,
        requesterName: row.requesterName,
        patientName: row.patientName,
        bloodGroup: row.bloodGroup,
        unitsNeeded: row.unitsNeeded,
        hospital: row.hospital,
        address: row.address,
        state: row.state,
        city: row.city,
        location: row.location,
        urgency: row.urgency,
        medicalCondition: row.medicalCondition,
        phone: row.phone,
        userPhone: row.userPhone,
        email: row.email,
        status: row.status,
        approvedBy: row.approvedBy,
        approvedAt: row.approvedAt,
        rejectedBy: row.rejectedBy,
        rejectionReason: row.rejectionReason,
        rejectedAt: row.rejectedAt,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
    };
}

// REGISTER
app.post('/register', async (req, res) => {
    const { firstName, lastName, email, phone, dateOfBirth, age, blood, state, city, password } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    try {
        const checkSql = 'SELECT id FROM users WHERE email = ?';
        db.query(checkSql, [normalizedEmail], async (checkErr, checkResult) => {
            if (checkErr) {
                console.error('Email check error:', checkErr);
                return res.status(500).json({ success: false, message: 'Database error during registration' });
            }

            if (checkResult.length > 0) {
                return res.status(400).json({ success: false, message: 'You are already registered as a donor with this email.' });
            }

            const hashedPassword = await bcrypt.hash(password, 10);
            const insertSql = `INSERT INTO users 
                (firstName, lastName, email, phone, dateOfBirth, age, blood, state, city, password) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

            db.query(insertSql, [firstName, lastName, normalizedEmail, phone, dateOfBirth, age, blood, state, city, hashedPassword], (err) => {
                if (err) {
                    console.error('Register error:', err);
                    return res.status(500).json({ success: false, message: err.message || 'Database insertion failed' });
                }
                res.json({ success: true });
            });
        });
    } catch (err) {
        console.error('Register exception:', err);
        res.status(500).json({ success: false, message: err.message || 'Registration failed' });
    }
});

// LOGIN
app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);

    try {
        const sql = 'SELECT * FROM users WHERE email = ? ORDER BY id DESC LIMIT 1';
        db.query(sql, [normalizedEmail], async (err, result) => {
            if (err) {
                console.error('Login query error:', err);
                return res.json({ success: false, message: 'Database error' });
            }

            if (result.length === 0) {
                return res.json({ success: false, message: 'Invalid email or password' });
            }

            const user = result[0];
            let isPasswordValid = await bcrypt.compare(password, user.password);

            if (!isPasswordValid && password === user.password) {
                isPasswordValid = true;
                const newHash = await bcrypt.hash(password, 10);
                db.query('UPDATE users SET password = ? WHERE id = ?', [newHash, user.id], (updateErr) => {
                    if (updateErr) {
                        console.error('Failed to re-hash legacy password for user:', updateErr);
                    }
                });
            }

            if (!isPasswordValid) {
                return res.json({ success: false, message: 'Invalid email or password' });
            }

            const { password: _, ...userData } = user;
            res.json({ success: true, user: userData });
        });
    } catch (err) {
        console.error('Login exception:', err);
        res.status(500).json({ success: false, message: 'Login failed' });
    }
});

// RESET PASSWORD
app.post('/reset-password', async (req, res) => {
    const { email, oldPassword, newPassword } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !oldPassword || !newPassword) {
        return res.status(400).json({ success: false, message: 'Email, old password, and new password are required.' });
    }

    if (oldPassword === newPassword) {
        return res.status(400).json({ success: false, message: 'New password must be different from old password.' });
    }

    try {
        const sql = 'SELECT id, password FROM users WHERE email = ?';
        db.query(sql, [normalizedEmail], async (err, result) => {
            if (err) {
                console.error('Password reset query error:', err);
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            if (result.length === 0) {
                return res.status(400).json({ success: false, message: 'User not found' });
            }

            const user = result[0];
            const isOldPasswordValid = await bcrypt.compare(oldPassword, user.password);

            if (!isOldPasswordValid) {
                return res.status(400).json({ success: false, message: 'Old password is incorrect' });
            }

            const hashedNewPassword = await bcrypt.hash(newPassword, 10);
            const updateSql = 'UPDATE users SET password = ? WHERE id = ?';

            db.query(updateSql, [hashedNewPassword, user.id], (updateErr) => {
                if (updateErr) {
                    console.error('Password update error:', updateErr);
                    return res.status(500).json({ success: false, message: 'Failed to update password' });
                }
                res.json({ success: true, message: 'Password reset successfully' });
            });
        });
    } catch (err) {
        console.error('Password reset exception:', err);
        res.status(500).json({ success: false, message: 'Password reset failed' });
    }
});

// FORGOT PASSWORD - Send reset link via email
app.post('/forgot-password', async (req, res) => {
    const { email } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
        return res.status(400).json({ success: false, message: 'Email is required.' });
    }

    try {
        const sql = 'SELECT id, firstName FROM users WHERE email = ?';
        db.query(sql, [normalizedEmail], async (err, result) => {
            if (err) {
                console.error('Forgot password query error:', err);
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            if (result.length === 0) {
                // Don't reveal if email exists for security
                return res.json({ success: true, message: 'If the email exists, a reset link has been sent.' });
            }

            const user = result[0];

            // Generate secure reset token
            const resetToken = crypto.randomBytes(32).toString('hex');
            const tokenExpiry = Date.now() + (15 * 60 * 1000); // 15 minutes

            // Store token temporarily
            resetTokens.set(resetToken, {
                userId: user.id,
                email: normalizedEmail,
                expiry: tokenExpiry
            });

            // Send reset email
            const resetLink = `http://localhost:3000/reset-password.html?token=${resetToken}`;

            const mailOptions = {
                from: 'Rakthdhanhelpdesk@gmail.com',
                to: normalizedEmail,
                subject: 'Rakthdhan - Password Reset Request',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #c41e3a;">🔒 Password Reset Request</h2>
                        <p>Hello ${user.firstName},</p>
                        <p>You requested a password reset for your Rakthdhan account.</p>
                        <p>Click the button below to reset your password:</p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${resetLink}" style="background-color: #c41e3a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
                        </div>
                        <p><strong>This link will expire in 15 minutes.</strong></p>
                        <p>If you didn't request this reset, please ignore this email.</p>
                        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                        <p style="color: #666; font-size: 12px;">
                            Rakthdhan Blood Donation Platform<br>
                            For support: Rakthdhanhelpdesk@gmail.com
                        </p>
                    </div>
                `
            };

            try {
                const transporter = getEmailTransporter();
                console.log(`Attempting to send password reset email to: ${normalizedEmail}`);
                
                await transporter.sendMail(mailOptions);
                console.log(`✅ Password reset email sent successfully to: ${normalizedEmail}`);
                res.json({ success: true, message: 'If the email exists, a reset link has been sent.' });
            } catch (emailError) {
                console.error('❌ Email send error:', emailError.message);
                console.error('Full error:', emailError);
                
                // Check if it's a credential issue
                if (emailError.message.includes('Invalid login') || emailError.message.includes('authentication failed')) {
                    console.error('EMAIL CONFIGURATION ISSUE: Invalid email credentials. Please check:');
                    console.error('1. Gmail app password is correct (16 characters)');
                    console.error('2. 2-Factor Authentication is enabled on your Gmail account');
                    console.error('3. Or use Mailtrap for testing (see EMAIL_SETUP.md)');
                }
                
                // Still return success for security (don't reveal if email exists)
                res.json({ success: true, message: 'If the email exists, a reset link has been sent.' });
            }
        });
    } catch (err) {
        console.error('Forgot password exception:', err);
        res.status(500).json({ success: false, message: 'Password reset request failed' });
    }
});

// RESET PASSWORD WITH TOKEN
app.post('/reset-password-token', async (req, res) => {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
        return res.status(400).json({ success: false, message: 'Token and new password are required.' });
    }

    if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const tokenData = resetTokens.get(token);

    if (!tokenData) {
        return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }

    if (Date.now() > tokenData.expiry) {
        resetTokens.delete(token);
        return res.status(400).json({ success: false, message: 'Reset token has expired.' });
    }

    try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        const updateSql = 'UPDATE users SET password = ? WHERE id = ?';

        db.query(updateSql, [hashedPassword, tokenData.userId], (updateErr) => {
            if (updateErr) {
                console.error('Token password update error:', updateErr);
                return res.status(500).json({ success: false, message: 'Failed to update password' });
            }

            // Remove used token
            resetTokens.delete(token);

            res.json({ success: true, message: 'Password reset successfully' });
        });
    } catch (err) {
        console.error('Token reset exception:', err);
        res.status(500).json({ success: false, message: 'Password reset failed' });
    }
});

// GET USER BY EMAIL
app.get('/user/:email', (req, res) => {
    const email = normalizeEmail(req.params.email);

    const userFields = `id, firstName, lastName, email, phone, dateOfBirth, age, blood, state, city, totalDonations, lastDonation, createdAt, updatedAt`;
    db.query(`SELECT ${userFields} FROM users WHERE email = ?`, [email], (err, result) => {
        if (err) {
            console.error('User fetch error:', err);
            return res.json({ error: 'Database error' });
        }
        if (result.length > 0) {
            const user = result[0];
            user.phone = normalizePhoneNumber(user.phone);
            res.json(user);
        } else {
            res.json({ error: 'User not found' });
        }
    });
});

// GET ALL DONORS
app.get('/users', (req, res) => {
    db.query('SELECT id, firstName, lastName, email, phone, blood, state, city, dateOfBirth, age, createdAt FROM users ORDER BY createdAt DESC', (err, result) => {
        if (err) {
            console.error('Users list error:', err);
            return res.status(500).json({ success: false, message: 'Unable to fetch users' });
        }
        res.json({ success: true, users: result });
    });
});

// CREATE BLOOD REQUESTS
app.post('/blood-requests', (req, res) => {
    const { requesterName, patientName, bloodGroup, unitsNeeded, hospital, address, state, city, location, urgency, medicalCondition, phone, userPhone, email, status, createdAt } = req.body;

    const formatMySQLDateTime = (value) => {
        if (!value) return new Date();
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return new Date();
        return date.toISOString().slice(0, 19).replace('T', ' ');
    };

    const createdAtValue = formatMySQLDateTime(createdAt);

    const sql = `INSERT INTO blood_requests 
        (requesterName, patientName, bloodGroup, unitsNeeded, hospital, address, state, city, location, urgency, medicalCondition, phone, userPhone, email, status, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const normalizedPhone = normalizePhoneNumber(phone);
    const normalizedUserPhone = normalizePhoneNumber(userPhone);

    requestDb.query(sql, [requesterName, patientName, bloodGroup, unitsNeeded, hospital, address, state, city, location, urgency, medicalCondition, normalizedPhone, normalizedUserPhone, email, status || 'pending', createdAtValue], (err) => {
        if (err) {
            console.error('Create blood request error:', err);
            return res.status(500).json({ success: false, message: 'Failed to save request' });
        }
        res.json({ success: true });
    });
});

// CREATE REQUEST FROM USER PAGE
app.post('/request', (req, res) => {
    const { email, blood_type, quantity, state, city, hospital, urgency, reason } = req.body;
    const normalizedEmail = normalizeEmail(email);

    db.query('SELECT firstName, lastName, phone FROM users WHERE email = ?', [normalizedEmail], (err, userResult) => {
        if (err) {
            console.error('Request user lookup error:', err);
            return res.json({ success: false, message: 'User lookup failed' });
        }

        if (userResult.length === 0) {
            return res.json({ success: false, message: 'User not found' });
        }

        const user = userResult[0];
        const requesterName = `${user.firstName} ${user.lastName}`.trim();
        const patientName = requesterName;

        const sql = `INSERT INTO blood_requests 
            (requesterName, patientName, bloodGroup, unitsNeeded, hospital, address, state, city, location, urgency, medicalCondition, phone, email, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        requestDb.query(sql, [requesterName, patientName, blood_type, quantity, hospital, '', state, city, '', urgency, reason, user.phone, normalizedEmail, 'pending'], (err) => {
            if (err) {
                console.error('Create request error:', err);
                return res.json({ success: false, message: 'Failed to submit request' });
            }

            // Send notification email to admin
            try {
                const transporter = getEmailTransporter();
                const adminEmail = 'admin@rakthdhan.com'; // Can be customized from config
                
                const mailOptions = {
                    from: 'Rakthdhanhelpdesk@gmail.com',
                    to: adminEmail,
                    subject: `🚨 New Blood Request - ${blood_type} Needed (${urgency.toUpperCase()})`,
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <h2 style="color: #c41e3a;">🆘 New Blood Request Submitted</h2>
                            <p>A new blood request has been submitted and needs your review.</p>
                            
                            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                                <h3 style="margin-top: 0;">Request Details:</h3>
                                <table style="width: 100%; border-collapse: collapse;">
                                    <tr style="background: #e8e8e8;">
                                        <td style="padding: 10px; font-weight: bold;">Blood Type:</td>
                                        <td style="padding: 10px; color: #c41e3a; font-weight: bold; font-size: 1.2em;">${blood_type}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 10px; font-weight: bold;">Units Needed:</td>
                                        <td style="padding: 10px;">${quantity}</td>
                                    </tr>
                                    <tr style="background: #f9f9f9;">
                                        <td style="padding: 10px; font-weight: bold;">Urgency:</td>
                                        <td style="padding: 10px; color: ${urgency === 'critical' ? '#dc3545' : '#ffc107'}; font-weight: bold;">${urgency.toUpperCase()}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 10px; font-weight: bold;">Requester:</td>
                                        <td style="padding: 10px;">${requesterName}</td>
                                    </tr>
                                    <tr style="background: #f9f9f9;">
                                        <td style="padding: 10px; font-weight: bold;">Hospital:</td>
                                        <td style="padding: 10px;">${hospital}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 10px; font-weight: bold;">Location:</td>
                                        <td style="padding: 10px;">${city}, ${state}</td>
                                    </tr>
                                    <tr style="background: #f9f9f9;">
                                        <td style="padding: 10px; font-weight: bold;">Contact Phone:</td>
                                        <td style="padding: 10px;">${user.phone}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 10px; font-weight: bold;">Email:</td>
                                        <td style="padding: 10px;">${normalizedEmail}</td>
                                    </tr>
                                    <tr style="background: #f9f9f9;">
                                        <td style="padding: 10px; font-weight: bold;">Reason:</td>
                                        <td style="padding: 10px;">${reason}</td>
                                    </tr>
                                </table>
                            </div>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="http://localhost:3000/admin-dashboard.html" style="background-color: #c41e3a; color: white; padding: 14px 28px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Review in Admin Dashboard</a>
                            </div>
                            
                            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                            <p style="color: #666; font-size: 12px; text-align: center;">
                                This is an automated notification from Rakthdhan Blood Donation Platform
                            </p>
                        </div>
                    `
                };

                transporter.sendMail(mailOptions, (err, info) => {
                    if (err) {
                        console.error('Failed to send admin notification email:', err.message);
                        // Don't fail the request submission, just log the error
                    } else {
                        console.log(`✅ Admin notification email sent for blood request: ${blood_type}`);
                    }
                });
            } catch (emailErr) {
                console.error('Error setting up admin email notification:', emailErr.message);
                // Don't fail the request submission if email fails
            }

            res.json({ success: true });
        });
    });
});

// TEST ENDPOINT TO VERIFY SERVER CODE
app.get('/test-donations', (req, res) => {
    res.json({ success: true, message: 'Server is running with donations support' });
});

// GET USER REQUESTS FOR DASHBOARD
app.get('/requests/:email', (req, res) => {
    const email = normalizeEmail(req.params.email);
    const sql = 'SELECT * FROM blood_requests WHERE email = ? ORDER BY createdAt DESC';

    requestDb.query(sql, [email], (err, result) => {
        if (err) {
            console.error('User requests fetch error:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        const requests = result.map(mapRequestForClient);
        res.json({ success: true, requests });
    });
});

// GET ALL REQUESTS WITH OPTIONAL STATUS FILTER - This replaces the old /requests endpoint
app.get('/requests', (req, res) => {
    const { status } = req.query;
    
    // Query requests with optional status filter
    let sql = 'SELECT * FROM blood_requests';
    const params = [];
    
    if (status) {
        sql += ' WHERE status = ?';
        params.push(status);
    }

    sql += ' ORDER BY updatedAt DESC';

    requestDb.query(sql, params, (err, requests) => {
        if (err) {
            console.error('Requests fetch error:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        console.log(`GET /requests - Found ${requests.length} requests`);

        // If no requests, return early
        if (requests.length === 0) {
            return res.json([]);
        }

        // For each request, fetch donations data using Promise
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
                            console.error(`Error fetching donations for request ${request.id}:`, err);
                            request.donations = [];
                        } else {
                            console.log(`Request ${request.id}: Found ${donations ? donations.length : 0} donations`);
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
            console.log('Sending response with', enrichedRequests.length, 'enriched requests');
            // Map fields to client format for admin dashboard
            const mappedRequests = enrichedRequests.map(req => ({
                ...mapRequestForClient(req),
                donations: req.donations // Add donations to mapped response
            }));
            res.json(mappedRequests);
        }).catch(error => {
            console.error('Promise error:', error);
            res.status(500).json({ success: false, message: 'Error processing requests' });
        });
    });
});

// GET SINGLE REQUEST BY ID
app.get('/request/:id', (req, res) => {
    const requestId = parseInt(req.params.id, 10);
    if (!requestId) {
        return res.status(400).json({ success: false, message: 'Invalid request ID' });
    }

    requestDb.query('SELECT * FROM blood_requests WHERE id = ?', [requestId], (err, result) => {
        if (err) {
            console.error('Request fetch error:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (!result || result.length === 0) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }

        const request = mapRequestForAdmin(result[0]);
        res.json({ success: true, request });
    });
});

// REQUESTS STATS FOR ADMIN REQUESTS PAGE
app.get('/requests-stats', (req, res) => {
    const sql = `SELECT 
        bloodGroup AS blood_type,
        COUNT(*) AS total,
        SUM(status = 'pending') AS pending,
        SUM(status IN ('approved', 'completed')) AS fulfilled,
        SUM(status = 'cancelled') AS cancelled
        FROM blood_requests
        GROUP BY bloodGroup`;

    requestDb.query(sql, (err, result) => {
        if (err) {
            console.error('Requests stats fetch error:', err);
            return res.status(500).json({ success: false, message: 'Failed to load request statistics' });
        }
        res.json({ stats: result });
    });
});

// ADMIN REQUESTS AND DASHBOARD APIs
app.get('/admin/requests', (req, res) => {
    let sql = 'SELECT * FROM blood_requests';
    const conditions = [];
    const params = [];

    if (req.query.status) {
        conditions.push('status = ?');
        params.push(req.query.status);
    }
    if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY createdAt DESC';

    if (req.query.limit) {
        sql += ' LIMIT ?';
        params.push(parseInt(req.query.limit, 10));
    }

    requestDb.query(sql, params, (err, result) => {
        if (err) {
            console.error('Admin requests fetch error:', err);
            return res.status(500).json({ success: false, message: 'Failed to fetch admin requests' });
        }
        const requests = result.map(mapRequestForAdmin);
        res.json(requests);
    });
});

app.get('/admin/stats', (req, res) => {
    db.query('SELECT COUNT(*) AS totalDonors FROM users', (userErr, userResult) => {
        if (userErr) {
            console.error('Admin stats donor count error:', userErr);
            return res.status(500).json({ success: false, message: 'Failed to load statistics' });
        }

        requestDb.query(`SELECT 
            SUM(status IN ('pending', 'approved', 'completed')) AS activeRequests,
            SUM(status = 'pending') AS pendingApprovals,
            SUM(status IN ('approved', 'completed')) AS approvedRequests
            FROM blood_requests`, (requestErr, requestResult) => {
            if (requestErr) {
                console.error('Admin stats request count error:', requestErr);
                return res.status(500).json({ success: false, message: 'Failed to load statistics' });
            }

            const activeRequests = requestResult[0]?.activeRequests || 0;
            const pendingApprovals = requestResult[0]?.pendingApprovals || 0;
            const approvedRequests = requestResult[0]?.approvedRequests || 0;

            res.json({
                totalDonors: userResult[0]?.totalDonors || 0,
                activeRequests,
                pendingApprovals,
                approvedRequests
            });
        });
    });
});

app.get('/admin/analytics', (req, res) => {
    db.query('SELECT blood AS bloodGroup, COUNT(*) AS count FROM users GROUP BY blood', (err, result) => {
        if (err) {
            console.error('Analytics fetch error:', err);
            return res.status(500).json({ success: false, message: 'Failed to load analytics' });
        }

        const distribution = result.reduce((acc, row) => {
            acc[row.bloodGroup] = row.count;
            return acc;
        }, {});

        res.json({ bloodGroupDistribution: distribution });
    });
});

app.get('/blood-demand-prediction', (req, res) => {
    requestDb.query('SELECT state, bloodGroup, COUNT(*) as count FROM blood_requests GROUP BY state, bloodGroup LIMIT 5', (err, result) => {
        if (err) {
            console.error('Blood demand prediction error:', err);
            return res.status(500).json({ success: false, message: 'Failed to load demand prediction' });
        }

        console.log('Query result:', result);
        const demand = result.map((row) => ({
            country: mapStateToCountry(row.state),
            state: row.state || 'Unknown',
            bloodGroup: row.bloodGroup || 'Unknown',
            count: row.count || 0
        }));

        res.json({ success: true, demand });
    });
});

app.put('/request/:id/status', (req, res) => {
    const requestId = parseInt(req.params.id, 10);
    const { status } = req.body;

    if (!requestId || !status) {
        return res.status(400).json({ success: false, message: 'Invalid request data' });
    }

    requestDb.query('SELECT status, email FROM blood_requests WHERE id = ?', [requestId], (selectErr, selectResult) => {
        if (selectErr) {
            console.error('Fetch request status error:', selectErr);
            return res.status(500).json({ success: false, message: 'Failed to fetch request' });
        }

        if (selectResult.length === 0) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }

        const existingStatus = selectResult[0].status;
        const requestEmail = normalizeEmail(selectResult[0].email);

        requestDb.query('UPDATE blood_requests SET status = ? WHERE id = ?', [status, requestId], (err) => {
            if (err) {
                console.error('Update request status error:', err);
                return res.status(500).json({ success: false, message: 'Failed to update status' });
            }

            if (status === 'completed' && existingStatus !== 'completed' && requestEmail) {
                const now = new Date();
                db.query('UPDATE users SET totalDonations = totalDonations + 1, lastDonation = ? WHERE email = ?', [now, requestEmail], (userErr) => {
                    if (userErr) {
                        console.error('Update user donation count error:', userErr);
                        // Continue even if user update fails
                    }
                });
            }

            res.json({ success: true });
        });
    });
});

app.put('/admin/requests/:id/approve', (req, res) => {
    const requestId = parseInt(req.params.id, 10);
    const { approvedBy, approvedAt } = req.body;

    if (!requestId || isNaN(requestId)) {
        return res.status(400).json({ success: false, message: 'Invalid request ID' });
    }

    // Format the approvedAt timestamp properly for MySQL
    const formattedApprovedAt = approvedAt ? new Date(approvedAt).toISOString().replace('T', ' ').slice(0, 19) : new Date().toISOString().replace('T', ' ').slice(0, 19);

    console.log(`Approving request ${requestId}`, { approvedBy, formattedApprovedAt });

    requestDb.query('UPDATE blood_requests SET status = ?, approvedBy = ?, approvedAt = ? WHERE id = ?', ['approved', approvedBy || null, formattedApprovedAt, requestId], (err, results) => {
        if (err) {
            console.error('Approve request error:', err);
            return res.status(500).json({ success: false, message: 'Failed to approve request: ' + err.message });
        }
        
        if (results.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }

        console.log(`✅ Request ${requestId} approved successfully`);
        res.json({ success: true, message: 'Request approved successfully' });
    });
});

app.put('/admin/requests/:id/reject', (req, res) => {
    const requestId = parseInt(req.params.id, 10);
    const { rejectedBy, rejectionReason, rejectedAt } = req.body;

    if (!requestId || isNaN(requestId)) {
        return res.status(400).json({ success: false, message: 'Invalid request ID' });
    }

    // Format the rejectedAt timestamp properly for MySQL
    const formattedRejectedAt = rejectedAt ? new Date(rejectedAt).toISOString().replace('T', ' ').slice(0, 19) : new Date().toISOString().replace('T', ' ').slice(0, 19);

    console.log(`Rejecting request ${requestId}`, { rejectedBy, rejectionReason, formattedRejectedAt });

    requestDb.query('UPDATE blood_requests SET status = ?, rejectedBy = ?, rejectionReason = ?, rejectedAt = ? WHERE id = ?', ['cancelled', rejectedBy || null, rejectionReason || null, formattedRejectedAt, requestId], (err, results) => {
        if (err) {
            console.error('Reject request error:', err);
            return res.status(500).json({ success: false, message: 'Failed to reject request: ' + err.message });
        }

        if (results.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }

        console.log(`✅ Request ${requestId} rejected successfully`);
        res.json({ success: true, message: 'Request rejected successfully' });
    });
});

// ADMIN - CHANGE USER PASSWORD
app.put('/admin/users/:email/change-password', async (req, res) => {
    const email = normalizeEmail(req.params.email);
    const { newPassword } = req.body;

    if (!email || !newPassword) {
        return res.status(400).json({ success: false, message: 'Email and new password are required.' });
    }

    if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    try {
        // Check if user exists
        const checkSql = 'SELECT id FROM users WHERE email = ?';
        db.query(checkSql, [email], async (checkErr, checkResult) => {
            if (checkErr) {
                console.error('Admin change password - Check user error:', checkErr);
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            if (checkResult.length === 0) {
                return res.status(400).json({ success: false, message: 'User not found' });
            }

            const userId = checkResult[0].id;

            // Hash the new password
            const hashedPassword = await bcrypt.hash(newPassword, 10);

            // Update password
            const updateSql = 'UPDATE users SET password = ? WHERE id = ?';
            db.query(updateSql, [hashedPassword, userId], (updateErr) => {
                if (updateErr) {
                    console.error('Admin change password - Update error:', updateErr);
                    return res.status(500).json({ success: false, message: 'Failed to update password' });
                }

                console.log(`✅ Admin changed password for user: ${email}`);
                res.json({ success: true, message: `Password changed successfully for ${email}` });
            });
        });
    } catch (err) {
        console.error('Admin change password exception:', err);
        res.status(500).json({ success: false, message: 'Password change failed' });
    }
});

// ADMIN - GET ALL USERS WITH DETAILS
app.get('/admin/users/full', (req, res) => {
    db.query('SELECT id, firstName, lastName, email, phone, blood, state, city, dateOfBirth, age, createdAt FROM users ORDER BY createdAt DESC', (err, result) => {
        if (err) {
            console.error('Admin users list error:', err);
            return res.status(500).json({ success: false, message: 'Unable to fetch users' });
        }
        res.json({ success: true, users: result });
    });
});

// ====================================================
// DONATION TRACKING ENDPOINTS
// ====================================================

// GET COMPLETED REQUESTS WITH DONOR INFO
// POST - RECORD NEW DONATION
app.post('/donations', (req, res) => {
    const { requestId, donorEmail, unitsDonated, donationDate } = req.body;

    console.log('POST /donations - Received:', { requestId, donorEmail, unitsDonated, donationDate });

    if (!requestId || !donorEmail || !unitsDonated || !donationDate) {
        console.warn('Missing required fields in donation request');
        return res.status(400).json({ success: false, message: 'Missing required fields: requestId, donorEmail, unitsDonated, donationDate' });
    }

    const normalizedEmail = normalizeEmail(donorEmail);

    // Create donations table SYNCHRONOUSLY before insert
    const createTableSql = `CREATE TABLE IF NOT EXISTS donations (
        id INT PRIMARY KEY AUTO_INCREMENT,
        requestId INT NOT NULL,
        donorEmail VARCHAR(255) NOT NULL,
        unitsDonated INT NOT NULL,
        donationDate DATETIME NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_donation (requestId, donorEmail),
        INDEX idx_requestId (requestId),
        INDEX idx_donorEmail (donorEmail)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`;

    // Create table first
    requestDb.query(createTableSql, (createErr) => {
        if (createErr) {
            if (createErr.code !== 'ER_TABLE_EXISTS_ERROR') {
                console.error('Error creating donations table:', createErr.message);
                return res.status(500).json({ success: false, message: 'Database setup error: ' + createErr.message });
            }
        } else {
            console.log('✅ Donations table ready');
        }

        // NOW insert the donation (only after table creation)
        const insertSql = `INSERT INTO donations (requestId, donorEmail, unitsDonated, donationDate) 
                           VALUES (?, ?, ?, ?)`;

        requestDb.query(insertSql, [parseInt(requestId, 10), normalizedEmail, parseInt(unitsDonated, 10), donationDate], (err, result) => {
            if (err) {
                console.error('Error inserting donation:', err.message);
                console.error('Full error:', err);
                return res.status(500).json({ success: false, message: 'Failed to record donation: ' + err.message });
            }

            console.log('✅ Donation recorded - ID:', result.insertId);

            // Update request status to assigned
            const updateRequestSql = 'UPDATE blood_requests SET status = "assigned", updatedAt = NOW() WHERE id = ?';
            requestDb.query(updateRequestSql, [parseInt(requestId, 10)], (updateErr) => {
                if (updateErr) {
                    console.error('Warning updating request status:', updateErr.message);
                } else {
                    console.log('✅ Request status updated to assigned');
                }
            });

            res.json({ success: true, donationId: result.insertId, message: 'Donation recorded successfully' });
        });
    });
});

// PUT - UPDATE DONOR DONATION HISTORY
app.put('/users/:email/donation', (req, res) => {
    const email = normalizeEmail(req.params.email);
    const { lastDonation, totalDonations } = req.body;

    console.log('PUT /users/:email/donation - Email:', email, 'Body:', { lastDonation, totalDonations });

    if (!email) {
        return res.status(400).json({ success: false, message: 'Email is required' });
    }

    // Get current donation count
    const selectSql = 'SELECT totalDonations FROM users WHERE email = ?';
    db.query(selectSql, [email], (err, result) => {
        if (err) {
            console.error('Error fetching user:', err.message);
            return res.status(500).json({ success: false, message: 'Database error: ' + err.message });
        }

        if (!result || result.length === 0) {
            console.warn('User not found:', email);
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const currentTotal = result[0].totalDonations || 0;
        const newTotal = currentTotal + (totalDonations || 1);

        console.log('Updating donor:', email, 'Old total:', currentTotal, 'New total:', newTotal);

        const updateSql = 'UPDATE users SET lastDonation = ?, totalDonations = ? WHERE email = ?';
        db.query(updateSql, [lastDonation, newTotal, email], (updateErr) => {
            if (updateErr) {
                console.error('Error updating user donation:', updateErr.message);
                return res.status(500).json({ success: false, message: 'Database error: ' + updateErr.message });
            }

            console.log('✅ Donor donation history updated:', email);
            res.json({ success: true, message: 'Donation history updated', totalDonations: newTotal });
        });
    });
});

// GET - ELIGIBLE DONORS BY BLOOD TYPE
app.get('/users/eligible/:bloodType', (req, res) => {
    const bloodType = req.params.bloodType;

    if (!bloodType) {
        return res.status(400).json({ success: false, message: 'Blood type is required' });
    }

    const sql = `SELECT *,
        CASE
            WHEN lastDonation IS NULL THEN 999
            ELSE DATEDIFF(CURDATE(), lastDonation)
        END as daysSinceLastDonation
        FROM users
        WHERE blood = ?
        AND (lastDonation IS NULL OR DATEDIFF(CURDATE(), lastDonation) >= 56)
        ORDER BY daysSinceLastDonation DESC`;

    db.query(sql, [bloodType], (err, result) => {
        if (err) {
            console.error('Error fetching eligible donors:', err);
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        res.json(result);
    });
});

// START SERVER
app.listen(5000, () => {
    console.log('Server running on port 5000 🚀');
});

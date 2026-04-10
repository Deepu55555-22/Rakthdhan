-- ====================================================
-- BLOOD REQUESTS TABLE
-- ====================================================

CREATE TABLE IF NOT EXISTS blood_requests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  requesterName VARCHAR(255) NOT NULL,
  patientName VARCHAR(255) NOT NULL,
  bloodGroup VARCHAR(5) NOT NULL,
  unitsNeeded INT NOT NULL,
  hospital VARCHAR(255) NOT NULL,
  address TEXT NOT NULL,
  state VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  location VARCHAR(255),
  urgency ENUM('low', 'medium', 'high', 'critical') NOT NULL,
  medicalCondition TEXT,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(255),
  status ENUM('pending', 'approved', 'rejected', 'completed') DEFAULT 'pending',
  createdAt DATETIME NOT NULL,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================
-- DONATIONS TABLE (Tracks which donor fulfilled which request)
-- ====================================================

CREATE TABLE IF NOT EXISTS donations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  requestId INT NOT NULL,
  donorEmail VARCHAR(255) NOT NULL,
  unitsDonated INT NOT NULL,
  donationDate DATETIME NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (requestId) REFERENCES blood_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (donorEmail) REFERENCES users(email) ON DELETE CASCADE,
  UNIQUE KEY unique_donation (requestId, donorEmail)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================
-- MYSQL VERIFICATION & SETUP SCRIPT

-- 1. CHECK CURRENT TABLE STRUCTURE
DESCRIBE users;

-- Should show columns like:
-- id, firstName, lastName, email, phone, dateOfBirth, age, blood, state, city, passwordHash, createdAt

-- ====================================================

-- 2. IF TABLE DOESN'T EXIST, CREATE IT:
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  firstName VARCHAR(100) NOT NULL,
  lastName VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE KEY `uk_email` (email),
  phone VARCHAR(20) NOT NULL UNIQUE KEY `uk_phone` (phone),
  dateOfBirth DATE NOT NULL,
  age INT NOT NULL,
  blood VARCHAR(5) NOT NULL,
  state VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  lastDonation DATE,
  totalDonations INT DEFAULT 0,
  password VARCHAR(255) NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================

-- 3. IF COLUMNS ARE MISSING, ADD THEM:

-- If missing 'firstName':
ALTER TABLE users ADD COLUMN firstName VARCHAR(100) NOT NULL AFTER id;

-- If missing 'lastName':
ALTER TABLE users ADD COLUMN lastName VARCHAR(100) NOT NULL AFTER firstName;

-- If missing 'dateOfBirth':
ALTER TABLE users ADD COLUMN dateOfBirth DATE NOT NULL AFTER phone;

-- If missing 'age':
ALTER TABLE users ADD COLUMN age INT NOT NULL AFTER dateOfBirth;

-- If missing 'blood':
ALTER TABLE users ADD COLUMN blood VARCHAR(5) NOT NULL AFTER age;

-- If missing 'state':
ALTER TABLE users ADD COLUMN state VARCHAR(100) NOT NULL AFTER blood;

-- If missing 'city':
ALTER TABLE users ADD COLUMN city VARCHAR(100) NOT NULL AFTER state;

-- If password column is named 'password' instead of 'passwordHash':
ALTER TABLE users RENAME COLUMN password TO passwordHash;

-- ====================================================

-- 4. VERIFY EMAIL & PHONE UNIQUENESS:
-- Each user should have only one email and phone

-- Check for duplicate emails:
SELECT email, COUNT(*) as count FROM users GROUP BY email HAVING count > 1;

-- Check for duplicate phones:
SELECT phone, COUNT(*) as count FROM users GROUP BY phone HAVING count > 1;

-- If duplicates exist, delete them manually:
-- DELETE FROM users WHERE email = 'duplicate@email.com' AND id NOT IN (SELECT MIN(id) FROM users WHERE email = 'duplicate@email.com');

-- ====================================================

-- 5. ADD UNIQUE CONSTRAINTS IF MISSING:

-- For email:
ALTER TABLE users ADD CONSTRAINT uk_email UNIQUE (email);

-- For phone:
ALTER TABLE users ADD CONSTRAINT uk_phone UNIQUE (phone);

-- ====================================================

-- 6. CHECK ALL DATA AFTER REGISTRATION:

-- See all registered users:
SELECT id, firstName, lastName, email, phone, blood, state, city, createdAt FROM users;

-- See a specific user:
SELECT * FROM users WHERE email = 'test@example.com';

-- Count total users:
SELECT COUNT(*) as total_users FROM users;

-- ====================================================

-- 7. TROUBLESHOOT REGISTRATION FAILURES:

-- Check the last inserted user:
SELECT * FROM users ORDER BY id DESC LIMIT 1;

-- Check for NULL values:
SELECT * FROM users WHERE firstName IS NULL OR lastName IS NULL OR email IS NULL;

-- Check for empty strings:
SELECT * FROM users WHERE firstName = '' OR lastName = '';

-- ====================================================

-- 8. CLEAN UP TEST DATA (if needed):

-- Delete all test users:
-- DELETE FROM users WHERE email LIKE 'test%';

-- Delete specific user:
-- DELETE FROM users WHERE email = 'test@example.com';

-- Reset auto increment counter:
-- ALTER TABLE users AUTO_INCREMENT = 1;

-- ====================================================

-- 9. OPTIMIZE TABLE:
OPTIMIZE TABLE users;

-- ====================================================

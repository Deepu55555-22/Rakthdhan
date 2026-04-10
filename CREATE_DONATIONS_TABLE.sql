-- ====================================================
-- CREATE DONATIONS TABLE
-- ====================================================
-- Run this in your MySQL database (rakthdhan_requests)

USE rakthdhan_requests;

CREATE TABLE IF NOT EXISTS donations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    requestId INT NOT NULL,
    donorEmail VARCHAR(255) NOT NULL,
    unitsDonated INT NOT NULL,
    donationDate DATETIME NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (requestId) REFERENCES blood_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (donorEmail) REFERENCES rakthdhan_users.users(email) ON DELETE CASCADE,
    UNIQUE KEY unique_donation (requestId, donorEmail)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Verify table created
DESCRIBE donations;

-- Check if foreign keys are set up correctly
SELECT CONSTRAINT_NAME, TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_NAME = 'donations';

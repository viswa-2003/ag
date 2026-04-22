-- AgriPrice Database Schema
-- Designed for PostgreSQL/MySQL

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100) UNIQUE,
    region_state VARCHAR(50),
    region_district VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE commodities (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100),
    category VARCHAR(50),
    unit VARCHAR(20),
    icon VARCHAR(10)
);

CREATE TABLE market_prices (
    id SERIAL PRIMARY KEY,
    commodity_id VARCHAR(50),
    state VARCHAR(50),
    district VARCHAR(50),
    mandi_name VARCHAR(100),
    modal_price DECIMAL(10, 2),
    arrival_date DATE,
    FOREIGN KEY (commodity_id) REFERENCES commodities(id)
);

CREATE TABLE ai_predictions (
    id SERIAL PRIMARY KEY,
    commodity_id VARCHAR(50),
    prediction_date DATE,
    predicted_price DECIMAL(10, 2),
    confidence_score DECIMAL(5, 2),
    model_version VARCHAR(20),
    FOREIGN KEY (commodity_id) REFERENCES commodities(id)
);

CREATE TABLE otp_requests (
    id SERIAL PRIMARY KEY,
    email VARCHAR(100) NOT NULL,
    otp_code VARCHAR(6) NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP + INTERVAL '10 minutes',
    verified_at TIMESTAMP NULL,
    request_ip VARCHAR(50),
    FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE
);

CREATE INDEX idx_otp_email_active ON otp_requests(email) WHERE is_used = FALSE AND expires_at > CURRENT_TIMESTAMP;
CREATE INDEX idx_otp_code ON otp_requests(otp_code);

-- CyberShield PostgreSQL Initialization Script
-- Creates required extensions. Tables, constraints, and indexes are managed
-- by Sequelize migrations inside backend/src/migrations/.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Initialize Velvoro Database Schema

-- Users table for authentication and role management
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('rider', 'controller', 'otl', 'regional', 'admin')),
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    store_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- Stores table
CREATE TABLE IF NOT EXISTS stores (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    phone VARCHAR(20),
    operating_hours JSONB,
    rider_capacity INTEGER DEFAULT 10,
    status VARCHAR(20) DEFAULT 'active',
    otl_id INTEGER REFERENCES users(id),
    regional_manager_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shifts table for rider scheduling
CREATE TABLE IF NOT EXISTS shifts (
    id SERIAL PRIMARY KEY,
    store_id INTEGER REFERENCES stores(id),
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0 = Sunday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    max_riders INTEGER DEFAULT 5,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Rider shifts (roster assignments)
CREATE TABLE IF NOT EXISTS rider_shifts (
    id SERIAL PRIMARY KEY,
    rider_id INTEGER REFERENCES users(id),
    shift_id INTEGER REFERENCES shifts(id),
    week_start_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'missed', 'cancelled')),
    login_time TIMESTAMP,
    logout_time TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(rider_id, shift_id, week_start_date)
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    store_id INTEGER REFERENCES stores(id),
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_address TEXT NOT NULL,
    special_notes TEXT,
    parcel_count INTEGER DEFAULT 1,
    qr_codes JSONB, -- Array of QR codes
    alerts JSONB, -- Array of alerts (18+, fragile, etc.)
    status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'collected', 'in_transit', 'delivered', 'returned', 'cancelled')),
    assigned_rider_id INTEGER REFERENCES users(id),
    secondary_rider_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    assigned_at TIMESTAMP,
    collected_at TIMESTAMP,
    delivered_at TIMESTAMP,
    returned_at TIMESTAMP,
    estimated_delivery_time TIMESTAMP,
    customer_location POINT, -- PostGIS point for location
    enter_code VARCHAR(4) -- 4-digit code from customer phone
);

-- Order tracking for real-time location updates
CREATE TABLE IF NOT EXISTS order_tracking (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id),
    rider_id INTEGER REFERENCES users(id),
    location POINT,
    status VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- Performance metrics
CREATE TABLE IF NOT EXISTS performance_metrics (
    id SERIAL PRIMARY KEY,
    rider_id INTEGER REFERENCES users(id),
    store_id INTEGER REFERENCES stores(id),
    date DATE NOT NULL,
    orders_completed INTEGER DEFAULT 0,
    orders_cancelled INTEGER DEFAULT 0,
    avg_collection_time INTERVAL,
    avg_delivery_time INTERVAL,
    avg_return_time INTERVAL,
    store_otd_score DECIMAL(5,2),
    velvoro_otd_score DECIMAL(5,2),
    customer_rating DECIMAL(3,2),
    late_returns INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(rider_id, date)
);

-- Violations table
CREATE TABLE IF NOT EXISTS violations (
    id SERIAL PRIMARY KEY,
    violation_type VARCHAR(50) NOT NULL,
    rider_id INTEGER REFERENCES users(id),
    secondary_rider_id INTEGER REFERENCES users(id), -- For multi-rider violations
    order_id INTEGER REFERENCES orders(id),
    description TEXT NOT NULL,
    location POINT,
    reported_by INTEGER REFERENCES users(id),
    status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected')),
    severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    reviewed_by INTEGER REFERENCES users(id)
);

-- Escalations table
CREATE TABLE IF NOT EXISTS escalations (
    id SERIAL PRIMARY KEY,
    escalation_type VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    requested_by INTEGER REFERENCES users(id),
    related_violation_id INTEGER REFERENCES violations(id),
    related_rider_id INTEGER REFERENCES users(id),
    related_store_id INTEGER REFERENCES stores(id),
    status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected')),
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    reviewed_by INTEGER REFERENCES users(id),
    resolution_notes TEXT
);

-- Blocked roads table
CREATE TABLE IF NOT EXISTS blocked_roads (
    id SERIAL PRIMARY KEY,
    road_name VARCHAR(200) NOT NULL,
    reason VARCHAR(100) NOT NULL,
    blocked_by INTEGER REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'blocked' CHECK (status IN ('blocked', 'unblocked')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    unblocked_at TIMESTAMP
);

-- Rider requests (early logout, shift changes, etc.)
CREATE TABLE IF NOT EXISTS rider_requests (
    id SERIAL PRIMARY KEY,
    rider_id INTEGER REFERENCES users(id),
    request_type VARCHAR(50) NOT NULL,
    reason TEXT NOT NULL,
    requested_shift_id INTEGER REFERENCES shifts(id),
    status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    reviewed_by INTEGER REFERENCES users(id),
    notes TEXT
);

-- Customer feedback
CREATE TABLE IF NOT EXISTS customer_feedback (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id),
    rider_id INTEGER REFERENCES users(id),
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    feedback_text TEXT,
    feedback_type VARCHAR(20) DEFAULT 'general' CHECK (feedback_type IN ('compliment', 'complaint', 'general')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id INTEGER,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_store_id ON users(store_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_rider ON orders(assigned_rider_id);
CREATE INDEX IF NOT EXISTS idx_orders_store_id ON orders(store_id);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_date ON performance_metrics(date);
CREATE INDEX IF NOT EXISTS idx_violations_status ON violations(status);
CREATE INDEX IF NOT EXISTS idx_escalations_status ON escalations(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

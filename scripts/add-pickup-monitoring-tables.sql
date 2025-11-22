-- Add pickup monitoring tables for controller order creation feature

-- Action logging table for comprehensive audit trail
CREATE TABLE IF NOT EXISTS action_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    user_role VARCHAR(20) NOT NULL,
    action_type VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id VARCHAR(50),
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pickup monitoring table for tracking order pickup timeouts
CREATE TABLE IF NOT EXISTS pickup_monitors (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id),
    timeout_minutes INTEGER DEFAULT 20,
    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    alert_sent BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Store settings table for configurable timeout settings
CREATE TABLE IF NOT EXISTS store_settings (
    id SERIAL PRIMARY KEY,
    store_id INTEGER REFERENCES stores(id),
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT NOT NULL,
    updated_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(store_id, setting_key)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_action_logs_user_id ON action_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_action_logs_created_at ON action_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_action_logs_action_type ON action_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_pickup_monitors_order_id ON pickup_monitors(order_id);
CREATE INDEX IF NOT EXISTS idx_pickup_monitors_status ON pickup_monitors(status);
CREATE INDEX IF NOT EXISTS idx_pickup_monitors_start_time ON pickup_monitors(start_time);
CREATE INDEX IF NOT EXISTS idx_store_settings_store_id ON store_settings(store_id);
CREATE INDEX IF NOT EXISTS idx_store_settings_key ON store_settings(setting_key);

-- Insert default pickup timeout settings for existing stores
INSERT INTO store_settings (store_id, setting_key, setting_value, updated_by)
SELECT id, 'pickup_timeout_minutes', '20', 1
FROM stores
WHERE id NOT IN (
    SELECT store_id FROM store_settings WHERE setting_key = 'pickup_timeout_minutes'
);
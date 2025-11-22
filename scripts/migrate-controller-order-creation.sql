-- Migration script for Controller Order Creation feature
-- This script extends the existing Velvoro database schema

-- Add new columns to existing orders table for enhanced order data
ALTER TABLE orders ADD COLUMN IF NOT EXISTS title VARCHAR(200);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_location TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS qr_code_visible BOOLEAN DEFAULT TRUE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_delivery_code VARCHAR(10);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id);

-- Create action_logs table (enhanced version of existing audit_logs)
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

-- Create pickup monitoring table
CREATE TABLE IF NOT EXISTS pickup_monitors (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id),
    timeout_minutes INTEGER DEFAULT 20,
    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    alert_sent BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create store settings table for configurable settings
CREATE TABLE IF NOT EXISTS store_settings (
    id SERIAL PRIMARY KEY,
    store_id INTEGER REFERENCES stores(id),
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT NOT NULL,
    updated_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(store_id, setting_key)
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON orders(created_by);
CREATE INDEX IF NOT EXISTS idx_orders_title ON orders(title);
CREATE INDEX IF NOT EXISTS idx_action_logs_user_id ON action_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_action_logs_action_type ON action_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_action_logs_resource_type ON action_logs(resource_type);
CREATE INDEX IF NOT EXISTS idx_action_logs_created_at ON action_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_pickup_monitors_order_id ON pickup_monitors(order_id);
CREATE INDEX IF NOT EXISTS idx_pickup_monitors_status ON pickup_monitors(status);
CREATE INDEX IF NOT EXISTS idx_pickup_monitors_start_time ON pickup_monitors(start_time);
CREATE INDEX IF NOT EXISTS idx_store_settings_store_id ON store_settings(store_id);
CREATE INDEX IF NOT EXISTS idx_store_settings_key ON store_settings(setting_key);

-- Insert default pickup timeout settings for existing stores
INSERT INTO store_settings (store_id, setting_key, setting_value, updated_by)
SELECT id, 'pickup_timeout_minutes', '20', 1
FROM stores 
WHERE NOT EXISTS (
    SELECT 1 FROM store_settings 
    WHERE store_id = stores.id AND setting_key = 'pickup_timeout_minutes'
);

-- Create function to generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number() RETURNS TEXT AS $$
DECLARE
    new_number TEXT;
BEGIN
    new_number := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
                  LPAD(NEXTVAL('order_number_seq')::TEXT, 3, '0');
    RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- Create sequence for order numbers if it doesn't exist
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

-- Create function to automatically log actions (trigger function)
CREATE OR REPLACE FUNCTION log_order_changes() RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO action_logs (user_id, user_role, action_type, resource_type, resource_id, details)
        VALUES (
            NEW.created_by,
            (SELECT role FROM users WHERE id = NEW.created_by),
            'CREATE_ORDER',
            'order',
            NEW.id::TEXT,
            jsonb_build_object(
                'order_number', NEW.order_number,
                'title', NEW.title,
                'customer_name', NEW.customer_name
            )
        );
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        -- Log status changes
        IF OLD.status != NEW.status THEN
            INSERT INTO action_logs (user_id, user_role, action_type, resource_type, resource_id, details)
            VALUES (
                COALESCE(NEW.assigned_rider_id, NEW.created_by),
                (SELECT role FROM users WHERE id = COALESCE(NEW.assigned_rider_id, NEW.created_by)),
                'UPDATE_ORDER_STATUS',
                'order',
                NEW.id::TEXT,
                jsonb_build_object(
                    'old_status', OLD.status,
                    'new_status', NEW.status,
                    'order_number', NEW.order_number
                )
            );
        END IF;
        
        -- Log rider assignments
        IF OLD.assigned_rider_id IS DISTINCT FROM NEW.assigned_rider_id THEN
            INSERT INTO action_logs (user_id, user_role, action_type, resource_type, resource_id, details)
            VALUES (
                NEW.created_by,
                (SELECT role FROM users WHERE id = NEW.created_by),
                'ASSIGN_ORDER',
                'order',
                NEW.id::TEXT,
                jsonb_build_object(
                    'old_rider_id', OLD.assigned_rider_id,
                    'new_rider_id', NEW.assigned_rider_id,
                    'order_number', NEW.order_number
                )
            );
        END IF;
        
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic order action logging
DROP TRIGGER IF EXISTS order_changes_trigger ON orders;
CREATE TRIGGER order_changes_trigger
    AFTER INSERT OR UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION log_order_changes();

-- Create function to start pickup monitoring
CREATE OR REPLACE FUNCTION start_pickup_monitoring(p_order_id INTEGER, p_timeout_minutes INTEGER DEFAULT 20) RETURNS VOID AS $$
BEGIN
    INSERT INTO pickup_monitors (order_id, timeout_minutes, status)
    VALUES (p_order_id, p_timeout_minutes, 'active')
    ON CONFLICT (order_id) DO UPDATE SET
        timeout_minutes = EXCLUDED.timeout_minutes,
        start_time = CURRENT_TIMESTAMP,
        status = 'active',
        alert_sent = FALSE;
END;
$$ LANGUAGE plpgsql;

-- Create function to stop pickup monitoring
CREATE OR REPLACE FUNCTION stop_pickup_monitoring(p_order_id INTEGER) RETURNS VOID AS $$
BEGIN
    UPDATE pickup_monitors 
    SET status = 'completed'
    WHERE order_id = p_order_id AND status = 'active';
END;
$$ LANGUAGE plpgsql;

-- Create function to get overdue pickups
CREATE OR REPLACE FUNCTION get_overdue_pickups() RETURNS TABLE (
    order_id INTEGER,
    order_number VARCHAR(50),
    title VARCHAR(200),
    rider_name VARCHAR(100),
    time_overdue INTERVAL,
    timeout_minutes INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        o.id,
        o.order_number,
        o.title,
        u.full_name,
        (CURRENT_TIMESTAMP - pm.start_time) - (pm.timeout_minutes * INTERVAL '1 minute'),
        pm.timeout_minutes
    FROM pickup_monitors pm
    JOIN orders o ON pm.order_id = o.id
    LEFT JOIN users u ON o.assigned_rider_id = u.id
    WHERE pm.status = 'active'
    AND (CURRENT_TIMESTAMP - pm.start_time) > (pm.timeout_minutes * INTERVAL '1 minute')
    ORDER BY (CURRENT_TIMESTAMP - pm.start_time) DESC;
END;
$$ LANGUAGE plpgsql;
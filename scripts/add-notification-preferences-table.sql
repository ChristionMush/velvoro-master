-- Add notification preferences table for managing user notification settings

-- Create notification preferences table
CREATE TABLE IF NOT EXISTS notification_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL, -- 'pickupAlerts', 'orderStatusChanges', 'riderUpdates', 'systemAlerts'
    channel VARCHAR(20) NOT NULL, -- 'websocket', 'email', 'sms', 'push'
    enabled BOOLEAN DEFAULT TRUE,
    settings JSONB, -- Additional settings specific to notification type
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, notification_type, channel)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON notification_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_preferences_type_channel ON notification_preferences(notification_type, channel);
CREATE INDEX IF NOT EXISTS idx_notification_preferences_enabled ON notification_preferences(enabled) WHERE enabled = true;

-- Insert default preferences for existing users
INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings)
SELECT 
    u.id,
    'pickupAlerts',
    'websocket',
    true,
    '{"threshold": 20}'::jsonb
FROM users u
WHERE u.status = 'active' AND u.role IN ('controller', 'otl', 'admin')
ON CONFLICT (user_id, notification_type, channel) DO NOTHING;

INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings)
SELECT 
    u.id,
    'orderStatusChanges',
    'websocket',
    true,
    '{"statuses": ["assigned", "collected", "delivered", "cancelled"]}'::jsonb
FROM users u
WHERE u.status = 'active' AND u.role IN ('controller', 'otl', 'admin')
ON CONFLICT (user_id, notification_type, channel) DO NOTHING;

INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings)
SELECT 
    u.id,
    'riderUpdates',
    'websocket',
    CASE WHEN u.role IN ('controller', 'otl') THEN true ELSE false END,
    '{"availabilityChanges": true}'::jsonb
FROM users u
WHERE u.status = 'active' AND u.role IN ('controller', 'otl', 'admin')
ON CONFLICT (user_id, notification_type, channel) DO NOTHING;

INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings)
SELECT 
    u.id,
    'systemAlerts',
    'websocket',
    true,
    '{"maintenanceNotices": true, "systemErrors": false}'::jsonb
FROM users u
WHERE u.status = 'active' AND u.role IN ('controller', 'otl', 'admin')
ON CONFLICT (user_id, notification_type, channel) DO NOTHING;

-- Enable email notifications for OTL and admin users for important alerts
INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings)
SELECT 
    u.id,
    'pickupAlerts',
    'email',
    true,
    '{"threshold": 30}'::jsonb -- Email alerts for longer overdue times
FROM users u
WHERE u.status = 'active' AND u.role IN ('otl', 'admin')
ON CONFLICT (user_id, notification_type, channel) DO NOTHING;

INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings)
SELECT 
    u.id,
    'systemAlerts',
    'email',
    true,
    '{"maintenanceNotices": true, "systemErrors": true}'::jsonb
FROM users u
WHERE u.status = 'active' AND u.role IN ('otl', 'admin')
ON CONFLICT (user_id, notification_type, channel) DO NOTHING;

-- Add comments for documentation
COMMENT ON TABLE notification_preferences IS 'User notification preferences for different types of alerts and channels';
COMMENT ON COLUMN notification_preferences.notification_type IS 'Type of notification: pickupAlerts, orderStatusChanges, riderUpdates, systemAlerts';
COMMENT ON COLUMN notification_preferences.channel IS 'Delivery channel: websocket, email, sms, push';
COMMENT ON COLUMN notification_preferences.settings IS 'Additional settings specific to notification type (JSON format)';

-- Create function to automatically create default preferences for new users
CREATE OR REPLACE FUNCTION create_default_notification_preferences()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create preferences for users with notification-receiving roles
    IF NEW.role IN ('controller', 'otl', 'admin') THEN
        -- WebSocket preferences
        INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings)
        VALUES 
            (NEW.id, 'pickupAlerts', 'websocket', true, '{"threshold": 20}'::jsonb),
            (NEW.id, 'orderStatusChanges', 'websocket', true, '{"statuses": ["assigned", "collected", "delivered", "cancelled"]}'::jsonb),
            (NEW.id, 'riderUpdates', 'websocket', CASE WHEN NEW.role IN ('controller', 'otl') THEN true ELSE false END, '{"availabilityChanges": true}'::jsonb),
            (NEW.id, 'systemAlerts', 'websocket', true, '{"maintenanceNotices": true, "systemErrors": false}'::jsonb);
        
        -- Email preferences for OTL and admin
        IF NEW.role IN ('otl', 'admin') THEN
            INSERT INTO notification_preferences (user_id, notification_type, channel, enabled, settings)
            VALUES 
                (NEW.id, 'pickupAlerts', 'email', true, '{"threshold": 30}'::jsonb),
                (NEW.id, 'systemAlerts', 'email', true, '{"maintenanceNotices": true, "systemErrors": true}'::jsonb);
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically create default preferences for new users
DROP TRIGGER IF EXISTS trigger_create_default_notification_preferences ON users;
CREATE TRIGGER trigger_create_default_notification_preferences
    AFTER INSERT ON users
    FOR EACH ROW
    EXECUTE FUNCTION create_default_notification_preferences();

-- Add updated_at trigger for notification_preferences table
CREATE OR REPLACE FUNCTION update_notification_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_notification_preferences_updated_at ON notification_preferences;
CREATE TRIGGER trigger_update_notification_preferences_updated_at
    BEFORE UPDATE ON notification_preferences
    FOR EACH ROW
    EXECUTE FUNCTION update_notification_preferences_updated_at();
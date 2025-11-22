-- Seed data for Velvoro system

-- Insert sample stores
INSERT INTO stores (name, address, phone, operating_hours, rider_capacity) VALUES
('Main Branch', '123 Main Street, Cape Town, 8001', '+27 21 123 4567', '{"monday": "09:00-21:00", "tuesday": "09:00-21:00", "wednesday": "09:00-21:00", "thursday": "09:00-21:00", "friday": "09:00-21:00", "saturday": "08:00-22:00", "sunday": "10:00-20:00"}', 10),
('North Branch', '456 North Avenue, Cape Town, 8002', '+27 21 234 5678', '{"monday": "09:00-21:00", "tuesday": "09:00-21:00", "wednesday": "09:00-21:00", "thursday": "09:00-21:00", "friday": "09:00-21:00", "saturday": "08:00-22:00", "sunday": "10:00-20:00"}', 8),
('South Branch', '789 South Road, Cape Town, 8003', '+27 21 345 6789', '{"monday": "09:00-21:00", "tuesday": "09:00-21:00", "wednesday": "09:00-21:00", "thursday": "09:00-21:00", "friday": "09:00-21:00", "saturday": "08:00-22:00", "sunday": "10:00-20:00"}', 6);

-- Insert sample users (password is 'password123' hashed)
INSERT INTO users (username, email, password_hash, role, full_name, phone, store_id) VALUES
-- Admin
('admin', 'admin@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'admin', 'System Administrator', '+27 11 000 0000', NULL),

-- Regional Manager
('regional1', 'regional@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'regional', 'Carol Davis', '+27 11 111 1111', NULL),

-- OTLs
('otl1', 'alice@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'otl', 'Alice Johnson', '+27 21 111 2222', 1),
('otl2', 'bob@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'otl', 'Bob Smith', '+27 21 222 3333', 2),
('otl3', 'david@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'otl', 'David Wilson', '+27 21 333 4444', 3),

-- Controllers
('controller1', 'controller1@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'controller', 'Mike Controller', '+27 21 444 5555', 1),
('controller2', 'controller2@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'controller', 'Sarah Controller', '+27 21 555 6666', 2),

-- Riders
('rider1', 'john@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'rider', 'John Doe', '+27 82 123 4567', 1),
('rider2', 'jane@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'rider', 'Jane Smith', '+27 82 234 5678', 1),
('rider3', 'mike@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'rider', 'Mike Johnson', '+27 82 345 6789', 2),
('rider4', 'sarah@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'rider', 'Sarah Lee', '+27 82 456 7890', 2),
('rider5', 'tom@velvoro.com', '$2b$10$rOzJqQZQXQXQXQXQXQXQXu', 'rider', 'Tom Wilson', '+27 82 567 8901', 3);

-- Update store OTL assignments
UPDATE stores SET otl_id = (SELECT id FROM users WHERE username = 'otl1') WHERE id = 1;
UPDATE stores SET otl_id = (SELECT id FROM users WHERE username = 'otl2') WHERE id = 2;
UPDATE stores SET otl_id = (SELECT id FROM users WHERE username = 'otl3') WHERE id = 3;
UPDATE stores SET regional_manager_id = (SELECT id FROM users WHERE username = 'regional1') WHERE id IN (1, 2, 3);

-- Insert sample shifts
INSERT INTO shifts (store_id, day_of_week, start_time, end_time, max_riders) VALUES
-- Main Branch (store_id = 1)
(1, 6, '20:00', '23:00', 3), -- Saturday 8PM-11PM
(1, 0, '12:00', '20:00', 4), -- Sunday 12PM-8PM
(1, 1, '11:00', '14:00', 2), -- Monday 11AM-2PM
(1, 2, '17:00', '21:00', 3), -- Tuesday 5PM-9PM
(1, 3, '12:00', '16:00', 2), -- Wednesday 12PM-4PM
(1, 4, '18:00', '22:00', 3), -- Thursday 6PM-10PM
(1, 5, '15:00', '19:00', 2), -- Friday 3PM-7PM

-- North Branch (store_id = 2)
(2, 6, '19:00', '23:00', 2), -- Saturday 7PM-11PM
(2, 0, '11:00', '19:00', 3), -- Sunday 11AM-7PM
(2, 1, '10:00', '14:00', 2), -- Monday 10AM-2PM
(2, 2, '16:00', '20:00', 2), -- Tuesday 4PM-8PM
(2, 3, '11:00', '15:00', 2), -- Wednesday 11AM-3PM
(2, 4, '17:00', '21:00', 2), -- Thursday 5PM-9PM
(2, 5, '14:00', '18:00', 2); -- Friday 2PM-6PM

-- Insert sample orders
INSERT INTO orders (order_number, store_id, customer_name, customer_phone, customer_address, special_notes, parcel_count, qr_codes, alerts, status, assigned_rider_id, customer_location, enter_code) VALUES
('ORD-001234', 1, 'John Customer', '+27 82 987 6543', '100 Oak Street, Cape Town', 'Ring doorbell twice', 2, '["QR001234567", "QR001234568"]', '["fragile items"]', 'assigned', 8, POINT(-33.9249, 18.4241), '9876'),
('ORD-001235', 1, 'Mary Johnson', '+27 83 876 5432', '200 Pine Avenue, Cape Town', 'Leave at gate', 1, '["QR001235567"]', '["18+ content"]', 'collected', 9, POINT(-33.9349, 18.4341), '8765'),
('ORD-001236', 2, 'Peter Smith', '+27 84 765 4321', '300 Elm Road, Cape Town', NULL, 3, '["QR001236567", "QR001236568", "QR001236569"]', '[]', 'in_transit', 10, POINT(-33.9149, 18.4141), '7654'),
('ORD-001237', 2, 'Lisa Brown', '+27 85 654 3210', '400 Maple Drive, Cape Town', 'Apartment 5B', 1, '["QR001237567"]', '["fragile items"]', 'delivered', 11, POINT(-33.9449, 18.4441), '6543');

-- Insert sample performance metrics
INSERT INTO performance_metrics (rider_id, store_id, date, orders_completed, avg_collection_time, avg_delivery_time, store_otd_score, velvoro_otd_score, customer_rating) VALUES
(8, 1, CURRENT_DATE - INTERVAL '1 day', 12, INTERVAL '4 minutes', INTERVAL '18 minutes', 95.5, 92.3, 4.8),
(9, 1, CURRENT_DATE - INTERVAL '1 day', 10, INTERVAL '3.5 minutes', INTERVAL '16 minutes', 97.2, 94.1, 4.9),
(10, 2, CURRENT_DATE - INTERVAL '1 day', 8, INTERVAL '5 minutes', INTERVAL '20 minutes', 89.1, 85.7, 4.6),
(11, 2, CURRENT_DATE - INTERVAL '1 day', 9, INTERVAL '4.2 minutes', INTERVAL '17 minutes', 93.8, 90.2, 4.7);

-- Insert sample violations
INSERT INTO violations (violation_type, rider_id, secondary_rider_id, description, reported_by, status, severity) VALUES
('multi_rider_proximity', 8, 9, 'Two riders within 500m during delivery completion', 6, 'pending', 'high'),
('flagged_road_usage', 10, NULL, 'Rider used blocked road on Main Street', 7, 'under_review', 'medium');

-- Insert sample escalations
INSERT INTO escalations (escalation_type, description, requested_by, related_violation_id, status, priority) VALUES
('elimination_request', 'Multi-rider violation requires elimination review', 3, 1, 'pending', 'high'),
('performance_issue', 'Store performance below 70% threshold for 3 days', 2, NULL, 'under_review', 'medium');

-- Insert sample blocked roads
INSERT INTO blocked_roads (road_name, reason, blocked_by) VALUES
('Main Street (Block 5-7)', 'Construction work', 3),
('Oak Avenue', 'Traffic accident', 4);

-- Insert sample customer feedback
INSERT INTO customer_feedback (order_id, rider_id, rating, feedback_text, feedback_type) VALUES
(4, 11, 5, 'Excellent service, very professional rider!', 'compliment'),
(2, 9, 4, 'Good delivery, arrived on time', 'general'),
(1, 8, 3, 'Rider was a bit late but polite', 'general');

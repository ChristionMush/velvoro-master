const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Database connection configuration
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/velvoro',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function runMigration() {
  const client = await pool.connect();
  
  try {
    console.log('Starting database migration for Controller Order Creation feature...');
    
    // Read the migration SQL file
    const migrationPath = path.join(__dirname, 'migrate-controller-order-creation.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await client.query('BEGIN');
    await client.query(migrationSQL);
    await client.query('COMMIT');
    
    console.log('Migration completed successfully!');
    
    // Verify the migration by checking if new tables exist
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('action_logs', 'pickup_monitors', 'store_settings')
      ORDER BY table_name
    `);
    
    console.log('New tables created:', result.rows.map(row => row.table_name));
    
    // Check if new columns were added to orders table
    const columnsResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'orders' 
      AND column_name IN ('title', 'description', 'pickup_location', 'qr_code_visible', 'customer_delivery_code', 'created_by')
      ORDER BY column_name
    `);
    
    console.log('New columns added to orders table:', columnsResult.rows.map(row => row.column_name));
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the migration
runMigration().catch(console.error);
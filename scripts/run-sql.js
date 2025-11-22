const { Pool } = require("pg")
const fs = require("fs")
const path = require("path")

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://localhost:5432/velvoro",
})

async function runSqlFile(filename) {
  try {
    const sqlPath = path.join(__dirname, filename)
    const sql = fs.readFileSync(sqlPath, "utf8")

    console.log(`Running ${filename}...`)
    await pool.query(sql)
    console.log(`✅ ${filename} executed successfully`)
  } catch (error) {
    console.error(`❌ Error running ${filename}:`, error.message)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

// Get filename from command line argument
const filename = process.argv[2]
if (!filename) {
  console.error("Please provide a SQL filename")
  process.exit(1)
}

runSqlFile(filename)

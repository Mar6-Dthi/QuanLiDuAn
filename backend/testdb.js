// test_db.js
require("dotenv").config();
const sql = require("mssql");

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_HOST,
  database: process.env.DB_NAME,
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
  port: parseInt(process.env.DB_PORT, 10),
};

async function testConnection() {
  try {
    const pool = await sql.connect(config);
    console.log("✅ Kết nối SQL Server thành công!");

    // thử query 1 bảng hệ thống
    const result = await pool.request().query("SELECT GETDATE() AS Now");
    console.log("⏰ DB Time:", result.recordset[0].Now);

    await pool.close();
  } catch (err) {
    console.error("❌ Lỗi kết nối SQL Server:", err);
  }
}

testConnection();

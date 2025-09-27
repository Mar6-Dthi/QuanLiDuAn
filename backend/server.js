// server.js
const express = require("express");
const cors = require("cors");
const sql = require("mssql");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Cấu hình SQL Server
const dbConfig = {
  user: "sa",
  password: "n22dccn030#130704",
  server: "localhost",
  database: "Warehouse",
  options: {
    encrypt: false,
    enableArithAbort: true,
  },
};

// Tạo pool kết nối
let pool;
const getPool = async () => {
  if (!pool) {
    pool = await sql.connect(dbConfig);
  }
  return pool;
};

// ===== API =====

// GET products
app.get("/api/products", async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query("SELECT * FROM Products");
    res.json(result.recordset);
  } catch (err) {
    console.error("SQL Error:", err);
    res
      .status(500)
      .json({ message: "Lỗi khi lấy sản phẩm", error: err.message });
  }
});

// POST products
app.post("/api/products", async (req, res) => {
  const { code, name, type, price, cost, stock, reorder } = req.body;
  if (!code || !name)
    return res
      .status(400)
      .json({ message: "Mã hàng và tên hàng là bắt buộc." });

  try {
    const pool = await getPool();
    const check = await pool
      .request()
      .input("code", sql.NVarChar, code)
      .query("SELECT * FROM Products WHERE product_code = @code");

    if (check.recordset.length > 0)
      return res.status(400).json({ message: "Mã hàng đã tồn tại." });

    await pool
      .request()
      .input("code", sql.NVarChar, code)
      .input("name", sql.NVarChar, name)
      .input("type", sql.NVarChar, type)
      .input("price", sql.Decimal(18, 2), price)
      .input("cost", sql.Decimal(18, 2), cost)
      .input("stock", sql.Int, stock)
      .input("reorder", sql.Int, reorder).query(`
        INSERT INTO Products 
        (product_code, product_name, category, price, cost_price, quantity, reorder_point, status, created_at)
        VALUES (@code, @name, @type, @price, @cost, @stock, @reorder, 1, GETDATE())
      `);

    res.status(201).json({ message: "Thêm sản phẩm thành công." });
  } catch (err) {
    console.error("SQL Error:", err);
    res
      .status(500)
      .json({ message: "Lỗi khi thêm sản phẩm.", error: err.message });
  }
});

// PUT products
app.put("/api/products/:code", async (req, res) => {
  const { code } = req.params;
  const { name, type, price, cost, stock, reorder } = req.body;

  try {
    const pool = await getPool();
    const check = await pool
      .request()
      .input("code", sql.NVarChar, code)
      .query("SELECT * FROM Products WHERE product_code = @code");

    if (check.recordset.length === 0)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });

    await pool
      .request()
      .input("code", sql.NVarChar, code)
      .input("name", sql.NVarChar, name)
      .input("type", sql.NVarChar, type)
      .input("price", sql.Decimal(18, 2), price)
      .input("cost", sql.Decimal(18, 2), cost)
      .input("stock", sql.Int, stock)
      .input("reorder", sql.Int, reorder).query(`
        UPDATE Products SET
        product_name = @name,
        category = @type,
        price = @price,
        cost_price = @cost,
        quantity = @stock,
        reorder_point = @reorder,
        updated_at = GETDATE()
        WHERE product_code = @code
      `);

    res.json({ message: "Cập nhật thành công." });
  } catch (err) {
    console.error("SQL Error:", err);
    res
      .status(500)
      .json({ message: "Lỗi khi cập nhật sản phẩm.", error: err.message });
  }
});

// DELETE products
app.delete("/api/products/:code", async (req, res) => {
  const { code } = req.params;

  try {
    const pool = await getPool();
    const check = await pool
      .request()
      .input("code", sql.NVarChar, code)
      .query("SELECT * FROM Products WHERE product_code = @code");

    if (check.recordset.length === 0)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });

    await pool
      .request()
      .input("code", sql.NVarChar, code)
      .query("DELETE FROM Products WHERE product_code = @code");

    res.json({ message: "Xóa thành công." });
  } catch (err) {
    console.error("SQL Error:", err);
    res
      .status(500)
      .json({ message: "Lỗi khi xóa sản phẩm.", error: err.message });
  }
});

// Khởi động server
app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);

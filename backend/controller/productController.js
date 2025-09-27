const { poolConnect, sql } = require("../db");

// Thêm sản phẩm
exports.createProduct = async (req, res) => {
  await poolConnect; // đảm bảo kết nối
  const { code, name, type, price, cost, stock, reorder } = req.body;

  try {
    const request = pool.request();
    await request
      .input("code", sql.VarChar(50), code)
      .input("name", sql.NVarChar(255), name)
      .input("type", sql.VarChar(50), type)
      .input("price", sql.Decimal(18, 2), price)
      .input("cost", sql.Decimal(18, 2), cost)
      .input("stock", sql.Int, stock)
      .input("reorder", sql.Int, reorder).query(`
        INSERT INTO Products (code, name, type, price, cost, stock, reorder)
        VALUES (@code, @name, @type, @price, @cost, @stock, @reorder)
      `);

    res.json({ success: true, message: "Thêm sản phẩm thành công!" });
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ success: false, message: "Lỗi khi thêm sản phẩm" });
  }
};

// Lấy tất cả sản phẩm
exports.getProducts = async (req, res) => {
  await poolConnect;
  try {
    const request = pool.request();
    const result = await request.query(
      `SELECT * FROM Products ORDER BY createdAt DESC`
    );
    res.json(result.recordset);
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ success: false, message: "Lỗi khi lấy dữ liệu" });
  }
};

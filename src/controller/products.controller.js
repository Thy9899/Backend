const connection = require("../util/db");

// ✅ GET ALL PRODUCTS (with creator info)
const getAll = async (req, res) => {
  try {
    const [results] = await connection.query(`
      SELECT * FROM products
      ORDER BY product_id DESC
    `);

    res.json({ list: results });
  } catch (err) {
    console.error("Error fetching products:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ✅ GET PRODUCT BY ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;

    const [results] = await connection.query(
      "SELECT * FROM products WHERE product_id = ?",
      [id]
    );

    if (results.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json(results[0]);
  } catch (err) {
    console.error("Error fetching product:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ✅ CREATE PRODUCT (with created_by)
const create = async (req, res) => {
  try {
    const { name, category, quantity, price, discount } = req.body;
    const image = req.file ? req.file.filename : null;

    // Validate
    if (!name || !category || !quantity || !price || discount === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // ✅ get username from JWT token middleware
    const created_by = req.user?.username || null;

    // Calculate
    const unit_price = price - (price * discount) / 100;
    const total = quantity * unit_price;

    const sql = `
      INSERT INTO products 
      (name, category, quantity, price, discount, unit_price, total, image, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await connection.query(sql, [
      name,
      category,
      quantity,
      price,
      discount,
      unit_price,
      total,
      image,
      created_by,
    ]);

    res.status(201).json({
      success: true,
      product_id: result.insertId,
      created_by,
      message: "Product created successfully",
    });
  } catch (err) {
    console.error("Error creating product:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ✅ UPDATE PRODUCT
const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, quantity, price, discount } = req.body;

    // Check if product exists
    const [existing] = await connection.query(
      "SELECT * FROM products WHERE product_id=?",
      [id]
    );

    if (existing.length === 0)
      return res.status(404).json({ error: "Product not found" });

    // ✅ Get username from JWT middleware
    const created_by = req.user?.username || null;

    const current = existing[0];
    const image = req.file ? req.file.filename : current.image;

    // Calculate new unit price and total
    const newQuantity = quantity ?? current.quantity;
    const newPrice = price ?? current.price;
    const newDiscount = discount ?? current.discount;

    const unit_price = newPrice - (newPrice * newDiscount) / 100;
    const total = newQuantity * unit_price;

    // ✅ Corrected SQL
    const sql = `
      UPDATE products 
      SET name=?, category=?, quantity=?, price=?, discount=?, unit_price=?, total=?, image=?, created_by=?
      WHERE product_id=?
    `;

    await connection.query(sql, [
      name || current.name,
      category || current.category,
      newQuantity,
      newPrice,
      newDiscount,
      unit_price,
      total,
      image,
      created_by,
      id,
    ]);

    res.json({ success: true, message: "Product updated successfully" });
  } catch (err) {
    console.error("Error updating product:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ✅ DELETE PRODUCT
const remove = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await connection.query(
      "DELETE FROM products WHERE product_id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json({ success: true, deletedId: id });
  } catch (err) {
    console.error("Error deleting product:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { getAll, getById, create, update, remove };

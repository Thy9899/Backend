const connection = require("../util/db");

const GetAll = async (req, res) => {
  try {
    const userId = req.user.customer_id; // comes from decoded JWT
    const [result] = await connection.query(
      "SELECT * FROM saved WHERE customer_id = ?",
      [userId]
    );
    res.json({ list: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

const create = async (req, res) => {
  try {
    const userId = req.user.customer_id;
    const { name, category, price, image } = req.body; // image is a URL string

    if (!name || !category || !price) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const sql = `
      INSERT INTO saved (customer_id, name, category, price, image)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await connection.query(sql, [
      userId,
      name,
      category,
      price,
      image, // image URL
    ]);

    res.status(201).json({
      success: true,
      saved_id: result.insertId,
      customer_id: userId,
      name,
      category,
      price,
      image, // URL already includes path
    });
  } catch (err) {
    console.error("Error creating saved product:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, price } = req.body;
    const image = req.file ? req.file.filename : null;

    // Validate required fields
    if (!name || !category || !price) {
      return res.status(400).json({ error: "All fields required" });
    }

    // Build dynamic SQL for optional image update
    let sql = `
      UPDATE saved
      SET name = ?, category = ?, price = ?
    `;
    const params = [name, category, price];

    if (image) {
      sql += `, image = ?`;
      params.push(image);
    }

    sql += ` WHERE saved_id = ?`;
    params.push(id);

    const [result] = await connection.query(sql, params);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json({
      success: true,
      updatedId: id, // ✅ fixed
      name,
      category,
      price,
      image: image ? `http://localhost:8000/saved_Images/${image}` : null, // ✅ adjust path
    });
  } catch (err) {
    console.error("Error updating saved product:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

const remove = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await connection.query(
      "DELETE FROM saved WHERE saved_id=?",
      [id]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ error: "Product not found" });

    res.json({ success: true, deletedId: id });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { GetAll, create, update, remove };

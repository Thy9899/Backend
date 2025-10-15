const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const connection = require("../util/db");

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const SALT_ROUNDS = 10;

// REGISTER
const register = async (req, res) => {
  try {
    const { email, username, password } = req.body;
    if (!email || !username || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    const [exists] = await connection.query(
      "SELECT admin_id FROM admin WHERE email=? OR username=?",
      [email, username]
    );
    if (exists.length > 0) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const [results] = await connection.query(
      "INSERT INTO admin (email, username, password) VALUES (?, ?, ?)",
      [email, username, hashedPassword]
    );

    res.status(201).json({
      admin_id: results.insertId,
      email,
      username,
      createdAt: new Date(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// LOGIN
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const [results] = await connection.query(
      "SELECT * FROM admin WHERE email = ?",
      [email]
    );

    if (results.length === 0)
      return res.status(401).json({ error: "Invalid email or password" });

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ error: "Invalid email or password" });

    const token = jwt.sign(
      {
        admin_id: user.admin_id,
        email: user.email,
        username: user.username,
        image: user.image,
        is_admin: user.is_admin || true,
      },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      user: {
        admin_id: user.admin_id,
        email: user.email,
        username: user.username,
        image: user.image,
        is_admin: user.is_admin || true,
      },
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// UPDATE ADMIN (with optional image upload)
const updateAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, username, password } = req.body;
    let imagePath = null;

    if (req.file) {
      imagePath = `/admin_Images/${req.file.filename}`;
    }

    // Check if admin exists
    const [existing] = await connection.query(
      "SELECT * FROM admin WHERE admin_id = ?",
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: "Admin not found" });
    }

    // Hash password if provided
    let hashedPassword = existing[0].password;
    if (password) {
      hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    }

    const updateFields = {
      email: email || existing[0].email,
      username: username || existing[0].username,
      password: hashedPassword,
      image: imagePath || existing[0].image,
    };

    await connection.query(
      "UPDATE admin SET email=?, username=?, password=?, image=? WHERE admin_id=?",
      [
        updateFields.email,
        updateFields.username,
        updateFields.password,
        updateFields.image,
        id,
      ]
    );

    res.json({
      message: "Admin updated successfully",
      admin: {
        admin_id: id,
        email: updateFields.email,
        username: updateFields.username,
        image: updateFields.image,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { register, login, updateAdmin };

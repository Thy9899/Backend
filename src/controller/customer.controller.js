const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const connection = require("../util/db");

const JWT_SECRET = "your-secret-key"; // TODO: put in .env
const SALT_ROUNDS = 10;

// REGISTER
const register = async (req, res) => {
  try {
    const { email, username, password } = req.body;
    if (!email || !username || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    // Check if user exists
    const [exists] = await connection.query(
      "SELECT customer_id FROM customer WHERE email=? OR username=?",
      [email, username]
    );
    if (exists.length > 0) {
      return res.status(409).json({ message: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Insert user
    const [results] = await connection.query(
      "INSERT INTO customer (email, username, password) VALUES (?, ?, ?)",
      [email, username, hashedPassword]
    );

    res.status(201).json({
      customer_id: results.insertcustomer_id,
      email,
      username,
      createAt: new Date(),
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
      "SELECT * FROM customer WHERE email = ?",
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
        customer_id: user.customer_id,
        email: user.email,
        username: user.username,
        picture: user.picture,
      },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      user: {
        customer_id: user.customer_id,
        email: user.email,
        username: user.username,
        picture: user.picture,
      },
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET PROFILE
const getProfile = async (req, res, next) => {
  try {
    const [rows] = await connection.query(
      "SELECT customer_id, username, email, picture, createAt FROM customer WHERE customer_id=?",
      [req.user.customer_id]
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "User not found" });

    const user = rows[0];
    if (user.picture) {
      user.picture = `http://localhost:8000/picture/${user.picture}`;
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

// UPDATE PROFILE
const update = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    let picture = req.file ? req.file.filename : null;

    const [rows] = await connection.query(
      "SELECT * FROM customer WHERE customer_id=?",
      [req.user.customer_id]
    );
    if (rows.length === 0)
      return res.status(404).json({ message: "User not found" });

    const current = rows[0];
    const newPassword = password
      ? await bcrypt.hash(password, SALT_ROUNDS)
      : current.password;
    const newUsername = username || current.username;
    const newEmail = email || current.email;
    const newProfilePic = picture || current.picture;

    await connection.query(
      "UPDATE customer SET username=?, email=?, password=?, picture=? WHERE customer_id=?",
      [newUsername, newEmail, newPassword, newProfilePic, req.user.customer_id]
    );

    res.json({
      message: "Profile updated",
      user: {
        customer_id: req.user.customer_id,
        username: newUsername,
        email: newEmail,
        picture: newProfilePic
          ? `http://localhost:8000/picture/${newProfilePic}`
          : null,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getProfile, update };

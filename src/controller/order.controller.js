const connection = require("../util/db");

const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
};

// --- CREATE ORDER (user only) ---
const create = async (req, res) => {
  let sql;
  try {
    const customerId = req.user.customer_id;
    const { items, paymentMethod, shippingAddress } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "No items provided" });
    }

    // Start transaction
    sql = await connection.getConnection();
    await sql.beginTransaction();

    let subtotal = 0;

    // Check stock and calculate subtotal
    for (const item of items) {
      const [rows] = await sql.query(
        "SELECT product_id, quantity, price FROM products WHERE product_id=? FOR UPDATE",
        [item.productId]
      );

      const product = rows[0];
      if (!product) {
        await sql.rollback();
        return res.status(404).json({
          message: "Product not found",
          productId: item.productId,
        });
      }

      if (product.quantity < item.quantity) {
        await sql.rollback();
        return res.status(400).json({
          message: "Insufficient stock",
          details: {
            productId: product.product_id,
            available: product.quantity,
            requested: item.quantity,
          },
        });
      }

      item.unitPrice = product.price;
      item.subtotal = product.price * item.quantity;
      subtotal += item.subtotal;
    }

    const total = subtotal; // Can add tax/shipping/discount

    // Insert order
    const [orderResult] = await sql.query(
      `INSERT INTO orders (customer_id, status, subtotal, total, payment_method, shipping_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        customerId,
        ORDER_STATUS.PENDING,
        subtotal,
        total,
        paymentMethod,
        JSON.stringify(shippingAddress ?? {}),
      ]
    );

    const orderId = orderResult.insertId;

    // Insert order items and update stock
    for (const item of items) {
      await sql.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.productId, item.quantity, item.unitPrice, item.subtotal]
      );

      await sql.query(
        "UPDATE products SET quantity = quantity - ? WHERE product_id=?",
        [item.quantity, item.productId]
      );
    }

    await sql.commit();

    // Fetch order and items
    const [orderRows] = await sql.query(
      "SELECT * FROM orders WHERE order_id=?",
      [orderId]
    );
    const [orderItems] = await sql.query(
      `SELECT oi.*, p.name, p.category, p.image
       FROM order_items oi
       JOIN products p ON oi.product_id = p.product_id
       WHERE oi.order_id=?`,
      [orderId]
    );

    res.status(201).json({
      message: "Order created",
      order: { ...orderRows[0], items: orderItems },
    });
  } catch (err) {
    if (sql) await sql.rollback();
    console.error("Error creating order:", err);
    res.status(500).json({ error: "Internal server error" });
  } finally {
    if (sql) sql.release();
  }
};

// --- GET MY ORDERS (user only) ---
const getMyOrders = async (req, res) => {
  try {
    const customerId = req.user.customer_id;
    const [orders] = await connection.query(
      "SELECT * FROM orders WHERE customer_id=? ORDER BY created_at DESC",
      [customerId]
    );

    for (const order of orders) {
      const [items] = await connection.query(
        `SELECT oi.*, p.name, p.category, p.image
         FROM order_items oi
         JOIN products p ON oi.product_id = p.product_id
         WHERE oi.order_id=?`,
        [order.order_id]
      );
      order.items = items;
    }

    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// --- GET SINGLE ORDER (user or admin) ---
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const [orders] = await connection.query(
      "SELECT * FROM orders WHERE order_id=?",
      [id]
    );
    if (orders.length === 0)
      return res.status(404).json({ error: "Order not found" });

    const order = orders[0];

    if (order.customer_id !== req.user.customer_id && !req.user.is_admin) {
      return res.status(403).json({ error: "Access denied" });
    }

    const [items] = await connection.query(
      `SELECT oi.*, p.name, p.category, p.image
       FROM order_items oi
       JOIN products p ON oi.product_id = p.product_id
       WHERE oi.order_id=?`,
      [id]
    );

    order.items = items;
    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { create, getMyOrders, getById };

const connection = require("../util/db");

const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
};

// GET ALL ORDERS (admin only)
const getAllOrders = async (req, res) => {
  try {
    if (!req.user.is_admin)
      return res.status(403).json({ error: "Access denied" });

    const [orders] = await connection.query(
      "SELECT * FROM orders ORDER BY created_at DESC"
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

// CONFIRM ORDER (admin only)
const confirmOrder = async (req, res) => {
  try {
    // 1. Authorization check
    if (!req.user.is_admin)
      return res.status(403).json({ error: "Access denied" });

    const { id } = req.params;
    // Assuming the admin's ID is available in req.user
    const adminId = req.user.username; // <-- Get the admin's ID

    // 2. Fetch the order
    const [orders] = await connection.query(
      "SELECT * FROM orders WHERE order_id=?",
      [id]
    );

    if (orders.length === 0)
      return res.status(404).json({ error: "Order not found" });

    const order = orders[0];

    // 3. Status check
    if (order.status === ORDER_STATUS.CONFIRMED)
      return res.status(400).json({ message: "Order already confirmed" });

    // 4. Update the order with status AND admin ID
    await connection.query(
      "UPDATE orders SET status=?, by_admin=? WHERE order_id=?",
      [
        ORDER_STATUS.CONFIRMED,
        adminId, // <-- Include the admin's ID in the update
        id,
      ]
    );

    // 5. Fetch order items
    const [items] = await connection.query(
      `SELECT oi.*, p.name, p.category, p.image
       FROM order_items oi
       JOIN products p ON oi.product_id = p.product_id
       WHERE oi.order_id=?`,
      [id]
    );

    // 6. Response
    res.json({
      message: "Order confirmed",
      // Include the adminId in the response object
      order: {
        ...order,
        status: ORDER_STATUS.CONFIRMED,
        by_admin: adminId, // <-- Add the admin ID to the response
        items,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// --- CANCEL ORDER (admin only) ---
const cancelOrder = async (req, res) => {
  try {
    // 1. Authorization check
    if (!req.user.is_admin)
      return res.status(403).json({ error: "Access denied" });

    const { id } = req.params;
    // Assuming the admin's ID is available in req.user
    const adminId = req.user.username; // <-- Get the admin's ID

    // 2. Fetch the order
    const [orders] = await connection.query(
      "SELECT * FROM orders WHERE order_id=?",
      [id]
    );

    if (orders.length === 0)
      return res.status(404).json({ error: "Order not found" });

    const order = orders[0];

    // 3. Status check
    if (order.status === ORDER_STATUS.CANCELLED)
      return res.status(400).json({ message: "Order already cancelled" });

    // 4. Update the order with status AND admin ID
    await connection.query(
      "UPDATE orders SET status=?, by_admin=? WHERE order_id=?",
      [
        ORDER_STATUS.CANCELLED,
        adminId, // <-- Include the admin's ID in the update
        id,
      ]
    );

    // 5. Fetch order items
    const [items] = await connection.query(
      `SELECT oi.*, p.name, p.category, p.image
       FROM order_items oi
       JOIN products p ON oi.product_id = p.product_id
       WHERE oi.order_id=?`,
      [id]
    );

    // 6. Response
    res.json({
      message: "Order cancelled",
      // Include the adminId in the response object
      order: {
        ...order,
        status: ORDER_STATUS.CANCELLED,
        by_admin: adminId, // <-- Add the admin ID to the response
        items,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { getAllOrders, confirmOrder, cancelOrder };

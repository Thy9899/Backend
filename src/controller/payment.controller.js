const connection = require("../util/db");

exports.createPayment = async (req, res) => {
  try {
    const customerId = req.user.customer_id;
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ message: "Order ID is required" });
    }

    // Check if order exists
    const [order] = await connection.query(
      "SELECT * FROM orders WHERE order_id = ? AND customer_id = ?",
      [orderId, customerId]
    );

    if (!order.length) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Simulate successful payment
    const paymentStatus = "paid";
    const paymentDate = new Date();

    // Update order status
    await connection.query(
      "UPDATE orders SET status = ?, payment_date = ? WHERE order_id = ?",
      [paymentStatus, paymentDate, orderId]
    );

    // Record payment (optional)
    await connection.query(
      `INSERT INTO payments (order_id, customer_id, amount, status, payment_date)
       VALUES (?, ?, ?, ?, ?)`,
      [orderId, customerId, order[0].total, paymentStatus, paymentDate]
    );

    res.json({
      message: "Payment successful",
      payment: {
        orderId,
        amount: order[0].total,
        status: paymentStatus,
        date: paymentDate,
      },
    });
  } catch (err) {
    console.error("Payment Error:", err);
    res.status(500).json({ message: "Error processing payment" });
  }
};

exports.getPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const [rows] = await connection.query(
      "SELECT * FROM payments WHERE order_id = ?",
      [orderId]
    );
    if (!rows.length)
      return res.status(404).json({ message: "Payment not found" });

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching payment info" });
  }
};

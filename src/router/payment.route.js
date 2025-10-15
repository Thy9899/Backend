const express = require("express");
const router = express.Router();
const paymentController = require("../controller/payment.controller");
const authenticateToken = require("../middleware/authMiddleware");

// Protect all payment routes
router.use(authenticateToken);

// POST /api/payments
router.post("/", paymentController.createPayment);

// GET /api/payments/:orderId
router.get("/:orderId", paymentController.getPaymentStatus);

module.exports = router;

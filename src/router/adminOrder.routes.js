const express = require("express");
const router = express.Router();
const adminOrderController = require("../controller/adminOrder.controller");
const authenticateToken = require("../middleware/authMiddleware");

router.use(authenticateToken); // Token required for all routes

// Admin routes
router.get("/", adminOrderController.getAllOrders);
router.put("/:id/confirm", adminOrderController.confirmOrder);
router.put("/:id/cancel", adminOrderController.cancelOrder);

module.exports = router;

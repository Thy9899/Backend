const express = require("express");
const router = express.Router();
const orderController = require("../controller/order.controller");
const authenticateToken = require("../middleware/authMiddleware");

router.use(authenticateToken);

// User routes
router.post("/", orderController.create);
router.get("/", orderController.getMyOrders);
router.get("/:id", orderController.getById);

module.exports = router;

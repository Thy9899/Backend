const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

// Serve images correctly
app.use(
  "/product_Images",
  express.static(path.join(__dirname, "public/product_Images"))
);
app.use(
  "/customer_Images",
  express.static(path.join(__dirname, "public/customer_Images"))
);
app.use(
  "/saved_Images",
  express.static(path.join(__dirname, "public/saved_Images"))
);
app.use(
  "/admin_Images",
  express.static(path.join(__dirname, "public/admin_Images"))
);

const customer = require("./src/router/customer.route");
const products = require("./src/router/products.route");
const savedRoutes = require("./src/router/saved.route");
const orderRoutes = require("./src/router/order.route");
const adminOrderRoutes = require("./src/router/adminOrder.routes");
const admin = require("./src/router/admin.route");
const paymentRoutes = require("./src/router/payment.route");

customer(app);
products(app);
app.use("/api/saved", savedRoutes);
app.use("/api/orders", orderRoutes);
app.use("/admin/orders", adminOrderRoutes);
admin(app);
app.use("/api/payments", paymentRoutes);

app.listen(8000, () => {
  console.log("Server is running on http://localhost:8000");
});

const productsController = require("../controller/products.controller");
const multer = require("multer");
const path = require("path");
const authenticateToken = require("../middleware/authMiddleware");

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "./public/product_Images"),
  filename: (req, file, cb) => cb(null, `${Date.now()}_${file.originalname}`),
});

const upload = multer({ storage });

const products = (app) => {
  app.get("/api/products", productsController.getAll);
  app.get("/api/products/:id", productsController.getById);

  // ✅ Only logged-in admin can create/update/delete
  app.post(
    "/api/products",
    authenticateToken,
    upload.single("image"),
    productsController.create
  );

  app.put(
    "/api/products/:id",
    authenticateToken,
    upload.single("image"),
    productsController.update
  );

  app.delete("/api/products/:id", authenticateToken, productsController.remove);
};

module.exports = products;

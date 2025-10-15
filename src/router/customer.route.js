const customerController = require("../controller/customer.controller");
const authenticateToken = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");

// Setup Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./public/customer_Images");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + file.fieldname + ext); // unique filename
  },
});

const upload = multer({ storage });

const customer = (app) => {
  // AUTH
  app.post("/api/register", customerController.register);
  app.post("/api/login", customerController.login);
  app.get("/api/profile", authenticateToken, customerController.getProfile);
  app.put(
    "/api/profile/:id",
    authenticateToken,
    upload.single("picture"), //firld database
    customerController.update
  );
  //app.delete("/api/customer/:id", authenticateToken, customerController.remove);
};

module.exports = customer;

const adminController = require("../controller/admin.controller");
const authenticateToken = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");

// Setup Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./public/admin_Images");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + file.fieldname + ext);
  },
});

const upload = multer({ storage });

const admin = (app) => {
  // AUTH
  app.post("/admin/register", adminController.register);
  app.post("/admin/login", adminController.login);

  // UPDATE ADMIN (with image upload)
  app.put(
    "/admin/:id",
    authenticateToken, // ✅ optional: protect route
    upload.single("image"), // ✅ handles file upload
    adminController.updateAdmin
  );
};

module.exports = admin;

const express = require("express");
const multer = require("multer");
const savedController = require("../controller/saved.controller");
const authenticateToken = require("../middleware/authMiddleware");
const path = require("path");

const router = express.Router();

// const upload = multer({ dest: "images/" });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./public/saved_Images");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + file.fieldname + ext); // unique filename
  },
});

const upload = multer({ storage });

// Get all saved items
router.get("/", authenticateToken, savedController.GetAll);

// Saved route
router.post("/", authenticateToken, savedController.create);

// Update a saved item
router.put(
  "/:id",
  authenticateToken,
  upload.single("image"),
  savedController.update
);

// Delete a saved item
router.delete("/:id", authenticateToken, savedController.remove);

module.exports = router;

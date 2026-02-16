const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const authMiddleware = require("../middleware/authMiddleware");

const {
  uploadJournalPDF,
  searchJournalPDF,
  downloadJournalPDF
} = require("../controllers/journalPdfController");

// -------------------- Routes --------------------

// Upload Journal PDF
router.post(
  "/upload",
  authMiddleware,
  upload.single("pdf"),
  uploadJournalPDF
);

// Search inside Journal PDFs
router.get(
  "/search",
  authMiddleware,
  searchJournalPDF
);

// Download Journal PDF (IMPORTANT)
router.get(
  "/download/:id",
  downloadJournalPDF
);


module.exports = router;

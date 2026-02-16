const mongoose = require("mongoose");

const journalPdfSchema = new mongoose.Schema({
  journalNumber: {
    type: String,
    required: true
  },
  journalDate: {
    type: Date,
    required: true
  },
  pdfUrl: {
    type: String,
    required: true
  },
  publicId: {
    type: String,
    required: true
  },
  resourceType: {   // ✅ ADD THIS
    type: String,
    required: true
  },
  extractedText: {
    type: String
  }
}, { timestamps: true });

journalPdfSchema.index({ extractedText: "text" });

module.exports = mongoose.model("JournalPDF", journalPdfSchema);

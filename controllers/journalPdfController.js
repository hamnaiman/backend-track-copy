const pdfParse = require("pdf-parse");
const Tesseract = require("tesseract.js");
const cloudinary = require("cloudinary").v2;
const JournalPDF = require("../models/journalPdfModel");
const uploadToCloudinary = require("../utils/cloudinaryUpload");
const axios = require("axios");

/* =====================================================
   Upload & Process Journal PDF
===================================================== */
exports.uploadJournalPDF = async (req, res) => {
  try {
    const { journalNumber, journalDate } = req.body;

    if (!journalNumber || !journalDate) {
      return res.status(400).json({
        success: false,
        message: "Journal number and journal date are required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "PDF file is required",
      });
    }

    const pdfBuffer = req.file.buffer;

    // Extract text
    const extractedText = await extractTextFromPDF(pdfBuffer);

    if (!extractedText || extractedText.length < 10) {
      return res.status(400).json({
        success: false,
        message:
          "Could not extract text from PDF. It may be scanned or corrupted.",
      });
    }

    // Upload PDF to Cloudinary
    const uploadResult = await uploadToCloudinary(pdfBuffer, "journal_pdfs");

    const journal = await JournalPDF.create({
      journalNumber,
      journalDate,
      pdfUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      resourceType: uploadResult.resource_type, // should be "raw"
      extractedText,
    });

    return res.status(201).json({
      success: true,
      message: "Journal PDF uploaded and indexed successfully",
      data: journal,
    });
  } catch (error) {
    console.error("Upload Journal PDF Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while uploading journal PDF",
    });
  }
};

/* =====================================================
   Robust Download Journal PDF
   (Streams directly from Cloudinary to avoid corruption)
===================================================== */
exports.downloadJournalPDF = async (req, res) => {
  try {
    const journal = await JournalPDF.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({
        success: false,
        message: "Journal not found",
      });
    }

    // Stream PDF from Cloudinary
    const response = await axios.get(journal.pdfUrl, { responseType: "stream" });

    // Set headers to force download
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="journal_${journal.journalNumber}.pdf"`
    );
    res.setHeader("Content-Type", "application/pdf");

    // Pipe PDF stream to client
    response.data.pipe(res);

    // Handle stream errors
    response.data.on("error", (err) => {
      console.error("Stream error:", err);
      res.status(500).end("Download failed due to a stream error.");
    });
  } catch (error) {
    console.error("Download Journal PDF Error:", error);
    return res.status(500).json({
      success: false,
      message: "Download failed",
    });
  }
};

/* =====================================================
   Extract Text from PDF (supports scanned PDFs with OCR)
===================================================== */
async function extractTextFromPDF(pdfBuffer) {
  try {
    const parsed = await pdfParse(pdfBuffer);
    const text = parsed?.text?.trim();

    if (text && text.length > 10) return text;

    console.log("Running OCR for scanned PDF...");

    const ocrResult = await Tesseract.recognize(pdfBuffer, "eng");
    return ocrResult?.data?.text?.trim() || "";
  } catch (err) {
    console.warn("Failed to extract text from PDF:", err.message);
    return "";
  }
}

/* =====================================================
   Search Journal PDFs
===================================================== */
exports.searchJournalPDF = async (req, res) => {
  try {
    const { keyword } = req.query;

    if (!keyword || keyword.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Search keyword is required",
      });
    }

    const results = await JournalPDF.find(
      { $text: { $search: keyword } },
      {
        score: { $meta: "textScore" },
        journalNumber: 1,
        journalDate: 1,
        pdfUrl: 1,
      }
    )
      .sort({ score: { $meta: "textScore" } })
      .lean();

    return res.status(200).json({
      success: true,
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("Search Journal PDF Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server error while searching journal PDFs",
    });
  }
};

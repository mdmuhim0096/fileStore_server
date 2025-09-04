const express = require("express");
const router = express.Router();
const multer = require("multer");
const cloudinary = require("../db/cloudinary"); // Make sure this exports cloudinary.v2
const File = require("../models/File");
const Safe = require("../models/Safe");
const mongoose = require("mongoose");

// Multer memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Helper: upload buffer to Cloudinary
const uploadToCloudinary = (buffer, folder = "uploads", resourceType) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType }, // auto detects image/video/raw
      (error, result) => {
        if (error) {
          console.error("Cloudinary error:", error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );
    stream.end(buffer);
  });
};

// -------------------------
// Upload Multiple Files
// -------------------------

router.post("/uploads", upload.array("files", 200), async (req, res) => {
  try {

    const { resourceType } = req.body;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    // Upload all files to Cloudinary

    const results = await Promise.all(
      req.files.map((file) => uploadToCloudinary(file.buffer, "my_app", resourceType))
    );

    // Prepare MongoDB document

    const fileDoc = new File({
      content: results.map((r) => ({
        contentType: r.resource_type === "image" ? "image" : "video",
        file: r.secure_url,
        publicId: r.public_id,
      })),
    });

    // Save to MongoDB

    await fileDoc.save();
    console.log("ok")
    res.status(200).json({ message: "success" });

  } catch (err) {
    console.error("Upload failed:", err);
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
});

// -------------------------
// Delete File
// -------------------------
// DELETE /files/:id/:publicId
router.post("/delete", async (req, res) => {
  try {
    const { id, publicId, resource_type, isSafe } = req.body;
    const contentId = new mongoose.Types.ObjectId(id);
    await cloudinary.uploader.destroy(publicId, { resource_type });

    if (isSafe === true) {
      const safeData = await Safe.findOne({ "content._id": contentId });
      await Safe.findByIdAndDelete(safeData.id);
    } else {
      await File.findOneAndUpdate({ "content._id": contentId }, {
        $pull: { content: { _id: contentId } }
      }, { new: true });
    }

    res.json({ success: true, message: "File deleted successfully" });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ success: false, error: "Failed to delete file" });
  }
});

// -------------------------
// Get All Files (Optional)
// -------------------------
router.get("/", async (req, res) => {
  try {
    const files = await File.find().select("content _id")
    res.json(files);
  } catch (err) {
    console.error("Fetch files error:", err);
    res.status(500).json({ error: "Failed to fetch files" });
  }
});


router.post("/safe", async (req, res) => {
  try {
    const { id } = req.body;

    // Convert string id to ObjectId
    const contentId = new mongoose.Types.ObjectId(id);

    const fileDoc = await File.findOne({ "content._id": contentId });
    if (!fileDoc) {
      return res.status(404).json({ message: "File not found" });
    }


    const actualData = fileDoc.content.find(c => c._id.equals(contentId));
    if (!actualData) {
      return res.status(404).json({ message: "Content not found" });
    }

    const newSafe = new Safe({
      content: [
        {
          contentType: actualData.contentType,
          file: actualData.file,
          publicId: actualData.publicId
        }
      ]
    });
    await newSafe.save();

    await File.findOneAndUpdate(
      { "content._id": contentId },
      { $pull: { content: { _id: contentId } } },
      { new: true }
    );

    res.status(200).json({ message: "Content moved to Safe successfully" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});


router.post("/unsafe", async (req, res) => {
  try {
    const { id } = req.body;

    const contentId = new mongoose.Types.ObjectId(id);

    const forUnSafeData = await Safe.findOne({ "content._id": contentId });

    const actualData = forUnSafeData.content[0];
    if (!actualData) return res.status(404).json({ message: "file not found 404" });

    const newUnsafeData = new File({
      content: [{
        contentType: actualData.contentType,
        file: actualData.file,
        publicId: actualData.publicId
      }]
    });

    await newUnsafeData.save();
    await Safe.findByIdAndDelete(forUnSafeData.id);
    console.log("success");
    res.status(200).json({ message: "succces" })

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
})


router.get("/safe", async (req, res) => {
  try {

    const data = await Safe.find();
    if (!data) {
      return res.status(404).json({ message: "data not found" });
    }
    res.status(200).json({ message: "here is your data", data });

  } catch (error) {
    console.error(error.message);
    res.status(500).json({ error: "internal server error" });
  }
})


module.exports = router;

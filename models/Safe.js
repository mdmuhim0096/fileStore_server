const mongoose = require("mongoose");

const safeFileSchema = new mongoose.Schema({
    content: [{
        contentType: {
            type: String,
            required: true,
            enum: ["image", "video"]
        },
        file: {
            type: String, // Cloudinary URL
            required: true
        },
        publicId: {
            type: String, // Cloudinary public_id
            required: true
        }
    }]
})


const safeFile = mongoose.model("safe", safeFileSchema);
module.exports = safeFile;
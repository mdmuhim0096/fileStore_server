const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({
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
});

module.exports = mongoose.model("File", fileSchema);

const mongoose = require("mongoose");

mongoose.connect("mongodb+srv://muhim:muhim765@cluster0.lghriwg.mongodb.net/drive");
const db = mongoose.connection;
db.on("connected", () => {console.log("connected")});
    
module.exports = db;
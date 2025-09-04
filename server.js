// packages
const express = require("express");
const db = require("./db/db");
const app = express();
const cors = require("cors");

// middleware
app.use(cors());
app.use(express.json());

// router
const FileRouter = require("./route/files");
app.use("/api/file", FileRouter);

const PORT = 4000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
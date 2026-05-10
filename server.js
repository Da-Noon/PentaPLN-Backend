import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from "./src/config/db.js";
import dataRoutes from "./src/routes/dataRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "http://localhost:5173";

const REQUEST_SIZE_LIMIT = '100mb';

app.use(express.json({ limit: REQUEST_SIZE_LIMIT }));
app.use(express.urlencoded({ limit: REQUEST_SIZE_LIMIT, extended: true }));

app.use(cors({
    origin: ALLOWED_ORIGIN,
    credentials: true
}));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use("/api/user", userRoutes);
app.use("/api/data", dataRoutes);

app.use((error, req, res, next) => {
    if (error) {
        console.error('Upload error:', error);
        return res.status(400).json({ 
            message: error.message || 'Upload gagal!' 
        });
    }
    next();
});

app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

const startServer = async () => {
    try {
        await connectDB();
        app.listen(PORT, () => {
            console.log(`Server started on port: ${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
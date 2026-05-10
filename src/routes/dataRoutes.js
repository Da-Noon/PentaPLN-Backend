import express from "express";
import { 
    deleteData, 
    getAllData, 
    getDatabyId, 
    postData, 
    putData, 
    deleteUploadFile, 
    downloadFile, 
    downloadMergedPDF,
    downloadMergedPDFWithProfile,
    downloadProfilePDF
} from "../controller/dataController.js";
import { upload } from "../config/upload.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

const uploadFields = upload.fields([
    { name: 'foto', maxCount: 1 },
    { name: 'files', maxCount: 50 }
]);

router.get("/", authenticateToken, getAllData);
router.get("/:id", authenticateToken, getDatabyId);

router.post("/", authenticateToken, uploadFields, postData);
router.put("/:id", authenticateToken, uploadFields, putData);
router.delete("/:id", authenticateToken, deleteData);

router.delete("/:id/files/:fileId", authenticateToken, deleteUploadFile);

router.get("/:id/files/:fileId/download", authenticateToken, downloadFile);

router.get("/:id/pdf/merged", authenticateToken, downloadMergedPDF);
router.get("/:id/pdf/complete", authenticateToken, downloadMergedPDFWithProfile);
router.get("/:id/pdf/profile", authenticateToken, downloadProfilePDF);

export default router;
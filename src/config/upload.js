import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOAD_BASE_PATH = path.join(__dirname, '../../uploads');
const MAX_FILE_SIZE = 100 * 1024 * 1024;
const MAX_FILES = 50;

const ALLOWED_IMAGE_TYPES = /jpeg|jpg|png|gif|webp/;
const ALLOWED_PDF_TYPE = 'application/pdf';

const ensureUploadDirExists = (uploadPath) => {
    if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
    }
};

const generateUniqueFileName = (originalName) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(originalName);
    return uniqueSuffix + ext;
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const nip = req.body.nip || 'temp';
        const uploadPath = path.join(UPLOAD_BASE_PATH, nip);
        
        ensureUploadDirExists(uploadPath);
        
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const prefix = file.fieldname === 'foto' ? 'foto-profil-' : 'dokumen-';
        const uniqueName = prefix + generateUniqueFileName(file.originalname);
        
        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    if (file.fieldname === 'foto') {
        const extname = ALLOWED_IMAGE_TYPES.test(path.extname(file.originalname).toLowerCase());
        const mimetype = ALLOWED_IMAGE_TYPES.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Foto profil harus berupa gambar (JPEG, JPG, PNG, GIF, WEBP)!'));
        }
    } else if (file.fieldname === 'files') {
        const isPDF = file.mimetype === ALLOWED_PDF_TYPE;
        const extname = path.extname(file.originalname).toLowerCase() === '.pdf';

        if (isPDF && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Dokumen harus berupa file PDF!'));
        }
    } else {
        cb(new Error('Field tidak valid!'));
    }
};

export const upload = multer({
    storage: storage,
    limits: { 
        fileSize: MAX_FILE_SIZE,
        files: MAX_FILES
    },
    fileFilter: fileFilter
});

export const deletePegawaiFolder = (nip) => {
    const folderPath = path.join(UPLOAD_BASE_PATH, nip);
    
    if (fs.existsSync(folderPath)) {
        try {
            fs.rmSync(folderPath, { recursive: true, force: true });
            console.log('Folder berhasil dihapus:', folderPath);
            return true;
        } catch (err) {
            console.error('Error menghapus folder:', err);
            return false;
        }
    } else {
        console.log('Folder tidak ditemukan:', folderPath);
        return false;
    }
};

export const deleteFile = (filePath) => {
    const fullPath = filePath.startsWith('/') 
        ? path.join(__dirname, '../../', filePath)
        : path.join(UPLOAD_BASE_PATH, filePath);
    
    if (fs.existsSync(fullPath)) {
        try {
            fs.unlinkSync(fullPath);
            console.log('File berhasil dihapus:', fullPath);
            return true;
        } catch (err) {
            console.error('Error menghapus file:', err);
            return false;
        }
    } else {
        console.log('File tidak ditemukan:', fullPath);
        return false;
    }
};
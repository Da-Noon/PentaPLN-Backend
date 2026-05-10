import dataPegawai from "../models/dataPegawai.js";
import { deletePegawaiFolder, deleteFile } from "../config/upload.js";
import { generateProfilePDF } from "../utils/generateProfilePDF.js";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PDFDocument } from 'pdf-lib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEMP_DIR = path.join(__dirname, '../../uploads/temp');

const ensureTempDirExists = () => {
    if (!fs.existsSync(TEMP_DIR)) {
        fs.mkdirSync(TEMP_DIR, { recursive: true });
    }
};

const cleanupTempFile = (filePath) => {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.warn('Could not delete temp file:', error);
    }
};

export const getAllData = async (req, res) => {
    try {
        const datas = await dataPegawai.find().sort({ nama: 1 });
        res.json({ datas });
    } catch (error) {
        console.error("Error getting the Datas:", error);
        res.status(500).json({ message: "Internal Error" });
    }
};

export const getDatabyId = async (req, res) => {
    try {
        const data = await dataPegawai.findById(req.params.id);
        
        if (!data) {
            return res.status(404).json({ message: "No data specified" });
        }
        
        res.json({ data });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal Error" });
    }
};

export const postData = async (req, res) => {
    try {
        const { nama, nip, jabatan, unit, status } = req.body;
        
        if (!nama || !nip || !jabatan || !unit) {
            return res.status(400).json({ message: "Semua field wajib diisi!" });
        }
        
        const existingPegawai = await dataPegawai.findOne({ nip });
        if (existingPegawai) {
            if (req.files) {
                const allFiles = [
                    ...(req.files.foto || []),
                    ...(req.files.files || [])
                ];
                allFiles.forEach(file => {
                    deleteFile(`/uploads/${nip}/${file.filename}`);
                });
            }
            deletePegawaiFolder(nip);
            
            return res.status(400).json({ message: "NIP sudah terdaftar!" });
        }
        
        const foto = req.files?.foto?.[0]
            ? `/uploads/${nip}/${req.files.foto[0].filename}` 
            : '';
        
        const uploadFiles = req.files?.files
            ? req.files.files.map((file, index) => ({
                namaFile: file.filename,
                originalName: file.originalname,
                path: `/uploads/${nip}/${file.filename}`,
                size: file.size,
                mimetype: file.mimetype,
                order: index
            }))
            : [];

        const newPegawai = new dataPegawai({ 
            nama, 
            nip, 
            jabatan, 
            unit, 
            foto, 
            status: parseInt(status),
            uploadFiles
        });

        const savedNewPegawai = await newPegawai.save();
        
        res.status(201).json({ 
            message: "Data Pegawai Save successfully", 
            savedNewPegawai 
        });
        
    } catch (error) {
        console.error("ERROR in postData:", error);
        
        if (req.body.nip) {
            try {
                deletePegawaiFolder(req.body.nip);
            } catch (cleanupError) {
                console.error('Error during cleanup:', cleanupError);
            }
        }
        
        res.status(500).json({ 
            message: "Data Pegawai cannot be added",
            error: error.message 
        });
    }
};

export const putData = async (req, res) => {
    try {
        const { nama, nip, jabatan, unit, status, fileOrder } = req.body;
        
        const oldData = await dataPegawai.findById(req.params.id);
        if (!oldData) {
            return res.status(404).json({ message: "No data specified to be updated" });
        }

        let foto = oldData.foto;
        let uploadFiles = [...(oldData.uploadFiles || [])];

        if (oldData.nip !== nip) {
            const existingPegawai = await dataPegawai.findOne({ 
                nip: nip,
                _id: { $ne: req.params.id }
            });
            
            if (existingPegawai) {
                return res.status(400).json({ message: "NIP sudah terdaftar!" });
            }

            const oldFolderPath = path.join(__dirname, '../../uploads', oldData.nip);
            const newFolderPath = path.join(__dirname, '../../uploads', nip);
            
            if (fs.existsSync(oldFolderPath)) {
                try {
                    fs.renameSync(oldFolderPath, newFolderPath);
                    
                    foto = foto ? foto.replace(`/uploads/${oldData.nip}/`, `/uploads/${nip}/`) : foto;
                    uploadFiles = uploadFiles.map(file => ({
                        ...file,
                        path: file.path.replace(`/uploads/${oldData.nip}/`, `/uploads/${nip}/`)
                    }));
                } catch (renameError) {
                    console.error('Error renaming folder:', renameError);
                    return res.status(500).json({ message: "Gagal mengubah folder NIP" });
                }
            }
        }

        if (req.files?.foto?.[0]) {
            if (oldData.foto) {
                deleteFile(oldData.foto);
            }
            
            const fotoFile = req.files.foto[0];
            foto = `/uploads/${nip}/${fotoFile.filename}`;
        }

        if (req.files?.files?.length > 0) {
            const newFiles = req.files.files.map((file, index) => ({
                namaFile: file.filename,
                originalName: file.originalname,
                path: `/uploads/${nip}/${file.filename}`,
                size: file.size,
                mimetype: file.mimetype,
                uploadedAt: new Date(),
                order: uploadFiles.length + index
            }));
            
            uploadFiles = [...uploadFiles, ...newFiles];
        }

        if (fileOrder) {
            try {
                const orderArray = JSON.parse(fileOrder);
                uploadFiles = uploadFiles.map(file => {
                    const orderData = orderArray.find(o => o._id === file._id.toString());
                    return orderData ? { ...file, order: orderData.order } : file;
                });
            } catch (e) {
                console.error('Error parsing fileOrder:', e);
            }
        }

        const updatedData = await dataPegawai.findByIdAndUpdate(
            req.params.id, 
            { 
                nama, 
                nip, 
                jabatan, 
                unit, 
                foto, 
                status: parseInt(status),
                uploadFiles 
            }, 
            { new: true }
        );

        if (!updatedData) {
            return res.status(404).json({ message: "Data tidak ditemukan" });
        }

        res.json({ 
            message: "Data successfully changed", 
            updatedData 
        });

    } catch (error) {
        console.error("ERROR in putData:", error);
        
        res.status(500).json({ 
            message: "Data Pegawai failed to change",
            error: error.message 
        });
    }
};

export const deleteData = async (req, res) => {
    try {
        const deletedData = await dataPegawai.findByIdAndDelete(req.params.id);

        if (!deletedData) {
            return res.status(404).json({ message: "No data specified to be deleted" });
        }

        const folderDeleted = deletePegawaiFolder(deletedData.nip);
        
        if (!folderDeleted) {
            console.log('Folder tidak ditemukan atau sudah terhapus:', deletedData.nip);
        }

        res.json({ 
            message: "Data successfully deleted", 
            deletedData 
        });
        
    } catch (error) {
        console.error("Error deleting data:", error);
        res.status(500).json({ 
            message: "Internal server error",
            error: error.message 
        });
    }
};

export const deleteUploadFile = async (req, res) => {
    try {
        const { id, fileId } = req.params;
        
        const pegawai = await dataPegawai.findById(id);
        if (!pegawai) {
            return res.status(404).json({ message: "Pegawai tidak ditemukan" });
        }
        
        const fileToDelete = pegawai.uploadFiles.find(f => f._id.toString() === fileId);
        if (!fileToDelete) {
            return res.status(404).json({ message: "File tidak ditemukan" });
        }
        
        const fileDeleted = deleteFile(fileToDelete.path);
        
        if (!fileDeleted) {
            console.log('File tidak ditemukan di storage');
        }
        
        pegawai.uploadFiles = pegawai.uploadFiles.filter(f => f._id.toString() !== fileId);
        await pegawai.save();
        
        res.json({ 
            message: "File berhasil dihapus", 
            pegawai 
        });
        
    } catch (error) {
        console.error("Error deleting file:", error);
        res.status(500).json({ 
            message: "Internal server error",
            error: error.message 
        });
    }
};

export const downloadFile = async (req, res) => {
    try {
        const { id, fileId } = req.params;
        
        const pegawai = await dataPegawai.findById(id);
        if (!pegawai) {
            return res.status(404).json({ message: "Pegawai tidak ditemukan" });
        }
        
        const file = pegawai.uploadFiles.find(f => f._id.toString() === fileId);
        if (!file) {
            return res.status(404).json({ message: "File tidak ditemukan" });
        }
        
        const filePath = path.join(__dirname, '../../', file.path);
        res.download(filePath, file.originalName);
    } catch (error) {
        console.error("Error downloading file:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const downloadMergedPDF = async (req, res) => {
    try {
        const pegawai = await dataPegawai.findById(req.params.id);
        if (!pegawai) {
            return res.status(404).json({ message: "Pegawai tidak ditemukan" });
        }
        
        if (!pegawai.uploadFiles || pegawai.uploadFiles.length === 0) {
            return res.status(404).json({ message: "Tidak ada PDF untuk digabungkan" });
        }

        const sortedFiles = [...pegawai.uploadFiles].sort((a, b) => (a.order || 0) - (b.order || 0));
        const mergedPdf = await PDFDocument.create();

        for (const file of sortedFiles) {
            const filePath = path.join(__dirname, '../../', file.path);
            
            if (!fs.existsSync(filePath)) {
                console.warn(`File not found: ${filePath}`);
                continue;
            }

            try {
                const pdfBytes = fs.readFileSync(filePath);
                const pdf = await PDFDocument.load(pdfBytes);
                const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                copiedPages.forEach((page) => mergedPdf.addPage(page));
            } catch (err) {
                console.error(`Error merging PDF ${file.originalName}:`, err);
            }
        }

        const mergedPdfBytes = await mergedPdf.save();
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${pegawai.nip}_${pegawai.nama}_merged.pdf"`);
        res.send(Buffer.from(mergedPdfBytes));

    } catch (error) {
        console.error("Error merging PDFs:", error);
        res.status(500).json({ message: "Gagal menggabungkan PDF" });
    }
};

export const downloadMergedPDFWithProfile = async (req, res) => {
    try {
        const pegawai = await dataPegawai.findById(req.params.id);
        if (!pegawai) {
            return res.status(404).json({ message: "Pegawai tidak ditemukan" });
        }

        ensureTempDirExists();

        const profilePDFPath = path.join(TEMP_DIR, `profile_${pegawai.nip}_${Date.now()}.pdf`);
        
        await generateProfilePDF(pegawai, profilePDFPath);

        const mergedPdf = await PDFDocument.create();

        try {
            const profilePdfBytes = fs.readFileSync(profilePDFPath);
            const profilePdf = await PDFDocument.load(profilePdfBytes);
            const profilePages = await mergedPdf.copyPages(profilePdf, profilePdf.getPageIndices());
            profilePages.forEach((page) => mergedPdf.addPage(page));
        } catch (err) {
            console.error('Error adding profile page:', err);
        }

        if (pegawai.uploadFiles && pegawai.uploadFiles.length > 0) {
            const sortedFiles = [...pegawai.uploadFiles].sort((a, b) => (a.order || 0) - (b.order || 0));

            for (const file of sortedFiles) {
                const filePath = path.join(__dirname, '../../', file.path);
                
                if (!fs.existsSync(filePath)) {
                    console.warn(`File not found: ${filePath}`);
                    continue;
                }

                try {
                    const pdfBytes = fs.readFileSync(filePath);
                    const pdf = await PDFDocument.load(pdfBytes);
                    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                    copiedPages.forEach((page) => mergedPdf.addPage(page));
                } catch (err) {
                    console.error(`Error merging PDF ${file.originalName}:`, err);
                }
            }
        }

        const mergedPdfBytes = await mergedPdf.save();

        cleanupTempFile(profilePDFPath);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${pegawai.nip}_${pegawai.nama}_complete.pdf"`);
        res.send(Buffer.from(mergedPdfBytes));

    } catch (error) {
        console.error("Error merging PDFs with profile:", error);
        res.status(500).json({ message: "Gagal menggabungkan PDF" });
    }
};

export const downloadProfilePDF = async (req, res) => {
    try {
        const pegawai = await dataPegawai.findById(req.params.id);
        if (!pegawai) {
            return res.status(404).json({ message: "Pegawai tidak ditemukan" });
        }

        ensureTempDirExists();

        const profilePDFPath = path.join(TEMP_DIR, `profile_${pegawai.nip}_${Date.now()}.pdf`);
        
        await generateProfilePDF(pegawai, profilePDFPath);

        res.download(profilePDFPath, `${pegawai.nip}_${pegawai.nama}_profile.pdf`, (err) => {
            cleanupTempFile(profilePDFPath);

            if (err && !res.headersSent) {
                console.error('Error sending profile PDF:', err);
                res.status(500).json({ message: 'Error sending PDF' });
            }
        });

    } catch (error) {
        console.error("Error generating profile PDF:", error);
        res.status(500).json({ message: "Gagal membuat PDF profil" });
    }
};

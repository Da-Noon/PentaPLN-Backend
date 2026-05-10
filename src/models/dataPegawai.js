import mongoose from "mongoose";

const pegawai = new mongoose.Schema (
    {
        nama: {
            type: String,
            required: true,
        },
        nip: {
            type: String,
            required: true,
            unique: true,
        },
        jabatan: {
            type: String,
            required: true,
        },
        unit: {
            type: String,
            required: true,
        },
        foto: {
            type: String,
            required: false,
        },
        status: {
            type: Number,
            enum: [0, 1],
            required: true,
            default: 1,
        },
        uploadFiles: [{
            namaFile: {
                type: String,
                required: true
            },
            originalName: {
                type: String,
                required: true
            },
            path: {
                type: String,
                required: true
            },
            size: {
                type: Number,
                required: true
            },
            mimetype: {
                type: String,
                required: true
            },
            uploadedAt: {
                type: Date,
                default: Date.now
            }
        }],
        pdfPath: {
            type: String,
            required: false
        }
    },
    {
        timestamps: true
    }
);

const dataPegawai = mongoose.model("DataPegawai", pegawai);

export default dataPegawai;
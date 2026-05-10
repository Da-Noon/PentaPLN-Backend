import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PDF_CONFIG = {
    size: 'A4',
    margins: { top: 50, bottom: 50, left: 50, right: 50 }
};

const COLORS = {
    background: '#E8F4F8',
    black: '#000000',
    darkGray: '#333333',
    gray: '#666666',
    blue: '#0066CC'
};

const FONTS = {
    bold: 'Helvetica-Bold',
    regular: 'Helvetica'
};

const LAYOUT = {
    image: {
        width: 200,
        height: 250,
        yPosition: 100
    },
    title: {
        fontSize: 28,
        yPosition: 380
    },
    separator: {
        yPosition: 420,
        startX: 150
    },
    dataFields: {
        startY: 450,
        lineHeight: 35,
        labelFontSize: 14
    },
    footer: {
        fontSize: 10,
        textY: 80,
        dateY: 60
    }
};

const getImagePath = (pegawaiData) => {
    const defaultPath = path.join(__dirname, '../../public/placeholder.png');
    
    if (!pegawaiData.foto) {
        return defaultPath;
    }
    
    const photoPath = path.join(__dirname, '../../', pegawaiData.foto);
    return fs.existsSync(photoPath) ? photoPath : defaultPath;
};

const addBackground = (doc) => {
    doc.rect(0, 0, doc.page.width, doc.page.height)
       .fill(COLORS.background);
};

const addImage = (doc, imagePath) => {
    const { width, height, yPosition } = LAYOUT.image;
    const imageX = (doc.page.width - width) / 2;

    try {
        doc.image(imagePath, imageX, yPosition, {
            width: width,
            height: height,
            align: 'center'
        });
    } catch (error) {
        console.warn('Error loading image:', error.message);
    }
};

const addTitle = (doc, nama) => {
    const { fontSize, yPosition } = LAYOUT.title;
    
    doc.fontSize(fontSize)
       .fillColor(COLORS.black)
       .font(FONTS.bold)
       .text(nama.toUpperCase(), 50, yPosition, {
           align: 'center',
           width: doc.page.width - 100
       });
};

const addSeparatorLine = (doc) => {
    const { yPosition, startX } = LAYOUT.separator;
    const endX = doc.page.width - startX;
    
    doc.moveTo(startX, yPosition)
       .lineTo(endX, yPosition)
       .strokeColor(COLORS.blue)
       .lineWidth(2)
       .stroke();
};

const addDataFields = (doc, pegawaiData) => {
    const { startY, lineHeight, labelFontSize } = LAYOUT.dataFields;
    
    const dataFields = [
        { label: 'NIP', value: pegawaiData.nip },
        { label: 'Jabatan', value: pegawaiData.jabatan },
        { label: 'Unit', value: pegawaiData.unit },
        { label: 'Status', value: pegawaiData.status === 1 ? 'AKTIF' : 'NON-AKTIF' }
    ];

    let yPosition = startY;

    dataFields.forEach((field) => {
        doc.fontSize(labelFontSize)
           .fillColor(COLORS.darkGray)
           .font(FONTS.bold)
           .text(`${field.label} :`, 100, yPosition, {
               continued: true,
               width: 150
           });

        doc.font(FONTS.regular)
           .fillColor(COLORS.black)
           .text(` ${field.value}`, {
               align: 'left'
           });

        yPosition += lineHeight;
    });
};

const addFooter = (doc) => {
    const { fontSize, textY, dateY } = LAYOUT.footer;
    const currentDate = new Date().toLocaleDateString('id-ID');
    
    doc.fontSize(fontSize)
       .fillColor(COLORS.gray)
       .font(FONTS.regular)
       .text('PT PLN (Persero) - Sistem Pengarsipan Data', 50, doc.page.height - textY, {
           align: 'center',
           width: doc.page.width - 100
       });

    doc.text(`Generated on ${currentDate}`, 50, doc.page.height - dateY, {
        align: 'center',
        width: doc.page.width - 100
    });
};

export const generateProfilePDF = async (pegawaiData, outputPath) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument(PDF_CONFIG);
            const writeStream = fs.createWriteStream(outputPath);
            
            doc.pipe(writeStream);

            addBackground(doc);

            const imagePath = getImagePath(pegawaiData);
            addImage(doc, imagePath);

            addTitle(doc, pegawaiData.nama);
            addSeparatorLine(doc);
            addDataFields(doc, pegawaiData);
            addFooter(doc);

            doc.end();

            writeStream.on('finish', () => {
                console.log('Profile PDF generated:', outputPath);
                resolve(outputPath);
            });

            writeStream.on('error', (err) => {
                console.error('Error writing PDF:', err);
                reject(err);
            });

        } catch (error) {
            console.error('Error generating profile PDF:', error);
            reject(error);
        }
    });
};
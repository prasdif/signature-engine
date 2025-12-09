const { PDFDocument, rgb } = require('pdf-lib');
const crypto = require('crypto');
const AuditLog = require('../models/AuditLog');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// In-memory or file storage is needed. For simplicity in prototype, we might save files to disk.
const UPLOADS_DIR = path.join(__dirname, '../uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);

let currentPdfBuffer = null; // Storing the active PDF in memory for the prototype demo
let currentPdfName = 'contract.pdf';

exports.uploadPdf = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
        currentPdfBuffer = req.file.buffer;
        currentPdfName = req.file.originalname;
        // Calculate hash
        const hash = crypto.createHash('sha256').update(currentPdfBuffer).digest('hex');

        res.json({ message: 'PDF uploaded', id: 'temp-id', pageCount: 1 }); // Simplification
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to upload PDF' });
    }
};

exports.signPdf = async (req, res) => {
    try {
        const { signatureImage, coordinates } = req.body;

        if (!currentPdfBuffer) return res.status(400).json({ error: 'No PDF uploaded yet' });

        const pdfDoc = await PDFDocument.load(currentPdfBuffer);
        const pages = pdfDoc.getPages();
        const coords = JSON.parse(coordinates);

        const pageIndex = coords.pageIndex || 0;
        const page = pages[pageIndex];

        const pageWidth = page.getWidth();
        const pageHeight = page.getHeight();

        let boxX, boxY, boxW, boxH;

        if (coords.xPercent !== undefined) {
            boxW = (coords.widthPercent / 100) * pageWidth;
            boxH = (coords.heightPercent / 100) * pageHeight;
            boxX = (coords.xPercent / 100) * pageWidth;

            // Top-Left Y from frontend converted to Bottom-Left Y for PDF
            // Frontend sends yPercent from Top.
            const boxTopDistance = (coords.yPercent / 100) * pageHeight;
            boxY = pageHeight - boxTopDistance - boxH;
        } else {
            // Fallback
            boxW = coords.width;
            boxH = coords.height;
            boxX = coords.x;
            boxY = coords.y;
        }

        const signatureBytes = Buffer.from(signatureImage.split(',')[1], 'base64');
        let signatureImageEmbed;
        if (signatureImage.startsWith('data:image/png')) {
            signatureImageEmbed = await pdfDoc.embedPng(signatureBytes);
        } else {
            signatureImageEmbed = await pdfDoc.embedJpg(signatureBytes);
        }

        const { width, height } = signatureImageEmbed.scale(1);

        // Calculate aspect ratio to fit in the box
        const scaleX = boxW / width;
        const scaleY = boxH / height;
        const scale = Math.min(scaleX, scaleY);

        const newWidth = width * scale;
        const newHeight = height * scale;

        // Center within box
        const finalX = boxX + (boxW - newWidth) / 2;
        const finalY = boxY + (boxH - newHeight) / 2;

        page.drawImage(signatureImageEmbed, {
            x: finalX,
            y: finalY,
            width: newWidth,
            height: newHeight,
        });

        const pdfBytes = await pdfDoc.save();

        const originalHash = crypto.createHash('sha256').update(currentPdfBuffer).digest('hex');
        const finalHash = crypto.createHash('sha256').update(pdfBytes).digest('hex');

        if (mongoose.connection.readyState === 1) {
            await AuditLog.create({
                originalPdfHash: originalHash,
                signedPdfHash: finalHash,
                pdfName: currentPdfName
            });
        }

        const fileName = `signed_${Date.now()}.pdf`;
        const filePath = path.join(UPLOADS_DIR, fileName);
        fs.writeFileSync(filePath, pdfBytes);

        res.json({
            url: `http://localhost:5000/uploads/${fileName}`,
            originalHash,
            finalHash
        });

    } catch (err) {
        console.error("Signing Error", err);
        res.status(500).json({ error: 'Failed to sign PDF' });
    }
};

exports.getAllSigned = (req, res) => {
    fs.readdir(UPLOADS_DIR, (err, files) => {
        if (err) return res.json([]);
        res.json(files.filter(f => f.startsWith('signed_')).map(f => `http://localhost:5000/uploads/${f}`));
    });
};

const mongoose = require('mongoose');

const layoutSchema = new mongoose.Schema({
    originalPdfHash: { type: String, required: true },
    signedPdfHash: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    pdfName: String,
});

module.exports = mongoose.model('AuditLog', layoutSchema);

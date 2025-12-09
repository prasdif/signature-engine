const express = require('express');
const router = express.Router();
const multer = require('multer');
const { signPdf, uploadPdf, getAllSigned } = require('../controllers/pdfController');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.post('/upload', upload.single('pdf'), uploadPdf);
router.post('/sign', upload.none(), signPdf);
router.get('/signed', getAllSigned); // Just to list for demo if needed

module.exports = router;

/**
 * Simple File Upload Server
 * Freshers-friendly: Express + Multer, files saved in /uploads folder
 * No Docker, No MongoDB — just Node.js
 */

import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Folder where uploaded files are saved
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Create uploads folder if it does not exist
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Middleware
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

// Serve uploaded files so frontend can preview images etc.
app.use('/uploads', express.static(UPLOADS_DIR));

// ---------- Multer setup (save files on disk) ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Make unique name: timestamp-originalname
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueName = `${Date.now()}-${safeName}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max
  },
});

// ---------- Helper: build file info object ----------
function getFileInfo(filename) {
  const filePath = path.join(UPLOADS_DIR, filename);
  const stats = fs.statSync(filePath);
  const ext = path.extname(filename).toLowerCase();

  // Original name is everything after first "-"
  const dashIndex = filename.indexOf('-');
  const originalName = dashIndex >= 0 ? filename.slice(dashIndex + 1) : filename;

  const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'].includes(ext);
  const isPdf = ext === '.pdf';
  const isVideo = ['.mp4', '.webm', '.mov'].includes(ext);

  return {
    id: filename,
    filename,
    originalName,
    size: stats.size,
    uploadDate: stats.birthtime || stats.mtime,
    contentType: isImage
      ? `image/${ext.slice(1) === 'jpg' ? 'jpeg' : ext.slice(1)}`
      : isPdf
        ? 'application/pdf'
        : isVideo
          ? `video/${ext.slice(1)}`
          : 'application/octet-stream',
    isImage,
    isPdf,
    isVideo,
    url: `/uploads/${filename}`,
  };
}

// ---------- ROUTES ----------

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running' });
});

// Upload one or more files
// Form field name: "files"
app.post('/api/upload', upload.array('files', 10), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded. Use field name "files".',
      });
    }

    const uploaded = req.files.map((file) => getFileInfo(file.filename));

    res.status(201).json({
      success: true,
      message:
        uploaded.length === 1
          ? 'File uploaded successfully'
          : `${uploaded.length} files uploaded successfully`,
      data: uploaded,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Upload failed' });
  }
});

// List all uploaded files
app.get('/api/files', (req, res) => {
  try {
    const names = fs.readdirSync(UPLOADS_DIR).filter((name) => {
      // skip .gitkeep and folders
      const full = path.join(UPLOADS_DIR, name);
      return fs.statSync(full).isFile() && name !== '.gitkeep';
    });

    // newest first
    const files = names
      .map(getFileInfo)
      .sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));

    // simple search by name
    const search = (req.query.search || '').toString().toLowerCase().trim();
    const filtered = search
      ? files.filter((f) => f.originalName.toLowerCase().includes(search))
      : files;

    res.json({
      success: true,
      message: 'Files retrieved successfully',
      data: filtered,
      meta: { total: filtered.length },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to list files' });
  }
});

// Download a file
app.get('/api/files/:id/download', (req, res) => {
  try {
    const filename = path.basename(req.params.id); // prevent path traversal
    const filePath = path.join(UPLOADS_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    const info = getFileInfo(filename);
    res.download(filePath, info.originalName);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Download failed' });
  }
});

// Preview / view file (inline)
app.get('/api/files/:id/preview', (req, res) => {
  try {
    const filename = path.basename(req.params.id);
    const filePath = path.join(UPLOADS_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    res.sendFile(filePath);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Preview failed' });
  }
});

// Delete a file
app.delete('/api/files/:id', (req, res) => {
  try {
    const filename = path.basename(req.params.id);
    const filePath = path.join(UPLOADS_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    fs.unlinkSync(filePath);

    res.json({
      success: true,
      message: 'File deleted successfully',
      data: { id: filename },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Delete failed' });
  }
});

// Multer / general error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Max size is 25MB',
      });
    }
    return res.status(400).json({ success: false, message: err.message });
  }

  console.error(err);
  res.status(500).json({ success: false, message: err.message || 'Server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Uploads folder: ${UPLOADS_DIR}`);
  console.log(`CORS allowed: ${CLIENT_URL}`);
});

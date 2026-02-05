const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure Cloudinary if available
const hasCloudinary = !!(process.env.CLOUDINARY_URL || (process.env.CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET));
if (hasCloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// @route   POST /api/uploads/image-url
// @desc    Upload an image by external URL and return its public URL
// @access  Private
router.post('/image-url', authenticateToken, async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ success: false, message: 'Image URL is required' });
    }
    const isHttp = url.startsWith('http://') || url.startsWith('https://');
    if (!isHttp) {
      return res.status(400).json({ success: false, message: 'Only http(s) URLs are supported' });
    }

    if (hasCloudinary) {
      // Upload remote URL to Cloudinary
      const uploaded = await cloudinary.uploader.upload(url, {
        folder: process.env.CLOUDINARY_FOLDER || 'blog_cms/uploads',
        resource_type: 'image',
      });
      return res.status(201).json({ success: true, data: { url: uploaded.secure_url || uploaded.url } });
    }

    // Local download to uploads directory with redirects and content-type validation
    const maxRedirects = 5;
    const defaultExt = '.jpg';
    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

    const downloadWithRedirects = (targetUrl, redirectsLeft) => new Promise((resolve, reject) => {
      const isHttps = targetUrl.startsWith('https://');
      const client = isHttps ? https : http;
      const reqGet = client.get(targetUrl, { headers: { 'User-Agent': ua, Accept: 'image/*' } }, (r) => {
        // Follow redirects
        if (r.statusCode && r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
          if (!redirectsLeft) return reject(new Error('Too many redirects'));
          const nextUrl = new URL(r.headers.location, targetUrl).toString();
          r.resume();
          return resolve(downloadWithRedirects(nextUrl, redirectsLeft - 1));
        }
        if (r.statusCode && r.statusCode >= 400) {
          return reject(new Error(`Failed to download image. Status ${r.statusCode}`));
        }
        const contentType = r.headers['content-type'] || '';
        if (!contentType.startsWith('image/')) {
          return reject(new Error(`URL did not return an image (content-type: ${contentType})`));
        }
        const extFromHeader = '.' + (contentType.split('/')[1] || '').split(';')[0].trim();
        const urlObj = new URL(targetUrl);
        const extFromUrl = path.extname(urlObj.pathname);
        const chosenExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(extFromUrl.toLowerCase())
          ? extFromUrl
          : (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(extFromHeader.toLowerCase()) ? extFromHeader : defaultExt);
        const filename = `remote-${Date.now()}-${Math.round(Math.random()*1e9)}${chosenExt}`;
        const destPath = path.join(uploadsDir, filename);
        const ws = fs.createWriteStream(destPath);
        r.pipe(ws);
        ws.on('finish', () => resolve(filename));
        ws.on('error', reject);
      });
      reqGet.on('error', reject);
    });

    const filename = await downloadWithRedirects(url, maxRedirects);
    const publicUrl = `${req.protocol}://${req.get('host')}/uploads/${filename}`;
    return res.status(201).json({ success: true, data: { url: publicUrl } });
  } catch (error) {
    console.error('Upload by URL error:', error);
    return res.status(500).json({ success: false, message: 'Server error while uploading image from URL' });
  }
});

// Configure storage: Cloudinary or local disk
let storage;
if (hasCloudinary) {
  storage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => {
      const ext = path.extname(file.originalname).replace('.', '') || 'jpg';
      return {
        folder: process.env.CLOUDINARY_FOLDER || 'blog_cms/uploads',
        resource_type: 'image',
        format: ext,
        public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
      };
    },
  });
} else {
  storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
      const ext = path.extname(file.originalname);
      const base = path.basename(file.originalname, ext).replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, `${base}-${unique}${ext}`);
    }
  });
}

// Only allow images up to 5MB
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (file.mimetype && allowed.includes(file.mimetype)) return cb(null, true);
    return cb(new Error('Only image files (jpg, jpeg, png, webp) are allowed'));
  }
});

// @route   POST /api/uploads/image
// @desc    Upload an image and return its public URL
// @access  Private
router.post('/image', authenticateToken, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    // If using Cloudinary, req.file.path contains URL. For local, construct public URL
    const publicUrl = hasCloudinary ? (req.file.path || req.file.secure_url) : `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    res.status(201).json({ success: true, data: { url: publicUrl } });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Server error while uploading file' });
  }
});

module.exports = router;

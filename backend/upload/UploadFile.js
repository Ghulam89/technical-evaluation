import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url';
import { existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const imagesDir = path.join(__dirname, '../images');
const uploadsDir = path.join(__dirname, '../uploads');

if (!existsSync(imagesDir)) {
    mkdirSync(imagesDir, { recursive: true });
}

if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
}




const taskAttachmentStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `task-attachment-${uniqueSuffix}${ext}`);
    },
});



const taskAttachmentFilter = (req, file, callBack) => {
   
    callBack(null, true);
};


const taskAttachmentUpload = multer({
    storage: taskAttachmentStorage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: taskAttachmentFilter
});

export const uploadTaskAttachment = taskAttachmentUpload.single('file');

export const getFileUrl = (filename, isImage = false) => {
    const baseUrl = process.env.BASE_URL || process.env.BASEURL || 'http://localhost:8000';
    if (isImage) {
        return `${baseUrl}/images/${filename}`;
    }
    return `${baseUrl}/api/uploads/${filename}`;
};


export const validateFile = (file) => {
    if (!file) {
        return { valid: false, error: 'No file uploaded' };
    }

    const maxSize = 5 * 1024 * 1024; 
    if (file.size > maxSize) {
        return { valid: false, error: 'File size exceeds 5MB limit' };
    }

    return { valid: true };
};

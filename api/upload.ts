import type { VercelRequest, VercelResponse } from '@vercel/node';

export const config = { api: { bodyParser: { sizeLimit: '10mb' } } };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });

  const cloudName = process.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    return res.status(503).json({ success: false, error: 'Cloudinary is not configured for this deployment.' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  const image = body.imageBase64 || body.file;
  if (typeof image !== 'string' || !image) {
    return res.status(400).json({ success: false, error: 'Provide imageBase64 or file as a data URL/base64 string.' });
  }

  try {
    const form = new FormData();
    form.append('file', image.startsWith('data:') ? image : `data:${body.mimeType || 'image/jpeg'};base64,${image}`);
    form.append('upload_preset', uploadPreset);
    form.append('folder', typeof body.folder === 'string' ? body.folder.slice(0, 120) : 'neotech-products');

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: form });
    const result = await response.json();
    if (!response.ok || !result.secure_url) {
      console.error('Cloudinary upload rejected:', result?.error?.message || response.status);
      return res.status(502).json({ success: false, error: result?.error?.message || 'Cloudinary rejected the upload.' });
    }

    return res.status(200).json({ success: true, url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height });
  } catch (error) {
    console.error('Cloudinary upload failed:', error);
    return res.status(500).json({ success: false, error: 'Image upload failed. Please try again.' });
  }
}

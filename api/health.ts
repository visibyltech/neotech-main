import type { VercelRequest, VercelResponse } from '@vercel/node';

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    status: 'ok',
    service: 'Neo Tech Gadget',
    timestamp: new Date().toISOString(),
    cloudinaryConfigured: Boolean(process.env.VITE_CLOUDINARY_CLOUD_NAME && process.env.VITE_CLOUDINARY_UPLOAD_PRESET),
    credablyKeyConfigured: Boolean(process.env.CREDABLY_API_KEY),
    credablyApiConfigured: Boolean(process.env.CREDABLY_API_BASE_URL && process.env.CREDABLY_APPLICATIONS_PATH),
  });
}

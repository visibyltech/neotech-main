import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Fail closed until the merchant-specific Credably API contract is configured.
 * Never generate a local reference and tell a customer that Credably received
 * an application when no upstream Credably response exists.
 */
export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });

  const hasKey = Boolean(process.env.CREDABLY_API_KEY);
  const hasApiContract = Boolean(process.env.CREDABLY_API_BASE_URL && process.env.CREDABLY_APPLICATIONS_PATH);

  if (!hasKey || !hasApiContract) {
    return res.status(503).json({
      success: false,
      code: 'CREDABLY_NOT_CONFIGURED',
      error: 'Credably checkout is not active yet. No application has been submitted. Please contact the store for assistance.',
    });
  }

  return res.status(501).json({
    success: false,
    code: 'CREDABLY_ADAPTER_REQUIRED',
    error: 'Credably merchant API adapter is not yet enabled. No application has been submitted.',
  });
}

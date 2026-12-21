import { z } from 'zod';
import { calculateSmartWindowPricing, toPaise } from '../services/pricingEngine.js';

const pricingSchema = z.object({
  subtotalA: z.number().min(0).max(100000).optional(),
  subtotalB: z.number().min(0).max(100000).optional(),
  subtotalAPaise: z.number().int().min(0).max(10000000).optional(),
  subtotalBPaise: z.number().int().min(0).max(10000000).optional(),
  matchSucceeded: z.boolean().optional().default(false),
});

export async function calculatePricing(req, res) {
  const parsed = pricingSchema.parse(req.body);
  const subtotalAPaise =
    parsed.subtotalAPaise !== undefined ? parsed.subtotalAPaise : toPaise(parsed.subtotalA || 0);
  const subtotalBPaise =
    parsed.subtotalBPaise !== undefined ? parsed.subtotalBPaise : toPaise(parsed.subtotalB || 0);

  const result = calculateSmartWindowPricing({
    subtotalAPaise,
    subtotalBPaise,
    matchSucceeded: parsed.matchSucceeded,
  });

  res.json({ success: true, data: result });
}

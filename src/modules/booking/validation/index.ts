import { z } from 'astro/zod';

export const saveBookingConfigInput = z.object({
  defaultUrl: z.string().trim().url(),
  urls: z.record(z.string(), z.string().trim().url()).default({}),
  sections: z.array(z.string().min(1)).default([]),
});

import { z } from 'zod';

export const createOpportunitySchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(120),
  type: z.enum(['Internship', 'Job Shadowing']),
  duration: z.string().trim().min(1, 'Duration is required').max(60),
  location: z.string().trim().min(1, 'Location is required').max(120).default('Remote'),
  spots: z.coerce.number().int().min(1).max(50).default(1),
  description: z.string().trim().max(2000).default(''),
  requirements: z.string().trim().max(1000).default(''),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(['Accepted', 'Declined']),
});

export const sendMessageSchema = z.object({
  receiver_id: z.string().uuid('Invalid recipient'),
  text: z.string().trim().min(1, 'Message cannot be empty').max(2000, 'Message is too long'),
});

export const updateListingStatusSchema = z.object({
  listing_status: z.enum(['Open', 'Closed']),
});

/**
 * Detects personal email addresses or phone numbers in student-parent chat
 * so the UI can remind users to keep communications safely on-platform.
 */
export function containsContactInfo(text: string): boolean {
  const emailPattern = /[^\s@]+@[^\s@]+\.[^\s@]+/;
  const phonePattern = /(\+?\d[\d\s\-().]{7,}\d)/;
  return emailPattern.test(text) || phonePattern.test(text);
}

/**
 * Verifies the uploaded buffer starts with the PDF magic header (%PDF-).
 */
export function isValidPdfBuffer(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

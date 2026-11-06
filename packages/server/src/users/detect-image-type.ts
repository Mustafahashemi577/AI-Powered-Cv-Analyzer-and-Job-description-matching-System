// What we need from an uploaded file: its content and its original name
export type UploadedImage = {
  buffer: Buffer;
  originalname: string;
};

export const IMAGE_CONTENT_TYPES = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
} as const;

// Looks at the first bytes of the file to find out what it really is.
// Returns null if it is not a JPEG, PNG or WebP image.
export function detectImageExtension(
  buffer: Buffer,
): keyof typeof IMAGE_CONTENT_TYPES | null {
  // JPEG files start with the bytes FF D8 FF
  if (buffer.toString('hex', 0, 3) === 'ffd8ff') return 'jpg';

  // PNG files start with 89 50 4E 47
  if (buffer.toString('hex', 0, 4) === '89504e47') return 'png';

  // WebP files start with "RIFF", then 4 size bytes, then "WEBP"
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

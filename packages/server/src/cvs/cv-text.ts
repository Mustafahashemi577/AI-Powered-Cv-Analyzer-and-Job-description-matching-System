import { extractRawText } from 'mammoth';
import { extractText } from 'unpdf';

export const CV_CONTENT_TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const;

export type CvFileType = keyof typeof CV_CONTENT_TYPES;

export function detectCvFileType(buffer: Buffer): CvFileType | null {
  if (buffer.toString('hex', 0, 4) === '25504446') return 'pdf';
  if (buffer.toString('hex', 0, 4) === '504b0304') return 'docx';
  return null;
}

export async function extractCvText(
  buffer: Buffer,
  type: CvFileType,
): Promise<string> {
  let text: string;
  if (type === 'pdf') {
    const result = await extractText(new Uint8Array(buffer), {
      mergePages: true,
    });
    text = Array.isArray(result.text) ? result.text.join('\n') : result.text;
  } else {
    const result = await extractRawText({ buffer });
    text = result.value;
  }

  return text.replaceAll('\u0000', '').trim();
}

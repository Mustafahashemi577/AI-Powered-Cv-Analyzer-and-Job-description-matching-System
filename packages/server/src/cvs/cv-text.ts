import { extractRawText } from 'mammoth';
import { extractText } from 'unpdf';

export const CV_CONTENT_TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const;

export type CvFileType = keyof typeof CV_CONTENT_TYPES;

// Looks at the first bytes of the file to find out what it really is.
// Returns null if it is neither a PDF nor a DOCX.
export function detectCvFileType(buffer: Buffer): CvFileType | null {
  // PDF files start with "%PDF" (25 50 44 46)
  if (buffer.toString('hex', 0, 4) === '25504446') return 'pdf';

  // DOCX files are ZIP archives, which start with 50 4B 03 04
  if (buffer.toString('hex', 0, 4) === '504b0304') return 'docx';

  return null;
}

// Reads the text inside the file. Throws an error if the file cannot be read.
export async function extractCvText(
  buffer: Buffer,
  type: CvFileType,
): Promise<string> {
  let text: string;

  if (type === 'pdf') {
    // We give the PDF reader its own copy of the data
    const result = await extractText(new Uint8Array(buffer), {
      mergePages: true,
    });
    text = Array.isArray(result.text) ? result.text.join('\n') : result.text;
  } else {
    const result = await extractRawText({ buffer });
    text = result.value;
  }

  // PostgreSQL cannot store the NUL character, so we remove it
  return text.replaceAll('\u0000', '').trim();
}

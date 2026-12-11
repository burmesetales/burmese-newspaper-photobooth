/**
 * A minimal single-page PDF writer: one JPEG placed on an A4 sheet.
 *
 * Written by hand rather than pulling in a PDF library: the file needs only a
 * page and an image, and the JPEG is embedded as-is (DCTDecode), so there is
 * no re-encoding and no extra dependency. No Info dictionary or XMP is
 * written, so the PDF carries no author, software or date metadata — the same
 * as the PNG export.
 */

/** A4 in PDF points (1/72 inch). */
const A4 = { w: 595.28, h: 841.89 };
/** White margin around the page image, 8 mm. */
const MARGIN = (8 / 25.4) * 72;

const ascii = (s: string) => new TextEncoder().encode(s);
const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

/**
 * Build an A4 PDF showing `jpeg` (pixel size `w`×`h`) as large as fits inside
 * the margins, centred. Wide images get a landscape sheet.
 */
export function jpegToA4Pdf(jpeg: Uint8Array, w: number, h: number): Blob {
  const landscape = w > h;
  const page = landscape ? { w: A4.h, h: A4.w } : A4;
  const scale = Math.min((page.w - 2 * MARGIN) / w, (page.h - 2 * MARGIN) / h);
  const dw = w * scale;
  const dh = h * scale;
  const x = (page.w - dw) / 2;
  const y = (page.h - dh) / 2;

  const content = ascii(`q ${fmt(dw)} 0 0 ${fmt(dh)} ${fmt(x)} ${fmt(y)} cm /Im0 Do Q\n`);

  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (b: Uint8Array) => {
    parts.push(b);
    length += b.length;
  };
  const object = (n: number, ...body: Uint8Array[]) => {
    offsets[n] = length;
    push(ascii(`${n} 0 obj\n`));
    body.forEach(push);
    push(ascii('\nendobj\n'));
  };

  // Header; the second line's high bytes mark the file as binary.
  push(ascii('%PDF-1.4\n'));
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  object(1, ascii('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2, ascii('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  object(
    3,
    ascii(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(page.w)} ${fmt(page.h)}] ` +
        '/Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>',
    ),
  );
  object(4, ascii(`<< /Length ${content.length} >>\nstream\n`), content, ascii('endstream'));
  object(
    5,
    ascii(
      `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB ` +
        `/BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    ),
    jpeg,
    ascii('\nendstream'),
  );

  const xref = length;
  const count = 6;
  let table = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let n = 1; n < count; n++) table += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  push(ascii(table));
  push(ascii(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));

  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

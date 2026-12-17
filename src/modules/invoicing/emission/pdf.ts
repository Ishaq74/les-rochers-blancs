import { createHash } from 'node:crypto';
import { EMBEDDED_FONT_BASE64, EMBEDDED_FONT_NAME } from './font-data';
import { FONT_WIDTHS } from './font-widths';
import { SRGB_ICC_BASE64 } from './icc-data';
import {
  ATTACHMENT_FILENAME,
  ATTACHMENT_MIME_TYPE,
  FACTURX_FORMAT_VERSION,
  PDFA_CONFORMANCE,
  PDFA_PART,
  type EmissionIssuer,
} from './contract';
import type { InvoiceSnapshotData } from '../domain';
import { buildReadableRepresentation } from './readable';
import { escapeXml } from './xml';

const OBJ = {
  catalog: 1,
  pages: 2,
  page: 3,
  font: 4,
  content: 5,
  xmp: 6,
  outputIntent: 7,
  names: 8,
  filespec: 9,
  icc: 10,
  embedded: 11,
  info: 12,
  fontDescriptor: 13,
  fontFile: 14,
} as const;
const OBJECT_COUNT = 14;

function latin1(value: string): Buffer {
  return Buffer.from(value, 'latin1');
}

function pdfDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'D:20260101000000Z';
  return `D:${date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`;
}

/** The embedded Lato subset has no glyphs beyond basic Latin. The readable
 *  copy folds those characters; the attached CII XML keeps the exact values. */
const PDF_TEXT_FOLD: Record<string, string> = {
  à: 'a', â: 'a', ä: 'a', ç: 'c', é: 'e', è: 'e', ê: 'e', ë: 'e',
  î: 'i', ï: 'i', ô: 'o', ö: 'o', ù: 'u', û: 'u', ü: 'u', ÿ: 'y',
  æ: 'ae', œ: 'oe', '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-',
};

function foldPdfText(value: string): string {
  return value.replace(/[^\x20-\x7e]/g, (char) => PDF_TEXT_FOLD[char] ?? '?');
}

function escapePdfText(value: string): string {
  return foldPdfText(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function stream(dictionary: string, data: Buffer): Buffer {
  return Buffer.concat([
    latin1(`${dictionary} /Length ${data.length}>>\nstream\n`),
    data,
    latin1('\nendstream'),
  ]);
}

/** The real ICC sRGB2014 profile published by the ICC, embedded verbatim. */
function srgbIccProfile(): Buffer {
  return Buffer.from(SRGB_ICC_BASE64, 'base64');
}

/** The real (subset) TrueType font program embedded in the PDF. */
function embeddedFont(): Buffer {
  return Buffer.from(EMBEDDED_FONT_BASE64, 'base64');
}

function xmpMetadata(snapshot: InvoiceSnapshotData): Buffer {
  const xmp = `<?xpacket begin="?" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>${PDFA_PART}</pdfaid:part><pdfaid:conformance>${PDFA_CONFORMANCE}</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#"><pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource"><pdfaSchema:schema>Factur-X extension schema</pdfaSchema:schema><pdfaSchema:prefix>fx</pdfaSchema:prefix><pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI><pdfaSchema:property><rdf:Seq><rdf:li rdf:parseType="Resource"><pdfaProperty:name>AFRelationship</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>Relationship of the attached XML to this invoice</pdfaProperty:description></rdf:li></rdf:Seq></pdfaSchema:property></rdf:li></rdf:Bag></pdfaExtension:schemas></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">Facture ${escapeXml(snapshot.number)}</rdf:li></rdf:Alt></dc:title></rdf:Description>
</rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>
`;
  return Buffer.from(xmp, 'utf8');
}

function contentStream(snapshot: InvoiceSnapshotData, issuer: EmissionIssuer): Buffer {
  const representation = buildReadableRepresentation(snapshot, issuer);
  let y = 800;
  let content = '';
  for (const line of representation.lines) {
    const size = line.emphasis ? 12 : 10;
    content += `BT /F1 ${size} Tf 40 ${y} Td (${escapePdfText(line.text)}) Tj ET\n`;
    y -= 18;
  }
  return latin1(content);
}

/**
 * Builds the PDF/A-3 envelope. The rendered text and the attached CII XML are
 * both produced from the same snapshot; no mutable source is read here.
 */
export function buildPdfA3(snapshot: InvoiceSnapshotData, xml: string, issuer: EmissionIssuer): Uint8Array {
  const xmlBytes = Buffer.from(xml, 'utf8');
  const icc = srgbIccProfile();
  const date = pdfDate(snapshot.issuedAt);
  const objects = new Array<Buffer>(OBJECT_COUNT + 1);

  objects[OBJ.catalog] = latin1(
    `<</Type /Catalog /Pages ${OBJ.pages} 0 R /Metadata ${OBJ.xmp} 0 R `
    + `/OutputIntents [${OBJ.outputIntent} 0 R] /Names << /EmbeddedFiles ${OBJ.names} 0 R >> `
    + `/AF [${OBJ.filespec} 0 R] >>`,
  );
  objects[OBJ.pages] = latin1(`<</Type /Pages /Kids [${OBJ.page} 0 R] /Count 1>>`);
  objects[OBJ.page] = latin1(
    `<</Type /Page /Parent ${OBJ.pages} 0 R /MediaBox [0 0 595.28 841.89] `
    + `/Resources << /Font << /F1 ${OBJ.font} 0 R >> >> /Contents ${OBJ.content} 0 R `
    + `/AF [${OBJ.filespec} 0 R] >>`,
  );
  const font = embeddedFont();
  objects[OBJ.font] = latin1(
    `<</Type /Font /Subtype /TrueType /BaseFont /${EMBEDDED_FONT_NAME} `
    + `/FirstChar 32 /LastChar 255 /Widths [${FONT_WIDTHS.join(' ')}] `
    + `/Encoding /WinAnsiEncoding /FontDescriptor ${OBJ.fontDescriptor} 0 R>>`,
  );
  objects[OBJ.fontDescriptor] = latin1(
    `<</Type /FontDescriptor /FontName /${EMBEDDED_FONT_NAME} /Flags 32 `
    + `/FontBBox [0 -300 2000 1000] /ItalicAngle 0 /Ascent 900 /Descent -300 `
    + `/CapHeight 700 /StemV 80 /FontFile2 ${OBJ.fontFile} 0 R>>`,
  );
  objects[OBJ.fontFile] = stream(`<</Length1 ${font.length}`, font);
  objects[OBJ.content] = stream('<<', contentStream(snapshot, issuer));
  objects[OBJ.xmp] = stream('<</Type /Metadata /Subtype /XML', xmpMetadata(snapshot));
  objects[OBJ.outputIntent] = latin1(
    `<</Type /OutputIntent /S /GTS_PDFA1 /OutputConditionIdentifier (sRGB IEC61966-2.1) `
    + `/DestOutputProfile ${OBJ.icc} 0 R /Info (sRGB output profile)>>`,
  );
  objects[OBJ.names] = latin1(`<</Names [(${ATTACHMENT_FILENAME}) ${OBJ.filespec} 0 R]>>`);
  objects[OBJ.filespec] = latin1(
    `<</Type /Filespec /F (${ATTACHMENT_FILENAME}) /UF (${ATTACHMENT_FILENAME}) `
    + `/AFRelationship /Alternative /Desc (Factur-X ${FACTURX_FORMAT_VERSION} - EN 16931) `
    + `/EF << /F ${OBJ.embedded} 0 R /UF ${OBJ.embedded} 0 R >> >>`,
  );
  objects[OBJ.icc] = stream(`<</N 3 /Alternate /DeviceRGB`, icc);
  objects[OBJ.embedded] = stream(
    `<</Type /EmbeddedFile /Subtype /${ATTACHMENT_MIME_TYPE.replace('/', '#2F')} `
    + `/Params << /Size ${xmlBytes.length} /CreationDate (${date}) /ModDate (${date}) >>`,
    xmlBytes,
  );
  objects[OBJ.info] = latin1(
    `<</Title (Facture ${escapePdfText(snapshot.number)}) /Author (${escapePdfText(issuer.name)}) `
    + `/Creator (Les Rochers Blancs - Factur-X EN 16931) /Producer (Les Rochers Blancs invoicing) `
    + `/CreationDate (${date}) /ModDate (${date})>>`,
  );

  const header = latin1('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n');
  const chunks: Buffer[] = [header];
  const offsets: number[] = new Array(OBJECT_COUNT + 1);
  let length = header.length;
  for (let number = 1; number <= OBJECT_COUNT; number += 1) {
    offsets[number] = length;
    const chunk = Buffer.concat([latin1(`${number} 0 obj\n`), objects[number], latin1('\nendobj\n')]);
    chunks.push(chunk);
    length += chunk.length;
  }

  const xrefStart = length;
  let xref = `xref\n0 ${OBJECT_COUNT + 1}\n0000000000 65535 f \n`;
  for (let number = 1; number <= OBJECT_COUNT; number += 1) {
    xref += `${String(offsets[number]).padStart(10, '0')} 00000 n \n`;
  }
  const digest = createHash('sha256').update(Buffer.concat(chunks)).digest('hex').slice(0, 32);
  chunks.push(latin1(
    `${xref}trailer\n<< /Size ${OBJECT_COUNT + 1} /Root ${OBJ.catalog} 0 R /Info ${OBJ.info} 0 R `
    + `/ID [<${digest}> <${digest}>] >>\nstartxref\n${xrefStart}\n%%EOF\n`,
  ));

  return new Uint8Array(Buffer.concat(chunks));
}

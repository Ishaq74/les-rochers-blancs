import { createHash } from 'node:crypto';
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
} as const;
const OBJECT_COUNT = 12;

function latin1(value: string): Buffer {
  return Buffer.from(value, 'latin1');
}

function pdfDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'D:20260101000000Z';
  return `D:${date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`;
}

function escapePdfText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function stream(dictionary: string, data: Buffer): Buffer {
  return Buffer.concat([
    latin1(`${dictionary} /Length ${data.length}>>\nstream\n`),
    data,
    latin1('\nendstream'),
  ]);
}

function u32(value: number): Buffer {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32BE(value >>> 0, 0);
  return buffer;
}

function fixed(value: number): Buffer {
  const buffer = Buffer.alloc(4);
  buffer.writeInt32BE(Math.round(value * 65536), 0);
  return buffer;
}

/** A deterministic, minimal sRGB ICC profile used as the PDF/A output intent. */
function srgbIccProfile(): Buffer {
  const textTag = (signature: string, text: string): Buffer => {
    const body = Buffer.from(`${text}\0`, 'ascii');
    const padded = Buffer.alloc(Math.ceil(body.length / 4) * 4);
    body.copy(padded);
    return Buffer.concat([latin1(signature), Buffer.alloc(4), u32(body.length), padded]);
  };
  const xyzTag = (signature: string, x: number, y: number, z: number): Buffer =>
    Buffer.concat([latin1(signature), Buffer.alloc(4), fixed(x), fixed(y), fixed(z)]);
  const curvTag = (signature: string): Buffer =>
    Buffer.concat([latin1(signature), Buffer.alloc(4), u32(0)]);

  const desc = textTag('desc', 'sRGB IEC61966-2.1');
  const copyright = textTag('cprt', 'Public domain sRGB profile');
  const white = xyzTag('XYZ ', 0.9642, 1, 0.8249);
  const red = xyzTag('XYZ ', 0.436, 0.2225, 0.0139);
  const green = xyzTag('XYZ ', 0.385, 0.7169, 0.0971);
  const blue = xyzTag('XYZ ', 0.1431, 0.0606, 0.7141);
  const rTrc = curvTag('curv');
  const gTrc = curvTag('curv');
  const bTrc = curvTag('curv');
  const tags = [
    ['desc', desc], ['cprt', copyright], ['wtpt', white], ['rXYZ', red],
    ['gXYZ', green], ['bXYZ', blue], ['rTRC', rTrc], ['gTRC', gTrc], ['bTRC', bTrc],
  ] as const;

  const tableOffset = 128 + 4;
  const dataStart = tableOffset + tags.length * 12;
  const header = Buffer.alloc(128);
  const totalSize = dataStart + tags.reduce((sum, [, data]) => sum + data.length, 0);
  header.writeUInt32BE(totalSize, 0);
  header.write('ADBE', 4, 'ascii');
  header.writeUInt32BE(0x02100000, 8);
  header.write('mntr', 12, 'ascii');
  header.write('RGB ', 16, 'ascii');
  header.write('XYZ ', 20, 'ascii');
  header.writeUInt16BE(2026, 24);
  header.writeUInt16BE(1, 26);
  header.writeUInt16BE(1, 28);
  header.write('acsp', 36, 'ascii');
  header.write('APPL', 40, 'ascii');
  fixed(0.9642).copy(header, 68); // D50 illuminant
  fixed(1).copy(header, 72);
  fixed(0.8249).copy(header, 76);

  const table = Buffer.concat([u32(tags.length), ...tags.flatMap(([signature, data], index) => [
    latin1(signature),
    u32(dataStart + tags.slice(0, index).reduce((sum, [, previous]) => sum + previous.length, 0)),
    u32(data.length),
  ])]);
  return Buffer.concat([header, table, ...tags.map(([, data]) => data)]);
}

function xmpMetadata(snapshot: InvoiceSnapshotData): Buffer {
  const xmp = `<?xpacket begin="?" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>${PDFA_PART}</pdfaid:part><pdfaid:conformance>${PDFA_CONFORMANCE}</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#"><pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource"><pdfaSchema:schema>Factur-X extension schema</pdfaSchema:schema><pdfaSchema:prefix>fx</pdfaSchema:prefix><pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI><pdfaSchema:property><rdf:Seq><rdf:li rdf:parseType="Resource"><pdfaProperty:name>AFRelationship</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>Relationship of the attached XML to this invoice</pdfaProperty:description></rdf:li></rdf:Seq></pdfaSchema:property></rdf:li></rdf:Bag></pdfaExtension:schemas></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Facture ${escapeXml(snapshot.number)}</dc:title></rdf:Description>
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
  objects[OBJ.font] = latin1('<</Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding>>');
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

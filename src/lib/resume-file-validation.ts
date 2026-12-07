import { basename } from "node:path";

export const MAX_RESUME_SIZE_BYTES = 10 * 1024 * 1024;
export const RESUME_TYPES = {
  pdf: { mimeType: "application/pdf", extension: ".pdf" },
  docx: { mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", extension: ".docx" },
} as const;

function hasDocxParts(bytes: Uint8Array) {
  if (bytes.length < 30 || bytes[0] !== 0x50 || bytes[1] !== 0x4b || bytes[2] !== 0x03 || bytes[3] !== 0x04) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const floor = Math.max(0, bytes.length - 65_557);
  let endRecord = -1;
  for (let offset = bytes.length - 22; offset >= floor; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) { endRecord = offset; break; }
  }
  if (endRecord < 0) return false;
  const entries = view.getUint16(endRecord + 10, true);
  const directorySize = view.getUint32(endRecord + 12, true);
  const directoryOffset = view.getUint32(endRecord + 16, true);
  if (entries === 0 || entries > 10_000 || directoryOffset + directorySize > endRecord) return false;
  let offset = directoryOffset;
  const names = new Set<string>();
  for (let index = 0; index < entries; index += 1) {
    if (offset + 46 > endRecord || view.getUint32(offset, true) !== 0x02014b50) return false;
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    if (offset + 46 + nameLength + extraLength + commentLength > endRecord) return false;
    names.add(new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + nameLength)).replaceAll("\\", "/"));
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return names.has("[Content_Types].xml") && names.has("word/document.xml");
}

export function inspectResumeFile(fileName: string, bytes: Uint8Array) {
  const extension = basename(fileName.replaceAll("\\", "/")).toLowerCase().split(".").at(-1);
  if (extension === "pdf" && new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-") return RESUME_TYPES.pdf;
  if (extension === "docx" && hasDocxParts(bytes)) return RESUME_TYPES.docx;
  return null;
}

export function safeOriginalFilename(value: string) {
  return basename(value.replaceAll("\\", "/"))
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 255);
}

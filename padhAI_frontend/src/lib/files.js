// Reads study material in the browser. PDFs go to the server as they are, because the
// AI can read scanned pages. Word files are unzipped here, so nothing else is needed.
export const MAX_PDF_BYTES = 8 * 1024 * 1024;
export const MAX_TEXT = 60_000;

const toBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error('That file could not be read.'));
    reader.readAsDataURL(file);
  });

const inflate = async (bytes) => {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
};

// A .docx is a zip file. Find word/document.xml through the zip's central directory.
const readZipEntry = async (buffer, wanted) => {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('That is not a valid Word file.');

  let at = view.getUint32(end + 16, true);
  const count = view.getUint16(end + 10, true);
  for (let i = 0; i < count; i += 1) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength));
    if (name === wanted) {
      const local = view.getUint32(at + 42, true);
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = new Uint8Array(buffer, start, size);
      return new TextDecoder().decode(method === 0 ? data : await inflate(data));
    }
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  throw new Error('That Word file has no text in it.');
};

const readDocx = async (file) => {
  const xml = await readZipEntry(await file.arrayBuffer(), 'word/document.xml');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return [...doc.getElementsByTagName('w:p')]
    .map((p) => [...p.getElementsByTagName('w:t')].map((t) => t.textContent).join(''))
    .filter((line) => line.trim())
    .join('\n');
};

// Returns the request body for /notes/generate
export const readStudyFile = async (file) => {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'pdf') {
    if (file.size > MAX_PDF_BYTES) throw new Error('PDFs can be up to 8 MB. Try splitting it by chapter.');
    return { file: { name: file.name, mime: 'application/pdf', data: await toBase64(file) } };
  }
  let text;
  if (ext === 'docx') text = await readDocx(file);
  else if (['txt', 'md'].includes(ext)) text = await file.text();
  else throw new Error('Use a PDF, Word (.docx), .txt or .md file.');
  if (!text.trim()) throw new Error('That file has no text in it.');
  return { text: text.slice(0, MAX_TEXT), trimmed: text.length > MAX_TEXT };
};

export const downloadFile = (name, content, type = 'text/plain') => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const fileName = (title, ext) => `${title.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'notes'}.${ext}`;

import { PatientAttachmentCategory, PatientMedicalAttachment } from '../types';

const FILE_DB_NAME = 'medi_bridge_patient_files_db';
const FILE_DB_VERSION = 1;
const FILE_STORE_NAME = 'patient_attachments';
const MAX_FIRESTORE_ATTACHMENT_BYTES = 420_000;
const MAX_FIRESTORE_TOTAL_PATIENT_BYTES = 850_000;

let fileDbPromise: Promise<IDBDatabase> | null = null;

function openFileDb(): Promise<IDBDatabase> {
  if (fileDbPromise) return fileDbPromise;

  fileDbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(FILE_DB_NAME, FILE_DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(FILE_STORE_NAME)) {
        db.createObjectStore(FILE_STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open file store'));
  });

  return fileDbPromise;
}

export async function saveLocalAttachmentBlob(key: string, dataUrl: string): Promise<void> {
  try {
    const db = await openFileDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readwrite');
      tx.objectStore(FILE_STORE_NAME).put({ key, dataUrl, updatedAt: new Date().toISOString() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Local attachment blob store notice:', err);
  }
}

export async function getLocalAttachmentBlob(key: string): Promise<string | null> {
  try {
    const db = await openFileDb();
    return await new Promise<string | null>((resolve) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readonly');
      const req = tx.objectStore(FILE_STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result?.dataUrl || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function deleteLocalAttachmentBlob(key: string): Promise<void> {
  try {
    const db = await openFileDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(FILE_STORE_NAME, 'readwrite');
      tx.objectStore(FILE_STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore cleanup failure
  }
}

export async function resolveAttachmentDataUrl(att: PatientMedicalAttachment): Promise<string | null> {
  if (att.dataUrl) return att.dataUrl;
  if (att.localBlobKey) {
    return await getLocalAttachmentBlob(att.localBlobKey);
  }
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function compressImageDataUrl(rawDataUrl: string, maxDimension = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
      const targetWidth = Math.max(1, Math.round(img.width * scale));
      const targetHeight = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function processPatientUploadFile(params: {
  file: File;
  batchId?: string;
  title?: string;
  department?: string;
  category: PatientAttachmentCategory;
  notes?: string;
  existingAttachments?: PatientMedicalAttachment[];
  uploadedByCode?: string;
  uploadedByName?: string;
}): Promise<{ attachment: PatientMedicalAttachment; storedInCloud: boolean }> {
  const { file, batchId, title, department, category, notes, existingAttachments = [], uploadedByCode, uploadedByName } = params;
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);

  if (!isPdf && !isImage) {
    throw new Error('Only PDF documents and image files (JPG, PNG, WEBP) are supported.');
  }

  let dataUrl = await readFileAsDataUrl(file);
  if (isImage) {
    dataUrl = await compressImageDataUrl(dataUrl);
  }

  const id = `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const localBlobKey = `blob_${id}`;

  // Estimate existing serialized attachment footprint so Firestore patient doc stays safely under 1MB
  const existingBytes = existingAttachments.reduce((acc, item) => acc + (item.dataUrl?.length || 0), 0);
  const canEmbedInDoc =
    dataUrl.length <= MAX_FIRESTORE_ATTACHMENT_BYTES &&
    existingBytes + dataUrl.length <= MAX_FIRESTORE_TOTAL_PATIENT_BYTES;

  // Always cache locally in IndexedDB as a fast backup, and embed directly when within Firestore budget
  await saveLocalAttachmentBlob(localBlobKey, dataUrl);

  const attachment: PatientMedicalAttachment = {
    id,
    ...(batchId?.trim() ? { batchId: batchId.trim() } : {}),
    ...(title?.trim() ? { title: title.trim() } : {}),
    fileName: file.name,
    fileType: isPdf ? 'pdf' : 'image',
    mimeType: isPdf ? 'application/pdf' : (isImage ? 'image/jpeg' : file.type),
    fileSizeBytes: file.size,
    ...(department?.trim() ? { department: department.trim() } : {}),
    category,
    notes: notes?.trim() || undefined,
    ...(canEmbedInDoc ? { dataUrl } : {}),
    localBlobKey,
    uploadedAt: new Date().toISOString(),
    uploadedByCode,
    uploadedByName
  };

  return { attachment, storedInCloud: canEmbedInDoc };
}

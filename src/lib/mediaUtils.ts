export const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_VOICE_BYTES = 5 * 1024 * 1024; // 5 MB
export const FREE_STORAGE_ALLOWANCE_BYTES = 500 * 1024 * 1024; // 500 MB free Supabase tier indicator

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface CompressedPhotoResult {
  blob: Blob;
  mimeType: string;
  extension: string;
  originalBytes: number;
  compressedBytes: number;
}

export async function compressPhotoFile(file: File): Promise<CompressedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid photo file (JPEG, PNG or WebP).');
  }

  // Keep animated GIFs intact if small enough
  if (file.type === 'image/gif' && file.size <= 5 * 1024 * 1024) {
    return {
      blob: file,
      mimeType: 'image/gif',
      extension: 'gif',
      originalBytes: file.size,
      compressedBytes: file.size,
    };
  }

  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image. Please try another photo.'));
      el.src = imageUrl;
    });

    const maxDimension = 1600;
    let {width, height} = img;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height / width) * maxDimension);
        width = maxDimension;
      } else {
        width = Math.round((width / height) * maxDimension);
        height = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to compress photo in this browser.');
    }

    // Paint warm white background for transparent PNGs converted to JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Try WebP first, fall back to JPEG
    const tryEncode = (mime: string, quality: number) =>
      new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), mime, quality);
      });

    let mimeType = 'image/webp';
    let extension = 'webp';
    let blob = await tryEncode('image/webp', 0.82);

    if (!blob || blob.type !== 'image/webp') {
      mimeType = 'image/jpeg';
      extension = 'jpg';
      blob = await tryEncode('image/jpeg', 0.84);
    }

    if (!blob) {
      throw new Error('Could not compress that photo. Please try a smaller file.');
    }

    // If original was already smaller JPEG/WebP and within dimensions, keep whichever is smaller
    if (
      blob.size > file.size &&
      (file.type === 'image/jpeg' || file.type === 'image/webp')
    ) {
      return {
        blob: file,
        mimeType: file.type,
        extension: file.type === 'image/webp' ? 'webp' : 'jpg',
        originalBytes: file.size,
        compressedBytes: file.size,
      };
    }

    return {
      blob,
      mimeType,
      extension,
      originalBytes: file.size,
      compressedBytes: blob.size,
    };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export function validateVideoFile(file: File): void {
  const allowed = ['video/mp4', 'video/webm', 'video/quicktime'];
  if (!file.type.startsWith('video/') || !allowed.includes(file.type)) {
    throw new Error('Please upload an MP4, WebM or MOV video.');
  }
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error(
      `This video is ${formatBytes(file.size)}. Videos must be 25 MB or under.`
    );
  }
}

export function validateAudioFile(file: File): void {
  if (!file.type.startsWith('audio/')) {
    throw new Error('Please upload an audio file (MP3, M4A, WAV, OGG or WebM).');
  }
  if (file.size > MAX_VOICE_BYTES) {
    throw new Error(
      `This voice note is ${formatBytes(file.size)}. Voice notes must be 5 MB or under.`
    );
  }
}

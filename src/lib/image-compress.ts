/**
 * Compress an image file before upload.
 * - Resizes so the longest side is at most maxDimension pixels
 * - Converts to JPEG with the given quality
 * - Uses createImageBitmap for reliable image decoding
 * - Returns a File object
 */
export async function compressImage(
  file: File,
  maxDimension: number = 1200,
  quality: number = 0.8
): Promise<File> {
  // Use createImageBitmap for reliable decoding (handles HEIC, EXIF, etc.)
  const bitmap = await createImageBitmap(file);

  let width = bitmap.width;
  let height = bitmap.height;

  if (width > maxDimension || height > maxDimension) {
    if (width > height) {
      height = Math.round((height / width) * maxDimension);
      width = maxDimension;
    } else {
      width = Math.round((width / height) * maxDimension);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Failed to get canvas context');
  }

  // Fill white background — canvas is transparent by default,
  // and JPEG does not support transparency (transparent → black)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to compress image'));
          return;
        }
        const compressedFile = new File(
          [blob],
          file.name.replace(/\.[^.]+$/, '.jpg'),
          {
            type: 'image/jpeg',
            lastModified: Date.now(),
          }
        );
        resolve(compressedFile);
      },
      'image/jpeg',
      quality
    );
  });
}

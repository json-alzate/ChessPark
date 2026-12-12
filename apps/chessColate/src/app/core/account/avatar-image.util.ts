/** Lado, en píxeles, de la foto de perfil que se sube (cuadrada). */
export const AVATAR_SIZE = 256;

/**
 * Convierte la foto que eligió el usuario en un JPEG cuadrado de 256 px
 * (recorte centrado), para subirla liviana: ~15-30 KB en vez de varios MB.
 *
 * Usa JPEG y no WebP porque Safari en iOS no sabe exportar WebP desde un
 * canvas. Los navegadores ya giran la foto según su EXIF al dibujarla.
 */
export async function toAvatarJpeg(file: Blob, size = AVATAR_SIZE): Promise<Blob> {
  const image = await loadImage(file);
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const sx = (image.naturalWidth - side) / 2;
  const sy = (image.naturalHeight - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('canvas-unavailable');
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('encode-failed'))),
      'image/jpeg',
      0.85,
    );
  });
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image-unreadable'));
    };
    image.src = url;
  });
}

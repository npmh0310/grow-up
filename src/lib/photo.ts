export const MAX_PHOTO_BYTES = 600_000;
const LONG_EDGE = 1280;
/** Friends look at it on a phone, and every one of them loads it. */
export const MAX_SHARED_BYTES = 250_000, SHARED_EDGE = 960;

export const isPhotoId = (value: unknown) => typeof value === "string" && /^[\w-]{8,64}$/.test(value);

export const loadImage = (src: string) => new Promise<HTMLImageElement | null>((resolve) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = src;
});

export async function toBase64(photo: Blob) {
  const bytes = new Uint8Array(await photo.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}

/** A JPEG small enough to send, or null when the file is not a readable picture. Redrawing also drops the place and time stored in it. */
export async function shrinkPhoto(file: Blob, edge = LONG_EDGE, max = MAX_PHOTO_BYTES): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  const image = await loadImage(url);
  URL.revokeObjectURL(url);
  if (!image?.naturalWidth) return null;
  const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(image.naturalWidth * scale), height: Math.round(image.naturalHeight * scale) });
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  // JPEG has no transparency; without this it turns black.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [.8, .6, .4, .25]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= max) return blob;
  }
  return null;
}

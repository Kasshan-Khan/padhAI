// Shrinks a photo in the browser before it is sent. Phone photos are often 5 MB or more,
// and the AI reads a 1600 px copy just as well.
const MAX_SIDE = 1600;
const THUMB_SIDE = 220;

const draw = (bitmap, side, quality) => {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // see-through PNGs would turn black as JPEG
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
};

export const readPhoto = async (file) => {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('That photo could not be opened. Try a JPG or PNG, or take a screenshot of it.');
  }
  const photo = { mime: 'image/jpeg', data: draw(bitmap, MAX_SIDE, 0.85).split(',')[1], thumb: draw(bitmap, THUMB_SIDE, 0.6) };
  bitmap.close();
  return photo;
};

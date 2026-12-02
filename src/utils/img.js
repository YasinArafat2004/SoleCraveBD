// Returns the small version of a local image. Old Cloudinary links pass through unchanged.
export const thumb = (src = '') =>
  src.startsWith('/images/') ? src.replace(/\.webp$/, '-thumb.webp') : src;

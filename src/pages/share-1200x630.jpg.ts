// FE-031: 1200 × 630 share image, cropped at build time from the large variant of the dawn
// still of scene 1 (AST-012). The delivered media files themselves are never re-encoded (FE-013).
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import path from 'node:path';

export const GET: APIRoute = async () => {
  const src = path.join(process.cwd(), 'public/media/vbs-ast-012-large.webp');
  const buf = await sharp(src)
    .resize(1200, 630, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/jpeg' } });
};

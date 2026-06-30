import { v2 as cloudinary } from 'cloudinary';

export function extractCloudinaryPublicIdAndType(url: string): { publicId: string; resourceType: 'image' | 'video' | 'raw' } | null {
  if (!url || !url.includes('cloudinary.com')) return null;
  try {
    const parts = url.split('/');
    const uploadIdx = parts.indexOf('upload');
    if (uploadIdx === -1) return null;

    const resourceTypeStr = parts[uploadIdx - 1];
    const resourceType = (resourceTypeStr === 'raw' || resourceTypeStr === 'image' || resourceTypeStr === 'video')
      ? resourceTypeStr
      : 'video';

    let startPathIdx = uploadIdx + 1;
    if (parts[startPathIdx].startsWith('v') && /^\d+$/.test(parts[startPathIdx].substring(1))) {
      startPathIdx += 1;
    }

    const pathSegments = parts.slice(startPathIdx);
    const fullPath = pathSegments.join('/');
    const publicId = fullPath.substring(0, fullPath.lastIndexOf('.'));
    
    return { publicId, resourceType };
  } catch (e) {
    console.error('Failed to parse Cloudinary URL:', e);
    return null;
  }
}

export async function deleteAudioFromCloudinary(url: string): Promise<boolean> {
  const parsed = extractCloudinaryPublicIdAndType(url);
  if (!parsed) return false;
  return new Promise((resolve) => {
    cloudinary.uploader.destroy(
      parsed.publicId,
      { resource_type: parsed.resourceType },
      (error, result) => {
        if (error) {
          console.error('Cloudinary destroy error:', error);
          return resolve(false);
        }
        console.log('Cloudinary destroy result:', result);
        resolve(result.result === 'ok');
      }
    );
  });
}

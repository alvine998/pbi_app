import { CONFIG } from '../config';

export const normalizeImageUrl = (url?: string | null) => {
  if (!url) {
    return url;
  }

  return url.replace(/^http:\/\/hello\.pbi\.web\.id\//, 'https://hello.pbi.web.id/');
};

export const getAvatarUrl = (avatar?: string | null): string | undefined => {
  if (!avatar) {
    return undefined;
  }
  if (/^https?:\/\//i.test(avatar)) {
    return normalizeImageUrl(avatar) || undefined;
  }
  const baseUrl = CONFIG.API_URL.replace(/\/v1\/?$/, '');
  const cleanPath = avatar.replace(/^\/+/, '');
  const path = cleanPath.startsWith('uploads/') ? cleanPath : `uploads/${cleanPath}`;
  return `${baseUrl}/${path}`;
};

export const normalizeNewsImage = <T extends { image?: string | null }>(item: T): T => ({
  ...item,
  image: normalizeImageUrl(item.image),
});

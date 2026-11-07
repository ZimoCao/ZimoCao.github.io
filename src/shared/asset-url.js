/** Resolve public assets from either a user-site root or a project-site folder. */
export function assetUrl(path = '') {
  const base = new URL(import.meta.env.BASE_URL, document.baseURI);
  return new URL(path.replace(/^\/+/, ''), base).href;
}

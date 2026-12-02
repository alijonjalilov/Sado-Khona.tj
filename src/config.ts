/**
 * Address of the SADO-KHONA server on Railway, e.g. "https://sado-khona-api.up.railway.app".
 * Empty string = demo mode: admin login and content changes stay in this browser only.
 * Set it at build time: SITE_API_URL=https://… npm run build
 */
export const API_URL: string = (process.env.SITE_API_URL as string | undefined) ?? '';
export const IS_DEMO = !API_URL;

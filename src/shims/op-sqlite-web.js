export class OPSQLiteError extends Error {}
export async function open() { throw new Error('[op-sqlite] Web/SSR tidak didukung di project ini. Gunakan Android dev build.'); }
export async function openRemote() { return open(); }
export async function openSync() { return open(); }
export async function moveAssetsDatabase() {}
export function getDylibPath() { return ''; }
export function isSQLCipher() { return false; }
export function isLibsql() { return false; }
export function isIOSEmbedded() { return false; }
export class Storage {
  constructor() { throw new Error('[op-sqlite] Storage web/SSR tidak didukung.'); }
}
export const IOS_DOCUMENT_PATH = '';
export const IOS_LIBRARY_PATH = '';
export const ANDROID_DATABASE_PATH = '';
export const ANDROID_FILES_PATH = '';
export const ANDROID_EXTERNAL_FILES_PATH = '';

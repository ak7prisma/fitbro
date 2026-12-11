import { File as ExpoFile } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { getSupabaseClient } from '@/core/auth/supabaseClient';

export const PROFILE_AVATAR_BUCKET = 'profile-photos';
export const PROFILE_AVATAR_MAX_BYTES = 500 * 1024;
export const PROFILE_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png'] as const;

export type ProfileAvatarMime = (typeof PROFILE_AVATAR_MIME_TYPES)[number];

export type PickedAvatar = {
  uri: string;
  mimeType: ProfileAvatarMime;
  sizeBytes: number;
  buffer: ArrayBuffer;
};

export type PickAvatarResult =
  | { status: 'picked'; avatar: PickedAvatar }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

export type UploadAvatarResult =
  | { status: 'uploaded'; path: string }
  | { status: 'error'; message: string };

const COMPRESSION_STEPS = [
  { maxWidth: 720, quality: 0.82 },
  { maxWidth: 512, quality: 0.7 },
  { maxWidth: 384, quality: 0.55 },
] as const;

function resolveSourceMime(asset: ImagePicker.ImagePickerAsset): ProfileAvatarMime | null {
  const mime = (asset.mimeType ?? '').toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'image/jpeg';
  if (mime === 'image/png') return 'image/png';

  const name = (asset.fileName ?? asset.uri ?? '').toLowerCase();
  if (/\.(jpe?g)(\?|$)/.test(name)) return 'image/jpeg';
  if (/\.png(\?|$)/.test(name)) return 'image/png';
  return null;
}

function formatKb(bytes: number): string {
  return `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
}

export async function pickAndCompressAvatar(): Promise<PickAvatarResult> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return { status: 'error', message: 'Izin galeri diperlukan untuk memilih foto profil.' };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
    exif: false,
  });

  const asset = result.assets?.[0];
  if (result.canceled || !asset) {
    return { status: 'cancelled' };
  }

  if (!resolveSourceMime(asset)) {
    return { status: 'error', message: 'Format foto harus JPG, JPEG, atau PNG.' };
  }

  let smallest: PickedAvatar | null = null;

  for (const step of COMPRESSION_STEPS) {
    const context = ImageManipulator.manipulate(asset.uri, {
      maxWidth: step.maxWidth,
      maxHeight: step.maxWidth,
    });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ compress: step.quality, format: SaveFormat.JPEG });
    const buffer = await new ExpoFile(saved.uri).arrayBuffer();

    const candidate: PickedAvatar = {
      uri: saved.uri,
      mimeType: 'image/jpeg',
      sizeBytes: buffer.byteLength,
      buffer,
    };

    if (!smallest || candidate.sizeBytes < smallest.sizeBytes) {
      smallest = candidate;
    }
    if (candidate.sizeBytes <= PROFILE_AVATAR_MAX_BYTES) {
      return { status: 'picked', avatar: candidate };
    }
  }

  return {
    status: 'error',
    message: `Foto masih ${formatKb(smallest?.sizeBytes ?? 0)} setelah dikompresi. Maksimal 500 KB.`,
  };
}

export async function uploadProfileAvatar(params: {
  userId: string;
  avatar: PickedAvatar;
  previousPath?: string | null;
}): Promise<UploadAvatarResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { status: 'error', message: 'Supabase belum dikonfigurasi.' };
  }
  if (params.avatar.sizeBytes > PROFILE_AVATAR_MAX_BYTES) {
    return { status: 'error', message: 'Foto melebihi batas 500 KB.' };
  }
  if (!PROFILE_AVATAR_MIME_TYPES.includes(params.avatar.mimeType)) {
    return { status: 'error', message: 'Format foto harus JPG atau PNG.' };
  }

  const path = `${params.userId}/avatar-${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from(PROFILE_AVATAR_BUCKET)
    .upload(path, params.avatar.buffer, {
      contentType: params.avatar.mimeType,
      upsert: false,
    });

  if (error) {
    if (/mime|content.?type/i.test(error.message)) {
      return { status: 'error', message: 'Format foto harus JPG atau PNG.' };
    }
    if (/size|too large|payload|exceed/i.test(error.message)) {
      return { status: 'error', message: 'Foto melebihi batas 500 KB.' };
    }
    return { status: 'error', message: 'Gagal mengunggah foto profil. Coba lagi.' };
  }

  if (params.previousPath && params.previousPath !== path) {
    await supabase.storage
      .from(PROFILE_AVATAR_BUCKET)
      .remove([params.previousPath])
      .catch(() => undefined);
  }

  return { status: 'uploaded', path };
}

export async function resolveProfileAvatarUrl(
  path: string | null | undefined
): Promise<string | null> {
  if (!path) return null;
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase.storage
    .from(PROFILE_AVATAR_BUCKET)
    .createSignedUrl(path, 60 * 60);

  return error ? null : data.signedUrl;
}

import { useEffect, useState } from 'react';

import { resolveProfileAvatarUrl } from '../services/profileAvatar';

export function useProfileAvatarUrl(path: string | null): string | null {
  const [resolved, setResolved] = useState<{ path: string; url: string | null } | null>(null);

  useEffect(() => {
    if (!path) return;

    let active = true;
    void resolveProfileAvatarUrl(path).then((nextUrl) => {
      if (active) setResolved({ path, url: nextUrl });
    });

    return () => {
      active = false;
    };
  }, [path]);

  if (!path) return null;
  return resolved?.path === path ? resolved.url : null;
}

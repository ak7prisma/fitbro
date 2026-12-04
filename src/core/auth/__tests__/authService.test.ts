/// <reference types="jest" />
import {
  extractProfileFromAuthUser,
  isRealUserSession,
  parseAuthCallbackParams,
  translateAuthError,
} from '../authService';

describe('authService helpers', () => {
  it('parses PKCE code, implicit tokens, and OAuth errors from callback URLs', () => {
    expect(parseAuthCallbackParams('fitbro://auth/callback?code=pkce_123')).toEqual({
      code: 'pkce_123',
      accessToken: undefined,
      refreshToken: undefined,
      error: undefined,
      errorDescription: undefined,
    });

    expect(
      parseAuthCallbackParams(
        'fitbro://auth/callback#access_token=atk_1&refresh_token=rtk_2'
      )
    ).toEqual({
      code: undefined,
      accessToken: 'atk_1',
      refreshToken: 'rtk_2',
      error: undefined,
      errorDescription: undefined,
    });

    expect(
      parseAuthCallbackParams('fitbro://auth/callback?error=access_denied&error_description=User+denied')
    ).toMatchObject({
      error: 'access_denied',
      errorDescription: 'User denied',
    });
  });

  it('rejects anonymous sessions as unauthenticated for account login gate', () => {
    expect(isRealUserSession(null)).toBe(false);
    expect(
      isRealUserSession({
        user: { id: 'anon-1', is_anonymous: true },
      } as never)
    ).toBe(false);
    expect(
      isRealUserSession({
        user: { id: 'user-1', is_anonymous: false },
      } as never)
    ).toBe(true);
  });

  it('extracts displayName and email cleanly from auth user metadata', () => {
    expect(
      extractProfileFromAuthUser({
        email: 'adi.fit@gmail.com',
        user_metadata: { full_name: 'Adi Pratama' },
      })
    ).toEqual({
      displayName: 'Adi Pratama',
      email: 'adi.fit@gmail.com',
    });

    expect(
      extractProfileFromAuthUser({
        email: 'budi@fitbro.app',
        user_metadata: {},
      })
    ).toEqual({
      displayName: 'budi',
      email: 'budi@fitbro.app',
    });
  });

  it('translates common Supabase auth errors to Indonesian', () => {
    expect(translateAuthError('Invalid login credentials')).toBe('Email atau password salah.');
    expect(translateAuthError('Email not confirmed')).toContain('belum diverifikasi');
    expect(translateAuthError('User already registered')).toContain('sudah terdaftar');
  });
});

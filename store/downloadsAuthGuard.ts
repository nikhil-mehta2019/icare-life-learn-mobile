import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { getAuthJwt, subscribeToAuth } from '../app/(tabs)/explore';

/**
 * iOS: protects the My Downloads / Add Downloads screens.
 *
 * Returns true only while the learner is signed in. While the sign-in state is unknown (cold
 * launch before the WebView reports a session) or the learner is signed out, it returns false
 * so the screen renders nothing, and it sends the learner back to Learn. If the session ends
 * while a screen is open, `onSignedOut` runs so the screen drops its cached course titles.
 * Downloaded files and offline records are never touched here.
 *
 * Other platforms keep their existing per-screen focus guard; this always returns true there.
 */
export function useDownloadsAuthGuard(onSignedOut?: () => void): boolean {
  const router = useRouter();
  const isIos = Platform.OS === 'ios';
  const [authed, setAuthed] = useState(() => !isIos || getAuthJwt() !== null);
  const onSignedOutRef = useRef(onSignedOut);
  onSignedOutRef.current = onSignedOut;

  useEffect(() => {
    if (!isIos) return;
    setAuthed(getAuthJwt() !== null);
    return subscribeToAuth(setAuthed);
  }, [isIos]);

  // Re-check whenever the screen regains focus (restored / direct navigation).
  useFocusEffect(useCallback(() => {
    if (isIos) setAuthed(getAuthJwt() !== null);
  }, [isIos]));

  useEffect(() => {
    if (!isIos || authed) return;
    onSignedOutRef.current?.();
    router.replace('/(tabs)/explore' as any);
  }, [isIos, authed, router]);

  return authed;
}

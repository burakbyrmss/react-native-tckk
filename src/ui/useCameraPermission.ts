import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  getCameraPermission,
  requestCameraPermission,
} from '../images/nativeImages';
import type { CameraPermission } from '../images/types';

/**
 * Asks for the camera when mounted, and checks again when the user comes back from
 * Settings. `markDenied` is for when the camera itself reports a refusal.
 */
export function useCameraPermission(onError: (error: unknown) => void) {
  const [permission, setPermission] = useState<CameraPermission | 'checking'>(
    'checking'
  );

  useEffect(() => {
    let mounted = true;
    const update = (next: CameraPermission) => mounted && setPermission(next);
    requestCameraPermission()
      .then(update)
      .catch((error) => {
        update('denied');
        onError(error);
      });
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        getCameraPermission()
          .then((next) => next === 'granted' && update(next))
          .catch(onError);
      }
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [onError]);

  const markDenied = useCallback(() => setPermission('denied'), []);
  return { permission, markDenied };
}

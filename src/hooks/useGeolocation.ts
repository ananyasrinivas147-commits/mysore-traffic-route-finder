import {useCallback, useEffect, useRef, useState} from 'react';
import type {LatLngPoint} from '../types/routing';

export type GpsPermissionState =
  | 'idle'
  | 'requesting'
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'error';

export interface UseGeolocationReturn {
  coords: LatLngPoint | null;
  accuracyMeters: number | null;
  status: GpsPermissionState;
  errorMessage: string | null;
  isWatching: boolean;
  requestCurrentLocation: () => Promise<LatLngPoint | null>;
  startWatching: () => void;
  stopWatching: () => void;
}

export function useGeolocation(): UseGeolocationReturn {
  const [coords, setCoords] = useState<LatLngPoint | null>(null);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [status, setStatus] = useState<GpsPermissionState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isWatching, setIsWatching] = useState(false);
  const watchIdRef = useRef<number | null>(null);

  const requestCurrentLocation = useCallback((): Promise<LatLngPoint | null> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable');
      setErrorMessage(
        'Geolocation is not supported by this browser. Please choose a starting location manually.'
      );
      return Promise.resolve(null);
    }

    setStatus('requesting');
    setErrorMessage(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const point = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setCoords(point);
          setAccuracyMeters(Math.round(pos.coords.accuracy));
          setStatus('granted');
          setErrorMessage(null);
          resolve(point);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setStatus('denied');
            setErrorMessage(
              'Location permission was denied. You can still select any starting point in Mysuru manually.'
            );
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            setStatus('unavailable');
            setErrorMessage(
              'GPS signal is unavailable right now. Select a Mysuru starting point manually.'
            );
          } else {
            setStatus('error');
            setErrorMessage(
              'Location detection timed out. Try again or select a starting location manually.'
            );
          }
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 15000,
        }
      );
    });
  }, []);

  const stopWatching = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsWatching(false);
  }, []);

  const startWatching = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable');
      return;
    }
    if (watchIdRef.current !== null) return;

    setIsWatching(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setAccuracyMeters(Math.round(pos.coords.accuracy));
        setStatus('granted');
        setErrorMessage(null);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied');
          setErrorMessage('Location permission denied during live tracking.');
          stopWatching();
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    );
  }, [stopWatching]);

  useEffect(() => {
    return () => {
      if (
        watchIdRef.current !== null &&
        typeof navigator !== 'undefined' &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return {
    coords,
    accuracyMeters,
    status,
    errorMessage,
    isWatching,
    requestCurrentLocation,
    startWatching,
    stopWatching,
  };
}

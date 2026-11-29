import { useRef, useState } from 'react';
import { reversePlace } from '../api.js';
import { GEOLOCATION_OPTIONS } from '../constants.js';

/**
 * "Use my location": ask the browser for a position and turn it into a place. Only the latest request may
 * report back; `cancel()` (for example when the user starts typing a place) makes a late answer be ignored.
 * @param {{
 *   announce: import('../types.js').Announce,
 *   onFound: (place: import('../types.js').Place) => void,
 *   onError: (message: string) => void,
 * }} handlers
 */
export function useLocate({ announce, onFound, onError }) {
  const [isLocating, setIsLocating] = useState(false);
  const latestRequest = useRef(0);

  function cancel() {
    if (!isLocating) return;
    latestRequest.current += 1;
    setIsLocating(false);
    announce('');
  }

  /**
   * Turn a browser position into a place, unless a newer request or the user's typing has replaced this one.
   * @param {GeolocationPosition} position
   * @param {() => boolean} isCurrent
   */
  async function report(position, isCurrent) {
    const { coords } = position;
    try {
      const found = await reversePlace(coords.latitude, coords.longitude);
      if (!isCurrent()) return;
      onFound(found);
      announce(`Location set to ${found.label}.`);
    } catch (failure) {
      if (!isCurrent()) return;
      announce('');
      onError(failure.message);
    } finally {
      if (isCurrent()) setIsLocating(false);
    }
  }

  function locate() {
    if (!navigator.geolocation) {
      onError('Your browser cannot share location. Type your city instead.');
      return;
    }
    const request = ++latestRequest.current;
    const isCurrent = () => request === latestRequest.current;
    setIsLocating(true);
    announce('Asking your browser for your location...');
    navigator.geolocation.getCurrentPosition(
      (position) => report(position, isCurrent),
      () => {
        if (!isCurrent()) return;
        setIsLocating(false);
        announce('');
        onError('We could not get your location. Type your city instead.');
      },
      GEOLOCATION_OPTIONS,
    );
  }

  return { isLocating, locate, cancel };
}

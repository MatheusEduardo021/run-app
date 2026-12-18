import { useEffect, useState } from 'react';

import { subscribeServerWaking } from '@/services/api/apiClient';

/** `true` enquanto alguma chamada à API demora (o servidor gratuito está acordando). */
export function useServerWaking(): boolean {
  const [isWaking, setIsWaking] = useState(false);
  useEffect(() => subscribeServerWaking(setIsWaking), []);
  return isWaking;
}

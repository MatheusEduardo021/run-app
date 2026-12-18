import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TrackPoint } from '@/types/activity';
import { WebRoutePreview } from './WebRoutePreview';

type RouteMapProps = {
  points: TrackPoint[];
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  edgePadding?: number;
  onReady?: () => void;
};

/**
 * Versão web do RouteMap. O Metro (empacotador do Expo) escolhe
 * automaticamente arquivos `.web.tsx` quando o app roda no navegador,
 * e `.tsx` no iPhone. Assim o código do iPhone não muda.
 */
export function RouteMap({ points, style, onReady }: RouteMapProps) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return <WebRoutePreview points={points} style={style} />;
}

import type { StyleProp, ViewStyle } from 'react-native';

import type { TrackPoint } from '@/types/activity';
import { WebRoutePreview } from './WebRoutePreview';

/** Versão web do mapa ao vivo (ver RouteMap.web.tsx). */
export function LiveRouteMap({ points, style }: { points: TrackPoint[]; style?: StyleProp<ViewStyle> }) {
  return <WebRoutePreview points={points} style={style} />;
}

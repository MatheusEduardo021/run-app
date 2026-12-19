import { Marker } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/ui';
import { colors } from '@/theme';
import type { Coordinate } from '@/types/activity';
import { toLngLat } from './mapLibreRoute';

type RouteMarkerProps = {
  coordinate: Coordinate;
  kind: 'start' | 'end';
};

/** Marcador de início (verde, "play") ou chegada (vermelho, bandeira) no mapa do Android. */
export function RouteMarker({ coordinate, kind }: RouteMarkerProps) {
  const isStart = kind === 'start';
  return (
    <Marker id={`route-${kind}`} lngLat={toLngLat(coordinate)} anchor="center">
      <View style={[styles.marker, { backgroundColor: isStart ? colors.routeStart : colors.routeEnd }]}>
        <AppIcon name={isStart ? 'play' : 'flag'} size={12} color={colors.textOnDark} />
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  marker: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 3,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

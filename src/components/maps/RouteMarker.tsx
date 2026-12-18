import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { colors } from '@/theme';
import type { Coordinate } from '@/types/activity';

type RouteMarkerProps = {
  coordinate: Coordinate;
  kind: 'start' | 'end';
};

/** Marcador de início (verde, "play") ou chegada (vermelho, bandeira). */
export function RouteMarker({ coordinate, kind }: RouteMarkerProps) {
  const isStart = kind === 'start';
  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      title={isStart ? 'Início' : 'Chegada'}
      tracksViewChanges={false}
    >
      <View style={[styles.marker, { backgroundColor: isStart ? colors.routeStart : colors.routeEnd }]}>
        <Ionicons name={isStart ? 'play' : 'flag'} size={12} color={colors.textOnPrimary} />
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

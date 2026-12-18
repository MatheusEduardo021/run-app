import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { RouteMap } from '@/components/maps/RouteMap';
import { AppText, BrandLogo } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { ActivityDetail } from '@/types/activity';
import { formatClock, formatDistanceKm, formatLongDate, formatSpeedKmh, formatTime } from '@/utils/format';
import { NoRouteMap } from './NoRouteMap';

type RouteShareCardProps = {
  activity: ActivityDetail;
};

/**
 * O cartão que vira a imagem PNG: mapa com o percurso, marcadores,
 * distância, duração, velocidade média e a marca Run!.
 * `forwardRef` permite que a tela "segure" este componente para capturá-lo.
 */
export const RouteShareCard = forwardRef<ComponentRef<typeof View>, RouteShareCardProps>(function RouteShareCard({ activity }, ref) {
  const hasRoute = activity.points.length >= 2;

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <View style={styles.mapWrapper}>
        {hasRoute ? <RouteMap points={activity.points} style={styles.map} /> : <NoRouteMap style={styles.map} />}
        <BrandLogo height={22} style={styles.brand} />
      </View>

      <View style={styles.footer}>
        <AppText variant="caption" color={colors.textSecondary}>
          {formatLongDate(activity.startedAt)} · {formatTime(activity.startedAt)}
        </AppText>
        <View style={styles.stats}>
          <ShareStat label="Distância" value={formatDistanceKm(activity.distanceMeters)} unit="km" />
          <View style={styles.divider} />
          <ShareStat label="Duração" value={formatClock(activity.durationMs)} />
          <View style={styles.divider} />
          <ShareStat label="Vel. média" value={formatSpeedKmh(activity.averageSpeedKmh)} unit="km/h" />
        </View>
      </View>
    </View>
  );
});

function ShareStat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color={colors.textSecondary}>
        {label}
      </AppText>
      <View style={styles.statValue}>
        <AppText variant="metric" numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="caption" color={colors.textSecondary}>
            {unit}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.sm,
    gap: spacing.md,
  },
  mapWrapper: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  map: {
    width: '100%',
    aspectRatio: 1,
  },
  brand: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
  },
  footer: {
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  statValue: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: colors.border,
    marginHorizontal: spacing.sm,
  },
});

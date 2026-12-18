import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, G, Line, Pattern, Rect } from 'react-native-svg';

import { AppText } from '@/components/ui';
import { colors, spacing } from '@/theme';

export type BarDatum = {
  key: string;
  label: string;
  /** Descrição completa usada na legenda, ex.: "qui., 17/12". */
  description: string;
  value: number;
};

type BarChartProps = {
  data: BarDatum[];
  height?: number;
  selectedKey?: string | null;
  /** Como mostrar o valor do item selecionado (acima do gráfico). */
  formatValue: (value: number) => string;
  /** Mostrar rótulo só a cada N barras (útil no mês, com ~30 barras). */
  labelEvery?: number;
};

/**
 * Gráfico de barras desenhado com react-native-svg.
 *
 * Optamos por desenhar o gráfico nós mesmos em vez de instalar uma
 * biblioteca de gráficos: só precisamos de barras, e assim o visual
 * fica idêntico à referência (trilho listrado + barra verde arredondada)
 * sem adicionar dependências.
 */
export function BarChart({ data, height = 160, selectedKey, formatValue, labelEvery = 1 }: BarChartProps) {
  const [width, setWidth] = useState(0);
  const handleLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const maxValue = Math.max(...data.map((d) => d.value), 0);
  const slot = data.length > 0 ? width / data.length : 0;
  const barWidth = Math.max(4, Math.min(36, slot * 0.62));
  const selected = data.find((d) => d.key === selectedKey);

  return (
    <View style={styles.container}>
      <AppText variant="caption" color={colors.textSecondary} style={styles.caption}>
        {selected ? `${selected.description}: ${formatValue(selected.value)}` : `Maior valor: ${formatValue(maxValue)}`}
      </AppText>
      <View style={{ height }} onLayout={handleLayout}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            <Defs>
              <Pattern id="stripes" patternUnits="userSpaceOnUse" width={8} height={8} patternTransform="rotate(45)">
                <Rect width={8} height={8} fill={colors.primarySoft} />
                <Line x1={0} y1={0} x2={0} y2={8} stroke={colors.primaryLight} strokeWidth={4} />
              </Pattern>
            </Defs>
            {data.map((datum, index) => {
              const x = index * slot + (slot - barWidth) / 2;
              const barHeight = maxValue > 0 ? Math.max((datum.value / maxValue) * height, datum.value > 0 ? barWidth : 0) : 0;
              const isSelected = datum.key === selectedKey;
              return (
                <G key={datum.key}>
                  <Rect x={x} y={0} width={barWidth} height={height} rx={barWidth / 2} fill="url(#stripes)" />
                  {barHeight > 0 ? (
                    <Rect
                      x={x}
                      y={height - barHeight}
                      width={barWidth}
                      height={barHeight}
                      rx={barWidth / 2}
                      fill={isSelected ? colors.primary : colors.primaryMuted}
                    />
                  ) : null}
                </G>
              );
            })}
          </Svg>
        ) : null}
      </View>
      <View style={styles.labels}>
        {data.map((datum, index) => (
          <AppText
            key={datum.key}
            variant="caption"
            align="center"
            color={datum.key === selectedKey ? colors.textPrimary : colors.textMuted}
            style={[styles.label, { width: slot }]}
            numberOfLines={1}
          >
            {index % labelEvery === 0 ? datum.label : ''}
          </AppText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  caption: {
    fontVariant: ['tabular-nums'],
  },
  labels: {
    flexDirection: 'row',
  },
  label: {
    fontSize: 11,
  },
});

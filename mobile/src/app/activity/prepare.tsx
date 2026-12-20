import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Screen, ScreenHeader, SegmentedControl } from '@/components/ui';
import {
  ACTIVITY_KIND_OPTIONS,
  ACTIVITY_KINDS,
  getLastActivityKind,
  setLastActivityKind,
} from '@/features/running/activityKind';
import { Countdown } from '@/features/running/components/Countdown';
import { ReadinessPanel } from '@/features/running/components/ReadinessPanel';
import { useLocationReadiness } from '@/features/running/useLocationReadiness';
import { colors, spacing } from '@/theme';
import type { ActivityKind } from '@/types/activity';

/**
 * Preparação da corrida: explica o uso do GPS, pede permissão,
 * espera o sinal ficar preciso e faz a contagem regressiva.
 */
export default function PrepareActivityScreen() {
  const { step, isPreciseLocation, requestPermission } = useLocationReadiness();
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [kind, setKind] = useState<ActivityKind>(getLastActivityKind);

  const chooseKind = (next: ActivityKind) => {
    setKind(next);
    setLastActivityKind(next);
  };
  const startRun = () => router.replace({ pathname: '/activity/running', params: { kind } });

  return (
    <View style={styles.fill}>
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Preparar atividade" showBack />

        <View style={styles.kind}>
          <SegmentedControl options={ACTIVITY_KIND_OPTIONS} value={kind} onChange={chooseKind} />
          <AppText variant="caption" color={colors.textSecondary} align="center">
            {kind === 'bike'
              ? 'Calorias calculadas para pedalar e filtros do GPS ajustados para velocidades maiores.'
              : 'Para correr ou caminhar.'}
          </AppText>
        </View>

        <Card tone="muted" style={styles.explanation}>
          <AppText variant="subheading">Por que o Run! usa o GPS?</AppText>
          <AppText variant="body" color={colors.textSecondary}>
            Para medir a distância, a velocidade e desenhar seu percurso no mapa. A localização só é registrada
            durante a corrida (pode travar a tela que ela continua) e fica salva apenas neste aparelho.
          </AppText>
        </Card>

        <ReadinessPanel step={step} />

        {!isPreciseLocation ? (
          <Card style={styles.warning}>
            <AppText variant="bodyStrong" color={colors.warning}>
              Localização Precisa desligada
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Sem ela, o iPhone informa uma posição aproximada e a distância fica errada. Ative em Ajustes &gt; Run!
              &gt; Localização &gt; Localização Precisa.
            </AppText>
          </Card>
        ) : null}

        <ActionArea
          step={step.kind}
          startLabel={`Iniciar ${ACTIVITY_KINDS[kind].label.toLowerCase()}`}
          onRequestPermission={requestPermission}
          onStart={() => setIsCountingDown(true)}
        />
      </Screen>

      {isCountingDown ? <Countdown onFinish={startRun} /> : null}
    </View>
  );
}

type ActionAreaProps = {
  step: ReturnType<typeof useLocationReadiness>['step']['kind'];
  startLabel: string;
  onRequestPermission: () => Promise<void>;
  onStart: () => void;
};

/** O botão mostrado depende da etapa em que estamos. */
function ActionArea({ step, startLabel, onRequestPermission, onStart }: ActionAreaProps) {
  switch (step) {
    case 'services-disabled':
      return (
        <Hint text="Ative em Ajustes > Privacidade e Segurança > Serviços de Localização.">
          <Button label="Abrir Ajustes" icon="settings" onPress={() => void Linking.openSettings()} />
        </Hint>
      );
    case 'permission-needed':
      return <Button label="Permitir localização" icon="locationFill" onPress={() => void onRequestPermission()} />;
    case 'permission-denied':
      return (
        <Hint text="O acesso foi negado antes. Libere em Ajustes > Run! > Localização > Durante o Uso do App.">
          <Button label="Abrir Ajustes" icon="settings" onPress={() => void Linking.openSettings()} />
        </Hint>
      );
    case 'acquiring-signal':
      return (
        <Hint text="Em locais abertos o sinal melhora em poucos segundos. Você pode iniciar mesmo assim: leituras imprecisas são descartadas automaticamente.">
          <Button label="Iniciar mesmo assim" variant="secondary" onPress={onStart} />
        </Hint>
      );
    case 'ready':
      return <Button label={startLabel} icon="play" onPress={onStart} />;
    case 'checking':
      return null;
  }
}

function Hint({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <View style={styles.hint}>
      <AppText variant="caption" color={colors.textSecondary} align="center">
        {text}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  explanation: {
    gap: spacing.xs,
  },
  kind: {
    gap: spacing.xs,
  },
  warning: {
    gap: spacing.xxs,
  },
  hint: {
    gap: spacing.sm,
  },
});

import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { activityBackgroundTint, font, foregroundStyle, monospacedDigit, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

/**
 * Painel da corrida na tela de bloqueio e na Dynamic Island (Live Activity do iOS).
 *
 * Mostra só o tempo e os km. O cronômetro anda sozinho no iPhone (timerInterval):
 * o app só precisa avisar quando os km mudam ou quando pausa/retoma.
 *
 * Atenção: esta função roda FORA do app, num ambiente isolado do iOS. Por isso
 * tudo (cores, textos) fica declarado aqui dentro e as props são só números/textos.
 */
export type RunActivityProps = {
  /** "Corrida" ou "Pedalada". */
  title: string;
  /** "figure.run" ou "bicycle" (SF Symbol). */
  symbol: string;
  /** Distância já formatada, ex.: "4,06". */
  distanceKm: string;
  /** Início "virtual" do cronômetro (ms): agora menos o tempo ativo. Usado quando está gravando. */
  timerStartMs: number;
  /** Tempo parado já formatado (ex.: "39:12"), usado quando está pausado. */
  pausedElapsed: string;
  isPaused: boolean;
};

const RunActivity = (props: RunActivityProps, environment: LiveActivityEnvironment) => {
  'widget';
  const green = environment.isLuminanceReduced ? '#FFFFFF' : '#45EE48';
  const muted = '#9FB3A6';
  const timerRange = { lower: new Date(props.timerStartMs), upper: new Date(props.timerStartMs + 24 * 3_600_000) };

  const clock = (size: number) =>
    props.isPaused ? (
      <Text modifiers={[font({ size, weight: 'bold' }), monospacedDigit(), foregroundStyle('#FFFFFF')]}>
        {props.pausedElapsed}
      </Text>
    ) : (
      <Text
        timerInterval={timerRange}
        countsDown={false}
        modifiers={[font({ size, weight: 'bold' }), monospacedDigit(), foregroundStyle('#FFFFFF')]}
      />
    );

  const km = (size: number) => (
    <Text modifiers={[font({ size, weight: 'bold' }), monospacedDigit(), foregroundStyle(green)]}>
      {props.distanceKm}
    </Text>
  );

  return {
    banner: (
      <HStack modifiers={[padding({ all: 16 }), activityBackgroundTint('#0B1A12')]}>
        <VStack alignment="leading">
          <HStack>
            <Image systemName={props.symbol as 'figure.run'} color={green} />
            <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(muted)]}>
              {props.isPaused ? `${props.title} pausada` : props.title}
            </Text>
          </HStack>
          {clock(34)}
        </VStack>
        <Spacer />
        <VStack alignment="trailing">
          <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(muted)]}>km</Text>
          {km(34)}
        </VStack>
      </HStack>
    ),
    compactLeading: <Image systemName={props.symbol as 'figure.run'} color={green} />,
    compactTrailing: km(15),
    minimal: <Image systemName={props.symbol as 'figure.run'} color={green} />,
    expandedLeading: (
      <VStack alignment="leading" modifiers={[padding({ leading: 8 })]}>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(muted)]}>Tempo</Text>
        {clock(24)}
      </VStack>
    ),
    expandedTrailing: (
      <VStack alignment="trailing" modifiers={[padding({ trailing: 8 })]}>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(muted)]}>km</Text>
        {km(24)}
      </VStack>
    ),
  };
};

export default createLiveActivity('RunActivity', RunActivity);

import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui';
import { spacing } from '@/theme';
import type { TrackingStatus } from '../trackingEngine';

type RunControlsProps = {
  status: TrackingStatus;
  isFinishing: boolean;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
};

/** PAUSAR / CONTINUAR e FINALIZAR. */
export function RunControls({ status, isFinishing, onPause, onResume, onFinish }: RunControlsProps) {
  const isRunning = status === 'running';
  return (
    <View style={styles.row}>
      <Button
        label={isRunning ? 'PAUSAR' : 'CONTINUAR'}
        icon={isRunning ? 'pause' : 'play'}
        variant={isRunning ? 'secondary' : 'primary'}
        onPress={isRunning ? onPause : onResume}
        disabled={isFinishing}
        style={styles.button}
      />
      <Button label="FINALIZAR" icon="stop" variant="danger" onPress={onFinish} loading={isFinishing} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
});

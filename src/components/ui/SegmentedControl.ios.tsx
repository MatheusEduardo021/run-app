import NativeSegmentedControl from '@expo/ui/community/segmented-control';
import { StyleSheet } from 'react-native';

import { selectionFeedback } from '@/utils/haptics';

import type { SegmentedControlProps } from './SegmentedControl';

/**
 * No iPhone usamos o seletor NATIVO da Apple (UISegmentedControl), o mesmo
 * dos apps do sistema, com aparência escura para combinar com o tema.
 * Mesma "interface" (props) da versão web/Android em `SegmentedControl.tsx`.
 */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  return (
    <NativeSegmentedControl
      values={options.map((option) => option.label)}
      selectedIndex={selectedIndex}
      appearance="dark"
      style={styles.control}
      onChange={(event) => {
        const option = options[event.nativeEvent.selectedSegmentIndex];
        if (!option || option.value === value) return;
        selectionFeedback();
        onChange(option.value);
      }}
    />
  );
}

const styles = StyleSheet.create({
  control: {
    height: 36,
  },
});

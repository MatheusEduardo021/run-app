import { Image, StyleSheet, View } from 'react-native';

import { colors } from '@/theme';
import { AppText } from './AppText';

type AvatarProps = {
  uri: string | null;
  name: string;
  size?: number;
};

/**
 * Mostra a foto do usuário ou, se não houver, a inicial do nickname
 * dentro de um círculo verde-claro.
 */
export function Avatar({ uri, name, size = 48 }: AvatarProps) {
  const dimension = { width: size, height: size, borderRadius: size / 2 };

  if (uri) {
    return <Image source={{ uri }} style={[styles.image, dimension]} accessibilityLabel={`Avatar de ${name}`} />;
  }

  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <View style={[styles.placeholder, dimension]}>
      <AppText variant="heading" color={colors.primaryDark} style={{ fontSize: size * 0.42 }}>
        {initial}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  placeholder: {
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
});

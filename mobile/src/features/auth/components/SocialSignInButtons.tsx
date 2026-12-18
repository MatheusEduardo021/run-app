import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { IS_SIDELOAD_BUILD } from '@/constants/app';
import { isAppleSignInAvailable } from '@/services/auth/appleSignIn';
import { getGoogleSignInAvailability } from '@/services/auth/googleSignIn';
import { colors, radius, spacing } from '@/theme';

type SocialSignInButtonsProps = {
  disabled?: boolean;
  busyProvider: 'apple' | 'google' | null;
  onApple: () => void;
  onGoogle: () => void;
};

/**
 * Botões "Entrar com a Apple" (botão oficial da Apple) e "Entrar com o Google".
 * Cada um só aparece onde funciona; quando o Google não está disponível, mostramos o motivo.
 */
export function SocialSignInButtons({ disabled, busyProvider, onApple, onGoogle }: SocialSignInButtonsProps) {
  const [appleAvailable, setAppleAvailable] = useState(false);
  const google = getGoogleSignInAvailability();

  useEffect(() => {
    if (IS_SIDELOAD_BUILD) return;
    isAppleSignInAvailable()
      .then(setAppleAvailable)
      .catch(() => setAppleAvailable(false));
  }, []);

  return (
    <View style={styles.container}>
      {appleAvailable ? (
        <View pointerEvents={disabled ? 'none' : 'auto'} style={{ opacity: busyProvider === 'apple' || disabled ? 0.55 : 1 }}>
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={radius.pill}
            style={styles.appleButton}
            onPress={onApple}
          />
        </View>
      ) : null}

      {google.available ? (
        <Button
          label="Continuar com o Google"
          variant="secondary"
          onPress={onGoogle}
          loading={busyProvider === 'google'}
          disabled={disabled}
        />
      ) : __DEV__ ? (
        // O motivo só interessa a quem está desenvolvendo; no app instalado o botão simplesmente some.
        <AppText variant="caption" color={colors.textMuted} align="center">
          {google.reason}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  appleButton: {
    width: '100%',
    height: 52,
  },
});

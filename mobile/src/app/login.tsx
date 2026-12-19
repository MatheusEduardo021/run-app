import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { AppIcon, AppText, BrandLogo, Button, Screen } from '@/components/ui';
import { IS_SIDELOAD_BUILD } from '@/constants/app';
import { useAuth } from '@/features/auth/AuthProvider';
import { EmailPasswordForm } from '@/features/auth/components/EmailPasswordForm';
import { SocialSignInButtons } from '@/features/auth/components/SocialSignInButtons';
import { useServerWaking } from '@/hooks/useServerWaking';
import { getGoogleSignInAvailability } from '@/services/auth/googleSignIn';
import { wakeServer } from '@/services/api/apiClient';
import { colors, radius, spacing } from '@/theme';

type Mode = 'login' | 'register';

/**
 * Tela de login: Apple, Google ou e-mail e senha.
 * Ao entrar, o layout raiz detecta a sessão e leva para o onboarding (sem perfil) ou para a Home.
 */
export default function LoginScreen() {
  const auth = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [busyProvider, setBusyProvider] = useState<'apple' | 'google' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isServerWaking = useServerWaking();

  // O servidor gratuito dorme sem uso: já começa a acordá-lo enquanto a pessoa digita.
  useEffect(() => {
    wakeServer();
  }, []);

  const showError = (error: unknown) => {
    const message = error instanceof Error ? error.message : 'Tente novamente.';
    // A API devolve "credenciais inválidas" em minúsculas; deixamos a primeira letra maiúscula.
    setErrorMessage(message.charAt(0).toUpperCase() + message.slice(1));
  };

  const runSocial = async (provider: 'apple' | 'google') => {
    setBusyProvider(provider);
    setErrorMessage(null);
    try {
      await (provider === 'apple' ? auth.signInWithApple() : auth.signInWithGoogle());
    } catch (error) {
      showError(error);
    } finally {
      setBusyProvider(null);
    }
  };

  const handleEmailSubmit = async (email: string, password: string) => {
    setErrorMessage(null);
    try {
      if (mode === 'register') {
        await auth.register(email, password);
      } else {
        await auth.signInWithPassword(email, password);
      }
    } catch (error) {
      showError(error);
    }
  };

  const isRegister = mode === 'register';
  // No build sem assinatura paga não há Apple; sem Google configurado, sobra só o e-mail.
  const showSocial = !IS_SIDELOAD_BUILD || getGoogleSignInAvailability().available;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen contentStyle={styles.content}>
        <View style={styles.hero}>
          <BrandLogo height={56} style={styles.logo} />
          <AppText variant="title" align="center">
            {isRegister ? 'Criar conta' : 'Entrar'}
          </AppText>
          <AppText variant="body" color={colors.textSecondary} align="center">
            {IS_SIDELOAD_BUILD
              ? showSocial
                ? 'Entre com sua conta Google ou com e-mail e senha. Suas corridas continuam salvas neste aparelho.'
                : 'Use seu e-mail e uma senha. Suas corridas continuam salvas neste aparelho.'
              : 'Use sua conta Apple (iCloud), Google ou e-mail. Suas corridas continuam salvas neste aparelho.'}
          </AppText>
        </View>

        {isServerWaking ? (
          <View style={styles.infoBox} accessibilityRole="alert">
            <AppIcon name="time" size={18} color={colors.primaryDark} />
            <AppText variant="body" color={colors.textSecondary} style={styles.errorText}>
              Acordando o servidor… isso leva até 1 minuto quando o app fica um tempo sem uso.
            </AppText>
          </View>
        ) : null}

        {errorMessage ? (
          <View style={styles.errorBox} accessibilityRole="alert">
            <AppIcon name="alert" size={18} color={colors.danger} />
            <AppText variant="body" color={colors.textPrimary} style={styles.errorText}>
              {errorMessage}
            </AppText>
          </View>
        ) : null}

        {showSocial ? (
          <>
            <SocialSignInButtons
              busyProvider={busyProvider}
              disabled={busyProvider !== null}
              onApple={() => void runSocial('apple')}
              onGoogle={() => void runSocial('google')}
            />

            <View style={styles.divider}>
              <View style={styles.line} />
              <AppText variant="caption" color={colors.textMuted}>
                ou com e-mail
              </AppText>
              <View style={styles.line} />
            </View>
          </>
        ) : null}

        <EmailPasswordForm key={mode} mode={mode} disabled={busyProvider !== null} onSubmit={handleEmailSubmit} />

        <Button
          variant="ghost"
          label={isRegister ? 'Já tenho conta: entrar' : 'Não tem conta? Criar agora'}
          onPress={() => {
            setErrorMessage(null);
            setMode(isRegister ? 'login' : 'register');
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: spacing.xxl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  logo: {
    marginBottom: spacing.md,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  errorText: {
    flex: 1,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
});

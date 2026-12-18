import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText, Button, Card } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';
import { PASSWORD_MAX_LENGTH, validateEmail, validatePassword } from '../authValidation';

type Mode = 'login' | 'register';

type EmailPasswordFormProps = {
  mode: Mode;
  disabled?: boolean;
  onSubmit: (email: string, password: string) => Promise<void>;
};

/** Campos de e-mail e senha, usados tanto para entrar quanto para criar conta. */
export function EmailPasswordForm({ mode, disabled, onSubmit }: EmailPasswordFormProps) {
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegister = mode === 'register';

  const handleSubmit = async () => {
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password, isRegister);
    setErrors({ email: emailError ?? undefined, password: passwordError ?? undefined });
    if (emailError || passwordError) return;

    setIsSubmitting(true);
    try {
      await onSubmit(email.trim(), password);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.fields}>
        <View style={styles.field}>
          <AppText variant="label" color={colors.textSecondary}>
            E-mail
          </AppText>
          <TextInput
            keyboardAppearance="dark"
            value={email}
            onChangeText={setEmail}
            placeholder="voce@exemplo.com"
            placeholderTextColor={colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            style={[styles.input, errors.email ? styles.inputError : null]}
          />
          {errors.email ? (
            <AppText variant="caption" color={colors.danger}>
              {errors.email}
            </AppText>
          ) : null}
        </View>

        <View style={styles.field}>
          <AppText variant="label" color={colors.textSecondary}>
            Senha
          </AppText>
          <TextInput
            ref={passwordRef}
            keyboardAppearance="dark"
            value={password}
            onChangeText={setPassword}
            placeholder={isRegister ? 'Mínimo de 8 caracteres' : 'Sua senha'}
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            maxLength={PASSWORD_MAX_LENGTH}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            textContentType={isRegister ? 'newPassword' : 'password'}
            returnKeyType="go"
            onSubmitEditing={() => void handleSubmit()}
            style={[styles.input, errors.password ? styles.inputError : null]}
          />
          {errors.password ? (
            <AppText variant="caption" color={colors.danger}>
              {errors.password}
            </AppText>
          ) : null}
        </View>
      </Card>

      <Button
        label={isRegister ? 'Criar conta' : 'Entrar'}
        onPress={() => void handleSubmit()}
        loading={isSubmitting}
        disabled={disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  fields: {
    gap: spacing.lg,
  },
  field: {
    gap: spacing.xs,
  },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputError: {
    borderColor: colors.danger,
  },
});

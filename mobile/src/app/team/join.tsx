import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText, Button, Card, Screen, ScreenHeader } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/profile/ProfileProvider';
import { joinTeamGoal } from '@/services/api/teamApi';
import { colors, radius, spacing, typography } from '@/theme';

const CODE_LENGTH = 6;

/** Entrar numa meta em grupo pelo código de convite (ou pelo link, que preenche o código). */
export default function JoinTeamGoalScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const { session } = useAuth();
  const { profile } = useProfile();
  const [code, setCode] = useState(normalizeCode(params.code ?? ''));
  const [error, setError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const join = async () => {
    if (!session) return;
    if (code.length !== CODE_LENGTH) {
      setError(`O código tem ${CODE_LENGTH} letras e números.`);
      return;
    }
    setError(null);
    setIsJoining(true);
    try {
      const goal = await joinTeamGoal(session.token, code, profile?.nickname ?? 'Corredor');
      router.replace({ pathname: '/team/[id]', params: { id: String(goal.id) } });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Tente novamente.';
      setError(message.charAt(0).toUpperCase() + message.slice(1).replace(/\.?$/, '.'));
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Entrar numa meta" showBack />

      <Card style={styles.card}>
        <AppText variant="body" color={colors.textSecondary}>
          Digite o código que seu amigo enviou. Suas corridas a partir de agora passam a somar na meta do grupo.
        </AppText>
        <TextInput
          keyboardAppearance="dark"
          value={code}
          onChangeText={(text) => setCode(normalizeCode(text))}
          placeholder="ABC123"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={CODE_LENGTH}
          returnKeyType="go"
          onSubmitEditing={() => void join()}
          style={[styles.input, error ? styles.inputError : null]}
          accessibilityLabel="Código de convite"
        />
        {error ? (
          <AppText variant="caption" color={colors.danger}>
            {error}
          </AppText>
        ) : null}
      </Card>

      <View>
        <Button label="Entrar na meta" icon="checkmark" onPress={() => void join()} loading={isJoining} />
      </View>
    </Screen>
  );
}

/** Maiúsculas, sem espaços nem símbolos. */
const normalizeCode = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  input: {
    ...typography.metric,
    textAlign: 'center',
    letterSpacing: 6,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputError: {
    borderColor: colors.danger,
  },
});

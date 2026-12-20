import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { AppIcon, AppText, Avatar, Button, Card, PressableScale } from '@/components/ui';
import { persistAvatar } from '@/services/files/avatarStorage';
import { colors, radius, spacing, typography } from '@/theme';
import type { ProfileInput, UserProfile } from '@/types/profile';
import { showActionSheet } from '@/utils/actionSheet';
import { NICKNAME_MAX_LENGTH, parseWeight, validateNickname } from '../profileValidation';
import { useAvatarPicker } from '../useAvatarPicker';
import { Alert } from '@/utils/alert';

type ProfileFormProps = {
  initialProfile?: UserProfile | null;
  submitLabel: string;
  onSubmit: (input: ProfileInput) => Promise<void>;
};

/**
 * Formulário de perfil (nickname, avatar e peso opcional).
 * O MESMO componente é usado no primeiro acesso e na edição do perfil:
 * assim não duplicamos a lógica de validação nem o visual.
 */
export function ProfileForm({ initialProfile, submitLabel, onSubmit }: ProfileFormProps) {
  const pickAvatar = useAvatarPicker();
  const [nickname, setNickname] = useState(initialProfile?.nickname ?? '');
  const [weightText, setWeightText] = useState(initialProfile?.weightKg ? String(initialProfile.weightKg) : '');
  const [avatarUri, setAvatarUri] = useState<string | null>(initialProfile?.avatarUri ?? null);
  const [isAvatarNew, setIsAvatarNew] = useState(false);
  const [errors, setErrors] = useState<{ nickname?: string; weight?: string }>({});
  const [isSaving, setIsSaving] = useState(false);

  const handlePickAvatar = async () => {
    const uri = await pickAvatar();
    if (uri) {
      setAvatarUri(uri);
      setIsAvatarNew(true);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarUri(null);
    setIsAvatarNew(false);
  };

  // Com foto: abre o menu nativo (trocar/remover). Sem foto: vai direto à galeria.
  const handleAvatarPress = () => {
    if (!avatarUri) {
      void handlePickAvatar();
      return;
    }
    showActionSheet('Foto do perfil', [
      { label: 'Escolher outra foto', onPress: () => void handlePickAvatar() },
      { label: 'Remover foto', onPress: handleRemoveAvatar, destructive: true },
    ]);
  };

  const handleSubmit = async () => {
    const nicknameError = validateNickname(nickname);
    const weight = parseWeight(weightText);
    setErrors({ nickname: nicknameError ?? undefined, weight: weight.error ?? undefined });
    if (nicknameError || weight.error) return;

    setIsSaving(true);
    try {
      // Só copiamos a foto se ela for nova (veio agora da galeria).
      const finalAvatarUri = avatarUri && isAvatarNew ? await persistAvatar(avatarUri) : avatarUri;
      await onSubmit({ nickname: nickname.trim(), avatarUri: finalAvatarUri, weightKg: weight.value });
    } catch (error) {
      console.error('[Run] Falha ao salvar o perfil', error);
      Alert.alert('Não foi possível salvar', 'Tente novamente. Seus dados não foram perdidos.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.avatarArea}>
        <PressableScale onPress={handleAvatarPress} accessibilityLabel="Escolher foto do avatar" accessibilityRole="button">
          <Avatar uri={avatarUri} name={nickname || '?'} size={112} />
          <View style={styles.cameraBadge}>
            <AppIcon name="camera" size={16} color={colors.textOnPrimary} />
          </View>
        </PressableScale>
        <AppText variant="caption" color={colors.textSecondary}>
          {avatarUri ? 'Toque para trocar a foto' : 'Avatar opcional: toque para escolher'}
        </AppText>
        {avatarUri && Platform.OS !== 'ios' ? <Button label="Remover foto" variant="ghost" onPress={handleRemoveAvatar} /> : null}
      </View>

      <Card style={styles.fields}>
        <View style={styles.field}>
          <AppText variant="label" color={colors.textSecondary}>
            Nome ou nickname
          </AppText>
          <TextInput
            keyboardAppearance="dark"
            value={nickname}
            onChangeText={setNickname}
            placeholder="Como quer ser chamado?"
            placeholderTextColor={colors.textMuted}
            maxLength={NICKNAME_MAX_LENGTH}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            style={[styles.input, errors.nickname ? styles.inputError : null]}
          />
          {errors.nickname ? (
            <AppText variant="caption" color={colors.danger}>
              {errors.nickname}
            </AppText>
          ) : null}
        </View>

        <View style={styles.field}>
          <AppText variant="label" color={colors.textSecondary}>
            Peso (opcional)
          </AppText>
          <TextInput
            keyboardAppearance="dark"
            value={weightText}
            onChangeText={setWeightText}
            placeholder="Ex.: 70"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            style={[styles.input, errors.weight ? styles.inputError : null]}
          />
          <AppText variant="caption" color={errors.weight ? colors.danger : colors.textMuted}>
            {errors.weight ?? 'Usado só para estimar a energia gasta. Sem peso, usamos 70 kg como referência.'}
          </AppText>
        </View>
      </Card>

      <Button label={submitLabel} onPress={handleSubmit} loading={isSaving} icon="checkmark" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
  avatarArea: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  cameraBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.background,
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

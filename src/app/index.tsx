import { StyleSheet, Text, View } from 'react-native';

/**
 * Tela temporária da Etapa 1.
 *
 * Serve apenas para confirmar que o Expo Router está funcionando no iPhone.
 * Ela será substituída pela Home de verdade na Etapa 2.
 */
export default function SetupCheckScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>PACE</Text>
      <Text style={styles.subtitle}>Ambiente configurado com sucesso</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 40,
    fontWeight: '700',
    color: '#336A94',
    letterSpacing: 4,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 16,
    color: '#6B7280',
  },
});

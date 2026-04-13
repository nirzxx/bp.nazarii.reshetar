import React from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, useWindowDimensions } from 'react-native';
import { theme } from 'src/styles/theme';
import { useAuth } from 'src/store/AuthContext';
import { apiJson } from 'src/services/api';

export default function TeacherProfileSettingsScreen() {
  const { userId, email, fullName } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 1024;
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const handleChangePassword = async () => {
    if (!userId) {
      Alert.alert('Chyba', 'Používateľ nie je dostupný');
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Overenie', 'Vyplňte všetky polia hesla');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Overenie', 'Nové heslo musí mať aspoň 6 znakov');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Overenie', 'Nové heslá sa nezhodujú');
      return;
    }

    setSubmitting(true);
    try {
      await apiJson<{ message: string }>(
        '/auth/change-password',
        { method: 'POST' },
        { userId, currentPassword, newPassword }
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Úspech', 'Heslo bolo úspešne zmenené');
    } catch (error: any) {
      Alert.alert('Chyba', error?.message || 'Nepodarilo sa zmeniť heslo');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.shell}>
        <View style={styles.heroCard}>
          <View style={styles.avatarBadge}>
            <Text style={styles.avatarBadgeText}>{(fullName || email || 'T').slice(0, 1).toUpperCase()}</Text>
          </View>
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroTitle}>Nastavenia profilu učiteľa</Text>
            <Text style={styles.heroSubtitle}>Spravujte údaje účtu a bezpečný prístup</Text>
          </View>
        </View>

        <View style={[styles.grid, isWide && styles.gridWide]}>
          <View style={[styles.card, isWide && styles.cardWide]}>
            <Text style={styles.sectionTitle}>Profil</Text>
            <Text style={styles.label}>Celé meno</Text>
            <View style={styles.readonlyField}>
              <Text style={styles.readonlyValue}>{fullName || '—'}</Text>
            </View>

            <Text style={styles.label}>E-mail</Text>
            <View style={styles.readonlyField}>
              <Text style={styles.readonlyValue}>{email || '—'}</Text>
            </View>
          </View>

          <View style={[styles.card, isWide && styles.cardWide]}>
            <Text style={styles.sectionTitle}>Bezpečnosť</Text>
            <Text style={styles.sectionHint}>Použite silné heslo s aspoň 6 znakmi.</Text>
            <Text style={styles.label}>Aktuálne heslo</Text>
            <TextInput
              style={styles.input}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              placeholder="Aktuálne heslo"
              placeholderTextColor={theme.colors.textTertiary}
            />

            <Text style={styles.label}>Nové heslo</Text>
            <TextInput
              style={styles.input}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder="Nové heslo"
              placeholderTextColor={theme.colors.textTertiary}
            />

            <Text style={styles.label}>Potvrďte nové heslo</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholder="Potvrďte nové heslo"
              placeholderTextColor={theme.colors.textTertiary}
            />

            <TouchableOpacity
              style={[styles.button, submitting && styles.buttonDisabled]}
              onPress={handleChangePassword}
              disabled={submitting}
            >
              <Text style={styles.buttonText}>{submitting ? 'Ukladá sa...' : 'Uložiť zmeny'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
  },
  shell: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    gap: theme.spacing.lg,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.lg,
    ...theme.shadows.md,
  },
  avatarBadge: {
    width: 54,
    height: 54,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  avatarBadgeText: {
    ...theme.typography.h3,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  heroTextWrap: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  heroTitle: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
  },
  heroSubtitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  grid: {
    gap: theme.spacing.lg,
  },
  gridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  cardWide: {
    flex: 1,
    minHeight: 320,
  },
  sectionTitle: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  sectionHint: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  label: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  readonlyField: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surfaceVariant,
  },
  readonlyValue: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    color: theme.colors.textPrimary,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  button: {
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    ...theme.typography.body,
    color: theme.colors.background,
    fontWeight: '700',
  },
});

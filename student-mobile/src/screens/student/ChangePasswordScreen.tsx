import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
import { PrimaryButton, SecondaryButton } from 'src/components/Buttons';
import { apiJson } from 'src/services/api';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import { logFail, logSuccess } from 'src/utils/actionLogger';

const ChangePasswordScreen = ({ navigation }: any) => {
  const { userId } = useAuth();
  const { t } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async () => {
    try {
      setError(null);

      if (!currentPassword || !newPassword || !confirmPassword) {
        setError(t('errorAllFieldsRequired'));
        return;
      }

      if (newPassword !== confirmPassword) {
        setError(t('errorNewPasswordsMismatch'));
        return;
      }

      if (newPassword.length < 6) {
        setError(t('errorPasswordMinLength'));
        return;
      }

      if (currentPassword === newPassword) {
        setError(t('errorPasswordMustDiffer'));
        return;
      }

      setLoading(true);
      if (!userId) {
        throw new Error(t('errorNotLoggedIn'));
      }

      await apiJson<{ success: boolean }>('/auth/change-password', { method: 'POST' }, {
        currentPassword,
        newPassword,
      });

      logSuccess('CHANGE_PASSWORD');

      Alert.alert(t('commonSuccess'), t('passwordChangedSuccess'), [
        {
          text: t('commonOk'),
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (e: any) {
      logFail('CHANGE_PASSWORD');
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenContainer>
        <KeyboardAvoidingView
          style={styles.content}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.formCard}>
            <Text style={styles.title}>{t('commonChangePassword')}</Text>

            <TextInput
              placeholder={t('passwordCurrentPlaceholder')}
              placeholderTextColor={theme.colors.textTertiary}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              style={styles.input}
            />

            <TextInput
              placeholder={t('passwordNewPlaceholder')}
              placeholderTextColor={theme.colors.textTertiary}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              style={styles.input}
            />

            <TextInput
              placeholder={t('passwordConfirmPlaceholder')}
              placeholderTextColor={theme.colors.textTertiary}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              style={styles.input}
            />

            {error && <Text style={styles.error}>{error}</Text>}

            <PrimaryButton
              title={loading ? t('commonChanging') : t('commonChangePassword')}
              onPress={handleChangePassword}
              disabled={loading}
            />

            <SecondaryButton
              title={t('commonCancel')}
              onPress={() => navigation.goBack()}
              disabled={loading}
            />
          </View>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    ...theme.shadows.md,
  },
  title: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
    textAlign: 'left',
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.md,
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textPrimary,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  error: {
    color: theme.colors.error,
    fontSize: theme.typography.caption.fontSize,
    marginBottom: theme.spacing.md,
    textAlign: 'left',
  },
});

export default ChangePasswordScreen;

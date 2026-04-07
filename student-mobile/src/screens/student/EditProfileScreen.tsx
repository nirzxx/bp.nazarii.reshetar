import { useEffect, useState } from 'react';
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
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';

const namePartRegex = /^[a-zA-Z]+$/;

const splitFullName = (value: string | null | undefined) => {
  const normalized = String(value || '').trim().replace(/\s+/g, ' ');
  if (!normalized) {
    return { firstName: '', lastName: '' };
  }

  const parts = normalized.split(' ').filter(Boolean);
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
  };
};

const EditProfileScreen = ({ navigation }: any) => {
  const { fullName, updateFullName } = useAuth();
  const { t } = useLanguage();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const parts = splitFullName(fullName);
    setFirstName(parts.firstName);
    setLastName(parts.lastName);
  }, [fullName]);

  const handleSave = async () => {
    try {
      setError(null);

      if (!firstName || !lastName) {
        setError(t('errorBothNamesRequired'));
        return;
      }

      if (!namePartRegex.test(firstName) || !namePartRegex.test(lastName)) {
        setError(t('errorNameLatinOnly'));
        return;
      }

      setLoading(true);
      await updateFullName(`${firstName.trim()} ${lastName.trim()}`);

      Alert.alert(t('commonSuccess'), t('profileUpdateSuccess'), [
        { text: t('commonOk'), onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      setError(err.message || t('profileUpdateFailed'));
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
            <Text style={styles.title}>{t('profileEditName')}</Text>

            <Text style={styles.label}>{t('profileFirstNameLabel')}</Text>
            <TextInput
              placeholder={t('profileFirstNamePlaceholder')}
              placeholderTextColor={theme.colors.textTertiary}
              value={firstName}
              onChangeText={(text) => {
                setFirstName(text);
                setError(null);
              }}
              autoCapitalize="words"
              style={styles.input}
            />

            <Text style={styles.label}>{t('profileLastNameLabel')}</Text>
            <TextInput
              placeholder={t('profileLastNamePlaceholder')}
              placeholderTextColor={theme.colors.textTertiary}
              value={lastName}
              onChangeText={(text) => {
                setLastName(text);
                setError(null);
              }}
              autoCapitalize="words"
              style={styles.input}
            />

            {error && <Text style={styles.error}>{error}</Text>}

            <PrimaryButton
              title={loading ? t('commonSaving') : t('commonSaveChanges')}
              onPress={handleSave}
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
  title: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
    textAlign: 'left',
  },
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    ...theme.shadows.md,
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
  label: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600' as '600',
    marginBottom: theme.spacing.sm,
  },
  error: {
    color: theme.colors.error,
    fontSize: theme.typography.caption.fontSize,
    marginBottom: theme.spacing.md,
    textAlign: 'left',
  },
});

export default EditProfileScreen;
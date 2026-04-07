import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Switch,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
import { PrimaryButton, SecondaryButton } from 'src/components/Buttons';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import { AppLanguage } from 'src/store/languageStorage';

const ProfileScreen = ({ navigation }: any) => {
  const { email, fullName, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [pushNotifications, setPushNotifications] = useState(true);
  const avatarInitials = (fullName || email || t('profileUserFallback'))
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const handleLogout = () => {
    logout();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenContainer>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{avatarInitials}</Text>
            </View>
            <Text style={styles.displayName}>{fullName || email || t('profileUserFallback')}</Text>
            <Text style={styles.email}>{email || t('profileNoEmail')}</Text>
          </View>

          {/* Settings Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('profileSettings')}</Text>

            <SettingItem
              icon="🔔"
              label={t('profilePush')}
              onValueChange={setPushNotifications}
              value={pushNotifications}
            />

            <LanguageSetting
              label={t('profileLanguage')}
              value={language}
              onChange={setLanguage}
            />
          </View>

          {/* Account Actions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('profileAccount')}</Text>

            <SecondaryButton
              title={t('profileEditName')}
              onPress={() => navigation.navigate('EditProfile')}
            />

            <SecondaryButton
              title={t('profileChangePassword')}
              onPress={() => navigation.navigate('ChangePassword')}
            />

            <PrimaryButton
              title={t('profileLogout')}
              onPress={handleLogout}
            />
          </View>

          {/* App Info */}
          <View style={styles.appInfo}>
            <Text style={styles.appInfoText}>Tech E-Learn</Text>
            <Text style={styles.appVersion}>{t('appVersionTemplate').replace('{version}', '0.1.0')}</Text>
          </View>
        </ScrollView>
      </ScreenContainer>
    </SafeAreaView>
  );
};

const SettingItem = ({
  icon,
  label,
  value,
  onValueChange,
}: {
  icon: string;
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) => {
  return (
    <View style={styles.settingItem}>
      <View style={styles.settingLabel}>
        <Text style={styles.settingIcon}>{icon}</Text>
        <Text style={styles.settingText}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
        thumbColor={value ? '#FFF' : '#ccc'}
      />
    </View>
  );
};

const languageOptions: { key: AppLanguage; label: string }[] = [
  { key: 'sk', label: 'Slovensky' },
  { key: 'uk', label: 'Українська' },
  { key: 'en', label: 'English' },
];

const LanguageSetting = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: AppLanguage;
  onChange: (value: AppLanguage) => void;
}) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const selected = languageOptions.find((option) => option.key === value);

  return (
    <>
      <TouchableOpacity style={styles.languageSelector} onPress={() => setOpen(true)} activeOpacity={0.8}>
        <View style={styles.languageSelectorLeft}>
          <Text style={styles.settingText}>{label}</Text>
          <Text style={styles.languageValue}>{selected?.label || t('languageDefaultLabel')}</Text>
        </View>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>{label}</Text>
            {languageOptions.map((option) => {
              const active = option.key === value;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[styles.modalOption, active && styles.modalOptionActive]}
                  onPress={() => {
                    onChange(option.key);
                    setOpen(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, active && styles.modalOptionTextActive]}>{option.label}</Text>
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingVertical: theme.spacing.lg,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.lg,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    ...theme.shadows.md,
  },
  avatarText: {
    fontSize: 34,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
  },
  displayName: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  email: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
  },
  section: {
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.xxl,
  },
  sectionTitle: {
    fontSize: theme.typography.h4.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },
  settingLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    fontSize: 20,
    marginRight: theme.spacing.lg,
  },
  settingText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textPrimary,
  },
  languageSelector: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },
  languageSelectorLeft: {
    gap: theme.spacing.xs,
    flex: 1,
  },
  languageValue: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontWeight: '600' as '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  modalCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    ...theme.shadows.md,
  },
  modalTitle: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  modalOption: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  modalOptionActive: {
    backgroundColor: theme.colors.primary,
  },
  modalOptionText: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
    fontWeight: '600' as '600',
  },
  modalOptionTextActive: {
    color: theme.colors.background,
  },
  appInfo: {
    alignItems: 'center',
    marginTop: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  appInfoText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600' as '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  appVersion: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textTertiary,
  },
});

export default ProfileScreen;

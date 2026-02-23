import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
import { PrimaryButton, SecondaryButton } from 'src/components/Buttons';
import { useAuth } from 'src/store/AuthContext';

const ProfileScreen = ({ navigation }: any) => {
  const { username, email, fullName, logout } = useAuth();
  const [pushNotifications, setPushNotifications] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);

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
              <Text style={styles.avatarText}>👤</Text>
            </View>
            <Text style={styles.username}>{fullName || username || 'User'}</Text>
            <Text style={styles.email}>{email || 'No email'}</Text>
          </View>

          {/* Settings Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Settings</Text>

            <SettingItem
              icon="🔔"
              label="Push notifications"
              onValueChange={setPushNotifications}
              value={pushNotifications}
            />

            <SettingItem
              icon="📡"
              label="Offline mode"
              onValueChange={setOfflineMode}
              value={offlineMode}
            />
          </View>

          {/* Account Actions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Account</Text>

            <SecondaryButton
              title="Change password"
              onPress={() => navigation.navigate('ChangePassword')}
            />

            <PrimaryButton
              title="Log out"
              onPress={handleLogout}
            />
          </View>

          {/* App Info */}
          <View style={styles.appInfo}>
            <Text style={styles.appInfoText}>Tech E-Learn</Text>
            <Text style={styles.appVersion}>Version 0.1.0</Text>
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
    fontSize: 48,
  },
  username: {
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

import React from 'react';
import { ScrollView, StyleSheet, View, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { theme } from 'src/styles/theme';
import { useResponsive } from 'src/styles/responsive';
import { useAuth } from 'src/store/AuthContext';

type Props = {
  current: 'courses' | 'quizzes' | 'lessons';
  title?: string;
  children: React.ReactNode;
};

export const WebTeacherLayout: React.FC<Props> = ({ current, title, children }) => {
  const navigation = useNavigation<any>();
  const { logout } = useAuth();
  const responsive = useResponsive();

  if (Platform.OS !== 'web') {
    return <>{children}</>;
  }

  const handleNavigate = (screen: string) => navigation.navigate(screen as never);

  return (
    <View style={styles.shell}>
      <Sidebar active={current} onNavigate={handleNavigate} />
      <View style={styles.main}>
        <TopBar title={title} onLogout={logout} />
        <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: responsive.getContainerPadding() }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>{children}</View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
  },
  main: {
    flex: 1,
    minHeight: '100vh' as any,
  },
  content: {
    paddingVertical: theme.spacing.xl,
  },
  inner: {
    gap: theme.spacing.lg,
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
  },
});

export default WebTeacherLayout;

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView, ActivityIndicator, Animated, Modal, TextInput } from 'react-native';
import { getCourse } from 'src/store/courses';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import { theme } from 'src/styles/theme';
import { useResponsive, getResponsiveContainerStyle, getTwoColumnLayoutStyle } from 'src/styles/responsive';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export default function CourseDetailScreen({ route, navigation }: any) {
  const { id } = route.params;
  const { userId } = useAuth();
  const [course, setCourse] = React.useState<any | null>(null);
  const [enrolled, setEnrolled] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [fetching, setFetching] = React.useState(true);
  const [showPasswordModal, setShowPasswordModal] = React.useState(false);
  const [coursePassword, setCoursePassword] = React.useState('');
  const [isUnlocked, setIsUnlocked] = React.useState(false);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const responsive = useResponsive();
  const { t } = useLanguage();

  React.useEffect(() => {
    (async () => {
      try {
        setFetching(true);
        const data = await getCourse(id);
        setCourse(data);

        const res = await fetch(`${API_URL}/enrollments/user/${userId}/${id}`);
        const enrollData = await res.json();
        setEnrolled(enrollData.enrolled);

        // Если курс не требует пароль, разблокируем сразу
        if (!data.password) {
          setIsUnlocked(true);
        }
        
        // Fade in animation
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }).start();
      } finally {
        setFetching(false);
      }
    })();
  }, [id, userId]);

  const handleEnroll = async () => {
    try {
      setLoading(true);

      // Если курс защищён паролем, сначала проверяем пароль
      if (course?.password) {
        if (!coursePassword) {
          Alert.alert(t('commonOk'), t('courseEnterPasswordRequired'));
          setLoading(false);
          return;
        }

        const passRes = await fetch(`${API_URL}/verify-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ courseId: id, password: coursePassword }),
        });

        if (!passRes.ok) {
          Alert.alert(t('commonOk'), t('courseInvalidCoursePassword'));
          setLoading(false);
          return;
        }

        // Пароль верный, разблокируем курс
        setIsUnlocked(true);
      }

      // Затем регистрируем
      const res = await fetch(`${API_URL}/enrollments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, courseId: id, password: coursePassword }),
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setEnrolled(true);
        setShowPasswordModal(false);
        setCoursePassword('');
        Alert.alert(t('courseEnrollSuccessTitle'), t('courseEnrollSuccessMessage'));
      } else if (res.status === 401) {
        Alert.alert(t('commonOk'), t('courseInvalidCoursePassword'));
      } else {
        Alert.alert(t('courseEnrollFailedTitle'), data.error || t('courseFailedEnrollDefault'));
      }
    } catch (e) {
      Alert.alert(t('courseEnrollFailedTitle'), t('courseFailedEnrollDefault'));
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollPress = () => {
    if (course?.password) {
      setShowPasswordModal(true);
    } else {
      handleEnroll();
    }
  };

  if (fetching && !course) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }
  
  if (!course) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>📚</Text>
        <Text style={styles.emptyTitle}>{t('courseNotFound')}</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={[styles.container, getResponsiveContainerStyle(responsive)]} 
        showsVerticalScrollIndicator={false}
      >
      <Animated.View style={[{ opacity: fadeAnim }, responsive.isDesktop && styles.desktopLayout]}>
        <View style={[getTwoColumnLayoutStyle(responsive), responsive.isDesktop && styles.twoColumnContainer]}>
          {/* Sidebar: Course Info */}
          <View style={[responsive.isDesktop ? styles.sidebar : styles.fullWidth]}>
            <View style={styles.headerCard}>
              <Text style={styles.title}>{course.title}</Text>
              {course.password && !enrolled && (
                <View style={styles.passwordBadge}>
                  <Text style={styles.passwordBadgeIcon}>🔐</Text>
                  <Text style={styles.passwordBadgeText}>{t('coursePasswordProtected')}</Text>
                </View>
              )}
              <Text style={styles.description}>{course.description}</Text>

              {/* Enroll Button/Badge */}
              {!enrolled ? (
                <TouchableOpacity
                  style={[styles.enrollButton, loading && styles.buttonDisabled]}
                  onPress={handleEnrollPress}
                  disabled={loading}
                  activeOpacity={0.8}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Text style={styles.enrollButtonText}>{t('courseEnrollNowButton')}</Text>
                      <Text style={styles.enrollIcon}>✓</Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : (
                <View style={styles.enrolledBadge}>
                  <View style={styles.enrolledIcon}>
                    <Text style={styles.enrolledCheckmark}>✓</Text>
                  </View>
                  <Text style={styles.enrolledText}>{t('courseEnrolledBadge')}</Text>
                </View>
              )}

              {/* Course Stats for Desktop */}
              {responsive.isDesktop && course.lessons && (
                <View style={styles.statsSection}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{course.lessons.length}</Text>
                    <Text style={styles.statLabel}>{t('courseModulesLabel')}</Text>
                  </View>
                </View>
              )}
            </View>
          </View>

          {/* Main Content: Modules */}
          <View style={[responsive.isDesktop ? styles.mainContent : styles.fullWidth]}>
            <View style={styles.modulesSection}>
              <Text style={styles.sectionTitle}>{t('courseModulesTitleLegacy')}</Text>
              
              {enrolled ? (
                <>
                  {course.lessons && course.lessons.length > 0 ? (
                    <View style={[styles.modulesGrid, course.password && !isUnlocked && styles.modulesGridBlurred]}>
                      {/* Blurred overlay if password protected and not unlocked */}
                      {course.password && !isUnlocked && (
                        <View style={styles.blurOverlay}>
                          <Text style={styles.blurIcon}>🔒</Text>
                          <Text style={styles.blurText}>{t('coursePasswordLockedContent')}</Text>
                          <Text style={styles.blurSubtext}>{t('coursePasswordEnterToUnlock')}</Text>
                          <TouchableOpacity
                            style={styles.unlockButton}
                            onPress={() => setShowPasswordModal(true)}
                          >
                            <Text style={styles.unlockButtonText}>{t('courseUnlock')}</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                      {course.lessons.map((ls: any, index: number) => (
                        <TouchableOpacity 
                          key={ls.id} 
                          style={[
                            styles.moduleCard,
                            course.password && !isUnlocked && styles.moduleCardBlurred
                          ]}
                          onPress={() => {
                            if (!course.password || isUnlocked) {
                              navigation.navigate('LessonDetail', { lesson: ls });
                            }
                          }}
                          activeOpacity={0.7}
                          disabled={course.password && !isUnlocked}
                        >
                          <View style={styles.moduleNumber}>
                            <Text style={styles.moduleNumberText}>{index + 1}</Text>
                          </View>
                          <View style={styles.moduleContent}>
                            <Text style={styles.moduleTitle} numberOfLines={2}>{ls.title}</Text>
                            <Text style={styles.moduleAction}>{t('courseModuleStart')}</Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.emptyModules}>
                      <Text style={styles.emptyModulesIcon}>📝</Text>
                      <Text style={styles.emptyModulesText}>{t('courseNoModulesYet')}</Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.lockedContainer}>
                  <Text style={styles.lockedIcon}>🔐</Text>
                  <Text style={styles.lockedText}>{t('courseContentLocked')}</Text>
                  <Text style={styles.lockedSubtext}>{t('courseEnrollToUnlock')}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </Animated.View>
    </ScrollView>

    {/* Password Modal */}
    <Modal
      transparent
      animationType="fade"
      visible={showPasswordModal}
      onRequestClose={() => {
        setShowPasswordModal(false);
        setCoursePassword('');
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{t('coursePasswordTitle')}</Text>
          <Text style={styles.modalSubtitle}>
            {enrolled ? t('coursePasswordUnlockPromptLegacy') : t('coursePasswordEnrollPromptLegacy')}
          </Text>

          <TextInput
            placeholder={t('coursePasswordPlaceholder')}
            value={coursePassword}
            onChangeText={setCoursePassword}
            secureTextEntry
            style={styles.passwordInput}
            placeholderTextColor={theme.colors.textSecondary}
          />

          <TouchableOpacity
            style={[styles.confirmButton, loading && styles.buttonDisabled]}
            onPress={handleEnroll}
            disabled={loading}
          >
            <Text style={styles.confirmButtonText}>
              {loading ? t('courseProcessing') : (enrolled ? t('courseUnlock') : t('courseEnrollButton'))}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => {
              setShowPasswordModal(false);
              setCoursePassword('');
            }}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>{t('commonCancel')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  </>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    padding: theme.spacing.lg,
    gap: theme.spacing.xl,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  emptyText: {
    fontSize: 64,
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    ...theme.typography.h3,
    color: theme.colors.textSecondary,
  },
  
  // Header Card
  headerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.lg,
    ...theme.shadows.md,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  passwordBadge: {
    backgroundColor: theme.colors.warning + '15',
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    alignSelf: 'flex-start',
  },
  passwordBadgeIcon: {
    fontSize: 14,
  },
  passwordBadgeText: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontWeight: '600',
  },
  description: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    lineHeight: 24,
  },
  
  // Enroll Button
  enrollButton: {
    backgroundColor: theme.colors.success,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    ...theme.shadows.md,
  },
  buttonDisabled: {
    backgroundColor: theme.colors.textSecondary,
    opacity: 0.6,
  },
  enrollButtonText: {
    ...theme.typography.button,
    color: '#fff',
  },
  enrollIcon: {
    fontSize: 18,
    color: '#fff',
  },
  
  // Enrolled Badge
  enrolledBadge: {
    backgroundColor: theme.colors.success + '15',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
  },
  enrolledIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enrolledCheckmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  enrolledText: {
    ...theme.typography.button,
    color: theme.colors.success,
  },
  
  // Modules Section
  modulesSection: {
    gap: theme.spacing.lg,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  modulesGrid: {
    gap: theme.spacing.md,
    position: 'relative',
  },
  modulesGridBlurred: {
    opacity: 0.3,
  },
  
  // Module Card
  moduleCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  moduleCardBlurred: {
    opacity: 0.4,
  },
  moduleNumber: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleNumberText: {
    ...theme.typography.h4,
    color: theme.colors.primary,
  },
  moduleContent: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  moduleTitle: {
    ...theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  moduleAction: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  
  // Blur Overlay
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    gap: theme.spacing.md,
  },
  blurIcon: {
    fontSize: 48,
  },
  blurText: {
    ...theme.typography.h4,
    color: theme.colors.text,
    textAlign: 'center',
  },
  blurSubtext: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  unlockButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
  },
  unlockButtonText: {
    color: '#fff',
    ...theme.typography.button,
  },
  
  // Empty State
  emptyModules: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xxxl,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  emptyModulesIcon: {
    fontSize: 48,
  },
  emptyModulesText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  
  // Locked State
  lockedContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xxxl,
    alignItems: 'center',
    gap: theme.spacing.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  lockedIcon: {
    fontSize: 48,
  },
  lockedText: {
    ...theme.typography.h4,
    color: theme.colors.text,
  },
  lockedSubtext: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  
  // Desktop Layout
  desktopLayout: {
    width: '100%',
  },
  twoColumnContainer: {
    alignItems: 'stretch',
  },
  sidebar: {
    flex: 1,
    minWidth: 300,
    maxWidth: 400,
  },
  mainContent: {
    flex: 2,
    minWidth: 0,
  },
  fullWidth: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    width: '85%',
    maxWidth: 400,
    ...theme.shadows.lg,
  },
  modalTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  passwordInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
  },
  confirmButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600' as '600',
  },
  cancelButton: {
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.body.fontSize,
  },
  
  // Stats Section
  statsSection: {
    marginTop: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    flexDirection: 'row',
    gap: theme.spacing.xl,
  },
  statItem: {
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  statValue: {
    ...theme.typography.h2,
    color: theme.colors.primary,
  },
  statLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
  },
});


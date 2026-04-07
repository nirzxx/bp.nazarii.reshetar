import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { theme } from 'src/styles/theme';
import { CourseHeader } from 'src/components/CourseHeader';
import { LessonItem } from 'src/components/LessonItem';
import { getCourse, isEnrolled, enrollCourse } from 'src/services/api';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import {
  CourseDetailsScreenNavigationProp,
  CourseDetailsScreenRouteProp,
  ROUTES,
} from 'src/types/navigation';

type Props = {
  navigation: CourseDetailsScreenNavigationProp;
  route: CourseDetailsScreenRouteProp;
};

export default function CourseDetailsScreen({ navigation, route }: Props) {
  const { courseId } = route.params;
  const { userId } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = React.useState(true);
  const [course, setCourse] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [enrolled, setEnrolled] = React.useState<boolean>(false);
  const [password, setPassword] = React.useState('');
  const [enrolling, setEnrolling] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState('');
  const [isCourseUnlocked, setIsCourseUnlocked] = React.useState(false);

  const loadCourse = React.useCallback(async () => {
    try {
      setLoading(true);

      const data = await getCourse(courseId, userId || undefined);
      setCourse(data);
      setIsCourseUnlocked(!Boolean(String(data?.password ?? '').trim()));

      if (userId) {
        const enrollmentCheck = await isEnrolled(userId, courseId);
        setEnrolled(enrollmentCheck.enrolled);
      }
    } catch (err) {
      console.error('Error loading course:', err);
      setError(t('courseFailedLoad'));
    } finally {
      setLoading(false);
    }
  }, [courseId, t, userId]);

  useFocusEffect(
    React.useCallback(() => {
      loadCourse();
    }, [loadCourse])
  );

  const verifyCoursePassword = async () => {
    const value = password.trim();
    if (!value) {
      throw new Error(t('courseEnterPasswordRequired'));
    }

    const response = await fetch('http://localhost:4000/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId, password: value }),
    });

    if (!response.ok) {
      throw new Error(t('courseInvalidCoursePassword'));
    }
  };

  const handleEnroll = async () => {
    if (!userId) {
      Alert.alert(t('commonOk'), t('courseEnrollNeedLogin'));
      return;
    }

    try {
      setEnrolling(true);
      setPasswordError('');

      if (course?.password) {
        await verifyCoursePassword();
      }
      
      if (!enrolled) {
        await enrollCourse(userId, courseId, password || undefined);
      }
      
      setEnrolled(true);
      setIsCourseUnlocked(true);
      setPassword('');
      if (!enrolled) {
        Alert.alert(t('courseEnrollSuccessTitle'), t('courseEnrollSuccessMessage'));
      }
    } catch (err: any) {
      const errorMsg = err.message || t('courseFailedEnrollDefault');
      setPasswordError(errorMsg.includes('password') ? t('courseInvalidPassword') : errorMsg);
      Alert.alert(
        t('courseEnrollFailedTitle'),
        errorMsg.includes('password') ? t('courseInvalidCoursePassword') : errorMsg
      );
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (error || !course) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyIcon}>📚</Text>
        <Text style={styles.emptyText}>{error || t('courseNotFound')}</Text>
      </View>
    );
  }

  // API returns lessons directly, not grouped in modules
  const lessons = Array.isArray(course.lessons) ? course.lessons : [];
  const visibleLessons = lessons.filter((lesson: any) => {
    const hasContent = String(lesson?.content ?? '').trim().length > 0;
    const hasAttachment = String(lesson?.attachment_url ?? lesson?.attachmentUrl ?? '').trim().length > 0;
    const hasQuiz = lesson?.quiz_id != null || lesson?.quizId != null;
    return hasContent || hasAttachment || hasQuiz;
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={enrolled && isCourseUnlocked}
      >
        <CourseHeader
          title={course.title}
          teacher={course.teacher || course.author || t('teacherDefault')}
          progress={course.progress}
        />

        <View style={styles.descriptionCard}>
          <Text style={styles.descriptionTitle}>{t('courseAbout')}</Text>
          <Text style={styles.description}>{course.description}</Text>
        </View>

        {visibleLessons.length > 0 && (
          <View style={styles.modulesSection}>
            <Text style={styles.sectionTitle}>{t('courseLessonsTitle')}</Text>
            {visibleLessons.map((lesson: any, index: number) => {
              return (
                <LessonItem
                  key={lesson.id}
                  title={`${index + 1}. ${lesson.title}`}
                  duration={lesson.duration}
                  completed={lesson.completed || false}
                  onPress={() =>
                    navigation.navigate(ROUTES.LESSON, {
                      courseId: course.id,
                      moduleId: 'main',
                      lessonId: lesson.id,
                    })
                  }
                />
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Enrollment Overlay */}
      {(!enrolled || (Boolean(String(course?.password ?? '').trim()) && !isCourseUnlocked)) && (
        <View style={styles.enrollmentOverlay}>
          <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFillObject} />
          <View style={styles.enrollmentCard}>
            {course.password ? (
              <>
                <Text style={styles.enrollmentSubtitle}>
                  {!enrolled ? t('coursePasswordPrompt') : t('coursePasswordUnlockPromptLegacy')}
                </Text>
                
                <TextInput
                  style={[styles.passwordInput, passwordError ? styles.passwordInputError : null]}
                  placeholder={t('coursePasswordPlaceholder')}
                  placeholderTextColor={theme.colors.textSecondary}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    setPasswordError('');
                  }}
                  secureTextEntry
                  editable={!enrolling}
                />
                
                {passwordError ? (
                  <Text style={styles.errorText}>{passwordError}</Text>
                ) : null}
              </>
            ) : (
              <Text style={styles.enrollmentTitleNoPassword}>
                {t('courseEnrollPromptNoPassword')}
              </Text>
            )}

            <TouchableOpacity
              style={[styles.enrollButton, enrolling && styles.enrollButtonDisabled]}
              onPress={handleEnroll}
              disabled={enrolling}
              activeOpacity={0.8}
            >
              {enrolling ? (
                <ActivityIndicator size="small" color={theme.colors.background} />
              ) : (
                <Text style={styles.enrollButtonText}>{!enrolled ? t('courseEnrollButton') : t('courseUnlock')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    fontSize: theme.typography.h3.fontSize,
    color: theme.colors.textSecondary,
  },
  descriptionCard: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: 0,
    paddingVertical: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  descriptionTitle: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  description: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    lineHeight: theme.typography.body.lineHeight,
  },
  modulesSection: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
  },
  emptyLessonsText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
  },
  enrollmentOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  enrollmentCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    width: '100%',
    maxWidth: 400,
    ...theme.shadows.sm,
  },
  enrollmentTitle: {
    fontSize: theme.typography.h4.fontSize,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  enrollmentTitleNoPassword: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  enrollmentSubtitle: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  passwordInput: {
    backgroundColor: theme.colors.backgroundSecondary,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  passwordInputError: {
    borderColor: theme.colors.error,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.caption.fontSize,
    marginBottom: theme.spacing.md,
  },
  enrollButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
  },
  enrollButtonDisabled: {
    opacity: 0.6,
  },
  enrollButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.background,
  },
});

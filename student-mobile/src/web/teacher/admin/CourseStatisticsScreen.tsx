import React from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';

type QuizAttempt = {
  quizId: number;
  title: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  finishedAt: string;
};

type StudentStats = {
  studentName: string;
  completedLessons: number;
  totalLessons: number;
  progress: number;
  averageScore: number | null;
  quizAttempts: QuizAttempt[];
};

type StatisticsData = {
  courseId: number;
  totalLessons: number;
  students: StudentStats[];
};

type Props = {
  navigation: any;
  route: any;
};

export default function CourseStatisticsScreen({ navigation, route }: Props) {
  const { courseId, courseTitle } = route.params;
  const [loading, setLoading] = React.useState(true);
  const [statistics, setStatistics] = React.useState<StatisticsData | null>(null);
  const [expandedStudent, setExpandedStudent] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: `${courseTitle} - Statistics`,
      headerLeft: () => (
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginLeft: 8 }}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, courseTitle]);

  React.useEffect(() => {
    loadStatistics();
  }, [courseId]);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`http://localhost:4000/courses/${courseId}/statistics`);
      if (!response.ok) throw new Error('Failed to load statistics');
      const data = await response.json();
      setStatistics(data);
    } catch (err) {
      console.error('Error loading statistics:', err);
      setError('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  };

  const toggleStudentExpand = (studentName: string) => {
    setExpandedStudent(expandedStudent === studentName ? null : studentName);
  };

  const getProgressColor = (progress: number) => {
    if (progress >= 80) return '#34C759';
    if (progress >= 50) return '#FF9500';
    return '#FF3B30';
  };

  const getScoreColor = (score: number | null) => {
    if (score === null) return theme.colors.textTertiary;
    if (score >= 80) return '#34C759';
    if (score >= 70) return '#FF9500';
    return '#FF3B30';
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading statistics...</Text>
      </View>
    );
  }

  if (error || !statistics) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle" size={48} color={theme.colors.error} />
        <Text style={styles.errorText}>{error || 'No data available'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadStatistics}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Course Statistics</Text>
        <Text style={styles.headerSubtitle}>
          {statistics.students.length} student{statistics.students.length !== 1 ? 's' : ''} enrolled
        </Text>
      </View>

      {statistics.students.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={64} color={theme.colors.textTertiary} />
          <Text style={styles.emptyText}>No students enrolled yet</Text>
        </View>
      ) : (
        <View style={styles.studentList}>
          {statistics.students.map((student) => (
            <View key={student.studentName} style={styles.studentCard}>
              <TouchableOpacity
                style={styles.studentHeader}
                onPress={() => toggleStudentExpand(student.studentName)}
              >
                <View style={styles.studentHeaderLeft}>
                  <Ionicons name="person-circle" size={40} color={theme.colors.primary} />
                  <View style={styles.studentInfo}>
                    <Text style={styles.studentName}>{student.studentName}</Text>
                    <View style={styles.statsRow}>
                      <View style={styles.statBadge}>
                        <Text style={styles.statLabel}>Progress:</Text>
                        <Text style={[styles.statValue, { color: getProgressColor(student.progress) }]}>
                          {student.progress}%
                        </Text>
                      </View>
                      {student.averageScore !== null && (
                        <View style={styles.statBadge}>
                          <Text style={styles.statLabel}>Avg Score:</Text>
                          <Text style={[styles.statValue, { color: getScoreColor(student.averageScore) }]}>
                            {student.averageScore}%
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
                <Ionicons
                  name={expandedStudent === student.studentName ? 'chevron-up' : 'chevron-down'}
                  size={24}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>

              {expandedStudent === student.studentName && (
                <View style={styles.studentDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                    <Text style={styles.detailText}>
                      Completed {student.completedLessons} of {student.totalLessons} lessons
                    </Text>
                  </View>

                  {student.quizAttempts.length > 0 && (
                    <View style={styles.quizSection}>
                      <Text style={styles.sectionTitle}>Quiz Attempts:</Text>
                      {student.quizAttempts.map((quiz, index) => (
                        <View key={`${quiz.quizId}-${index}`} style={styles.quizAttempt}>
                          <View style={styles.quizHeader}>
                            <Text style={styles.quizTitle}>{quiz.title}</Text>
                            <View style={[styles.scoreBadge, { backgroundColor: getScoreColor(quiz.percentage) }]}>
                              <Text style={styles.scoreText}>
                                {quiz.score}/{quiz.totalQuestions}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.quizDate}>
                            {new Date(quiz.finishedAt).toLocaleDateString()} at{' '}
                            {new Date(quiz.finishedAt).toLocaleTimeString()}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {student.quizAttempts.length === 0 && (
                    <View style={styles.noQuizzes}>
                      <Text style={styles.noQuizzesText}>No quiz attempts yet</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
  },
  errorText: {
    marginTop: theme.spacing.md,
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.error,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
  },
  retryButtonText: {
    color: theme.colors.background,
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
  },
  header: {
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.backgroundSecondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: theme.typography.h2.fontSize,
    fontWeight: theme.typography.h2.fontWeight,
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xl * 2,
  },
  emptyText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textTertiary,
    marginTop: theme.spacing.md,
  },
  studentList: {
    padding: theme.spacing.md,
  },
  studentCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  studentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
  },
  studentHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  studentInfo: {
    marginLeft: theme.spacing.md,
    flex: 1,
  },
  studentName: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  statLabel: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  statValue: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '700',
  },
  studentDetails: {
    padding: theme.spacing.md,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  detailText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textPrimary,
  },
  quizSection: {
    marginTop: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  quizAttempt: {
    backgroundColor: theme.colors.backgroundSecondary,
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
  },
  quizHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  quizTitle: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textPrimary,
    flex: 1,
  },
  scoreBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: theme.borderRadius.sm,
  },
  scoreText: {
    fontSize: theme.typography.caption.fontSize,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  quizDate: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textTertiary,
  },
  noQuizzes: {
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  noQuizzesText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textTertiary,
    fontStyle: 'italic',
  },
});

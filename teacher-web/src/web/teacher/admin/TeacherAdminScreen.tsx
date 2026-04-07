import React from 'react';
import { Platform, View, StyleSheet, TextInput, Text, Alert, Pressable } from 'react-native';
import { useAuth } from 'src/store/AuthContext';
import { theme } from 'src/styles/theme';
import { apiJson } from 'src/services/api';
import { Course } from 'src/types/Course';
import { Quiz } from 'src/types/Quiz';
import CourseListSidebar from './components/CourseListSidebar';
import CourseEditorPanel from './components/CourseEditorPanel';
import ModalForm from './components/ModalForm';
import { LessonItemData } from './components/LessonItem';
import LessonEditScreen from './LessonEditScreen';
import QuizEditScreen from 'src/screens/teacher/QuizEditScreen';
import TeacherCoursesManageScreen from 'src/screens/teacher/CoursesManageScreen';

const MaisHeader: React.FC<{
  displayName: string | null;
  onLogout: () => void;
  onOpenSettings: () => void;
  coursesCount: number;
  studentsCount: number;
  enrollmentsCount: number;
  loadingStats: boolean;
  onStatsPress: () => void;
  showStatistics: boolean;
}> = ({ displayName, onLogout, onOpenSettings, coursesCount, studentsCount, enrollmentsCount, loadingStats, onStatsPress, showStatistics }) => {
  const today = new Date();
  const dateLabel = `${today.getDate()}.${today.getMonth() + 1}.${today.getFullYear()}`;

  return (
    <View style={styles.headerShell}>
      <View style={styles.headerTopRow}>
        <View style={styles.headerTopLeft}>
          <View style={styles.headerStatusDot} />
          <Text style={styles.headerTopText}>logged in as:</Text>
          <Text style={styles.headerTopUser}>{displayName || 'teacher'}</Text>
        </View>
        <View style={styles.headerTopRight}>
          <View style={styles.headerTopBrandPill}>
            <Text style={styles.headerTopBrand}>TECHNICAL UNIVERSITY OF KOŠICE</Text>
          </View>
          <Pressable style={styles.headerSettingsButton} onPress={onOpenSettings}>
            <Text style={styles.headerSettingsText}>Settings</Text>
          </Pressable>
          <Pressable style={styles.headerLogoutButton} onPress={onLogout}>
            <Text style={styles.headerLogoutText}>Log Out</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.headerBrandRow}>
        <View style={styles.headerLogoBadge}>
          <Text style={styles.headerLogoText}>TUKE</Text>
        </View>
        <Text style={styles.headerTitleText}>Learning Portal</Text>
      </View>

      <View style={styles.headerAccentRow} />

      <View style={styles.headerStatsNavRow}>
        <Pressable
          style={styles.headerStatsNavButton}
          onPress={onStatsPress}
        >
          <Text style={styles.headerStatsNavText}>{showStatistics ? 'KURZY' : 'ŠTATISTIKA'}</Text>
        </Pressable>
      </View>

      <View style={styles.headerDateRow}>
        <Text style={styles.headerDateText}>{dateLabel}</Text>
      </View>
    </View>
  );
};

type TeacherStats = {
  coursesCount: number;
  studentsCount: number;
  enrollmentsCount: number;
};

type TeacherStudent = {
  email: string;
  full_name: string;
  enrollments_count: number;
  courses_count: number;
  courses: string[];
};

const TeacherAdminScreen: React.FC<any> = (props) => {
  const { role, email, fullName, userId, logout } = useAuth();
  const isWebTeacher = Platform.OS === 'web' && role === 'teacher';

  const [courses, setCourses] = React.useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = React.useState<string | number | null>(null);
  const [selectedCourse, setSelectedCourse] = React.useState<Course | null>(null);
  const [lessons, setLessons] = React.useState<LessonItemData[]>([]);
  const [quizzesByLesson, setQuizzesByLesson] = React.useState<Record<string | number, Quiz[]>>({});
  const [loadingCourses, setLoadingCourses] = React.useState(false);
  const [loadingLessons, setLoadingLessons] = React.useState(false);
  const [stats, setStats] = React.useState<TeacherStats>({
    coursesCount: 0,
    studentsCount: 0,
    enrollmentsCount: 0,
  });
  const [students, setStudents] = React.useState<TeacherStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = React.useState(false);
  const [loadingStats, setLoadingStats] = React.useState(false);
  const [statsUpdatedAt, setStatsUpdatedAt] = React.useState<Date | null>(null);

  // Modals state
  const [courseModalVisible, setCourseModalVisible] = React.useState(false);
  const [lessonModalVisible, setLessonModalVisible] = React.useState(false);
  const [quizModalVisible, setQuizModalVisible] = React.useState(false);
  const [courseDraft, setCourseDraft] = React.useState<{ title: string; description: string; password: string }>({ title: '', description: '', password: '' });
  const [lessonDraft, setLessonDraft] = React.useState<{ title: string }>({ title: '' });
  const [quizDraft, setQuizDraft] = React.useState<{ title: string }>({ title: '' });
  const [courseSubmitting, setCourseSubmitting] = React.useState(false);
  const [lessonSubmitting, setLessonSubmitting] = React.useState(false);
  const [quizSubmitting, setQuizSubmitting] = React.useState(false);
  const [editingLesson, setEditingLesson] = React.useState<LessonItemData | null>(null);
  const [editingQuiz, setEditingQuiz] = React.useState<Quiz | null>(null);
  const [targetLesson, setTargetLesson] = React.useState<LessonItemData | null>(null);
  const [editingCourseId, setEditingCourseId] = React.useState<string | number | null>(null);
  const [editingLessonData, setEditingLessonData] = React.useState<LessonItemData | null>(null);
  const [editingQuizData, setEditingQuizData] = React.useState<Quiz | null>(null);
  const [showStatistics, setShowStatistics] = React.useState(false);
  const [settingsVisible, setSettingsVisible] = React.useState(false);
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [settingsSubmitting, setSettingsSubmitting] = React.useState(false);

  const confirm = (message: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      return window.confirm(message);
    }
    Alert.alert('Confirm', message, [{ text: 'OK' }]);
    return true;
  };

  const loadCourses = React.useCallback(async () => {
    if (!email) {
      setCourses([]);
      setSelectedCourseId(null);
      return;
    }
    setLoadingCourses(true);
    try {
      const data = await apiJson<Course[]>('/courses/mine');
      setCourses(Array.isArray(data) ? data : []);
      if (!selectedCourseId && Array.isArray(data) && data.length) {
        setSelectedCourseId(data[0].id);
      }
    } finally {
      setLoadingCourses(false);
    }
  }, [selectedCourseId, email]);

  const loadTeacherStats = React.useCallback(async () => {
    if (!email) {
      setStats({ coursesCount: 0, studentsCount: 0, enrollmentsCount: 0 });
      return;
    }

    setLoadingStats(true);
    try {
      const data = await apiJson<TeacherStats>('/courses/mine/stats');
      setStats({
        coursesCount: Number(data?.coursesCount ?? 0),
        studentsCount: Number(data?.studentsCount ?? 0),
        enrollmentsCount: Number(data?.enrollmentsCount ?? 0),
      });
      setStatsUpdatedAt(new Date());
    } catch (error) {
      console.error('Failed to load teacher stats:', error);
      setStats({ coursesCount: 0, studentsCount: 0, enrollmentsCount: 0 });
    } finally {
      setLoadingStats(false);
    }
  }, [email]);

  const loadTeacherStudents = React.useCallback(async () => {
    if (!email) {
      setStudents([]);
      return;
    }

    setLoadingStudents(true);
    try {
      const data = await apiJson<TeacherStudent[]>('/courses/mine/students');
      setStudents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load teacher students:', error);
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  }, [email]);

  const loadCourseDetails = React.useCallback(async (courseId: string | number | null) => {
    if (!courseId) {
      setSelectedCourse(null);
      return;
    }
    try {
      const detail = await apiJson<Course>(`/courses/${courseId}`);
      setSelectedCourse(detail);
    } catch (err) {
      setSelectedCourse(null);
    }
  }, [email]);

  const loadQuizzesForLessons = React.useCallback(async (lessonList: LessonItemData[]) => {
    const pairs: Array<[string | number, Quiz[]]> = await Promise.all(lessonList.map(async (lesson): Promise<[string | number, Quiz[]]> => {
      try {
        const qs = await apiJson<Quiz[]>(`/quizzes?lessonId=${lesson.id}`);
        return [lesson.id, Array.isArray(qs) ? qs : []];
      } catch (e) {
        return [lesson.id, []];
      }
    }));
    const map: Record<string | number, Quiz[]> = {};
    pairs.forEach(([id, qs]) => { map[id] = qs; });
    setQuizzesByLesson(map);
  }, []);

  const loadLessons = React.useCallback(async (courseId: string | number | null) => {
    if (!courseId) {
      setLessons([]);
      setQuizzesByLesson({});
      return;
    }
    setLoadingLessons(true);
    try {
      const data = await apiJson<LessonItemData[]>(`/courses/${courseId}/lessons`);
      const lessonList = Array.isArray(data) ? data : [];
      setLessons(lessonList);
      await loadQuizzesForLessons(lessonList);
    } finally {
      setLoadingLessons(false);
    }
  }, [loadQuizzesForLessons]);

  React.useEffect(() => {
    if (isWebTeacher) {
      loadCourses();
      loadTeacherStats();
    }
  }, [isWebTeacher, loadCourses, loadTeacherStats]);

  React.useEffect(() => {
    loadCourseDetails(selectedCourseId);
    loadLessons(selectedCourseId);
  }, [selectedCourseId, loadCourseDetails, loadLessons]);

  const openCourseModal = (course?: Course) => {
    if (course) {
      setEditingCourseId(course.id);
      setCourseDraft({ title: course.title, description: course.description, password: course.password || '' });
    } else {
      setEditingCourseId(null);
      setCourseDraft({ title: '', description: '', password: '' });
    }
    setCourseModalVisible(true);
  };

  const handleSaveCourse = async () => {
    if (!courseDraft.title.trim()) return;
    if (!editingCourseId && !courseDraft.password?.trim()) {
      alert('Please set a course password');
      return;
    }
    setCourseSubmitting(true);
    try {
      const payload = {
        title: courseDraft.title,
        description: courseDraft.description,
        ...(courseDraft.password?.trim() ? { password: courseDraft.password } : {}),
      };
      if (editingCourseId) {
        console.log('Saving course (EDIT)', { id: editingCourseId, payload, password: courseDraft.password });
        const updated = await apiJson<Course>(`/courses/${editingCourseId}`, { method: 'PATCH' }, payload);
        console.log('Course saved (EDIT)', { ...updated, password: courseDraft.password });
        if (selectedCourse?.id === updated.id) {
          setSelectedCourse(updated);
        }
        setCourses(prev => prev.map(c => c.id === updated.id ? updated : c));
      } else {
        console.log('Saving course (CREATE)', { payload, password: courseDraft.password });
        const created = await apiJson<Course>('/courses', { method: 'POST' }, { ...payload, lessons: [] });
        console.log('Course saved (CREATE)', { ...created, password: courseDraft.password });
        setCourses(prev => [...prev, created]);
        setSelectedCourseId(created.id);
        setSelectedCourse(created);
      }

      await loadTeacherStats();
    } finally {
      setCourseSubmitting(false);
      setCourseModalVisible(false);
      setEditingCourseId(null);
      setCourseDraft({ title: '', description: '', password: '' });
    }
  };

  const handleDeleteCourse = async () => {
    if (!selectedCourse) return;
    const courseId = selectedCourse.id;
    if (!confirm('Delete this course?')) return;
    await apiJson(`/courses/${courseId}`, { method: 'DELETE' });
    setSelectedCourse(null);
    setLessons([]);
    setQuizzesByLesson({});
    setCourses(prev => {
      const updated = prev.filter(c => c.id !== courseId);
      setSelectedCourseId(updated[0]?.id ?? null);
      return updated;
    });
    await loadTeacherStats();
  };

  const handleAddLesson = () => {
    if (!selectedCourse) return;
    setEditingLessonData({
      id: '',
      title: '',
      content: '[]',
      attachment_url: null,
    });
  };

  const handleEditLesson = (lesson: LessonItemData) => {
    setEditingLessonData(lesson);
  };

  const handleSaveLessonFromEditor = async (
    lessonData: { title: string; content: string; attachment_url?: string | null },
    lessonId: string | number | null
  ) => {
    if (!selectedCourse) return;
    try {
      if (lessonId) {
        // Editing an existing lesson
        const updated = await apiJson<LessonItemData>(`/lessons/${lessonId}`, { method: 'PATCH' }, lessonData);
        setLessons(prev => prev.map(l => l.id === updated.id ? updated : l));
      } else {
        // Creating a new lesson
        const created = await apiJson<LessonItemData>(`/courses/${selectedCourse.id}/lessons`, { method: 'POST' }, { ...lessonData, attachment_url: lessonData.attachment_url ?? null });
        setLessons(prev => [...prev, created]);
        
        // Automatically create an empty quiz for the new lesson
        const newQuiz = await apiJson<Quiz>('/quizzes', { method: 'POST' }, { 
          title: 'Quiz', // create a quiz without a name (simple title "Quiz")
          lessonId: created.id 
        });
        
        // Link the quiz to the lesson
        await apiJson(`/lessons/${created.id}`, { method: 'PATCH' }, { quizId: newQuiz.id });
        
        // Update the quiz list
        setQuizzesByLesson(prev => ({ ...prev, [created.id]: [newQuiz] }));
      }
      await loadLessons(selectedCourse.id);
    } catch (error) {
      console.error('Error saving lesson:', error);
      alert('Error: ' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleOpenQuizFromLessonEditor = async (lessonId: string | number) => {
    try {
      const lesson = await apiJson<LessonItemData>(`/lessons/${lessonId}`);
      let quiz: Quiz | null = null;

      if (lesson?.quizId) {
        quiz = await apiJson<Quiz>(`/quizzes/${lesson.quizId}`);
      }

      if (!quiz) {
        quiz = await apiJson<Quiz>('/quizzes', { method: 'POST' }, { title: 'Quiz', lessonId });
        await apiJson(`/lessons/${lessonId}`, { method: 'PATCH' }, { quizId: quiz.id });
      }

      if (quiz) {
        setEditingLessonData(null);
        setEditingQuizData(quiz);
      }
    } catch (error) {
      alert('Error: ' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleSaveLesson = async () => {
    if (!selectedCourse || !lessonDraft.title.trim()) return;
    setLessonSubmitting(true);
    try {
      if (editingLesson) {
        const updated = await apiJson<LessonItemData>(`/lessons/${editingLesson.id}`, { method: 'PATCH' }, { title: lessonDraft.title });
        setLessons(prev => prev.map(l => l.id === updated.id ? updated : l));
      } else {
        const created = await apiJson<LessonItemData>(`/courses/${selectedCourse.id}/lessons`, { method: 'POST' }, { title: lessonDraft.title, content: '[]', attachment_url: null });
        setLessons(prev => [...prev, created]);
      }
      await loadLessons(selectedCourse.id);
    } finally {
      setLessonSubmitting(false);
      setLessonModalVisible(false);
      setEditingLesson(null);
    }
  };

  const handleDeleteLesson = async (lesson: LessonItemData) => {
    if (!confirm('Delete this lesson?')) return;
    await apiJson(`/lessons/${lesson.id}`, { method: 'DELETE' });
    setLessons(prev => prev.filter(l => l.id !== lesson.id));
    setQuizzesByLesson(prev => {
      const copy = { ...prev };
      delete copy[lesson.id];
      return copy;
    });
  };

  const handleAddQuiz = (lesson: LessonItemData) => {
    setTargetLesson(lesson);
    setEditingQuiz(null);
    setQuizDraft({ title: '' });
    setQuizModalVisible(true);
  };

  const handleEditQuiz = (quiz: Quiz, lesson: LessonItemData) => {
    setEditingQuizData(quiz);
  };

  const handleSaveQuiz = async () => {
    if (!targetLesson || !quizDraft.title.trim()) return;
    setQuizSubmitting(true);
    try {
      const quizTitle = quizDraft.title.trim() || 'Quiz';
      if (editingQuiz) {
        const updated = await apiJson<Quiz>(`/quizzes/${editingQuiz.id}`, { method: 'PATCH' }, { title: quizTitle });
        setQuizzesByLesson(prev => ({ ...prev, [targetLesson.id]: (prev[targetLesson.id] || []).map(q => q.id === updated.id ? updated : q) }));
      } else {
        console.log('[Quiz] Sending POST /quizzes:', { title: quizTitle, lessonId: targetLesson.id });
        const created = await apiJson<Quiz>('/quizzes', { method: 'POST' }, { title: quizTitle, lessonId: targetLesson.id });
        console.log('[Quiz] Created:', created);
        setQuizzesByLesson(prev => ({ ...prev, [targetLesson.id]: [...(prev[targetLesson.id] || []), created] }));
        
        // Link the quiz to the lesson
        console.log('[Quiz] Linking quiz', created.id, 'to lesson', targetLesson.id);
        await apiJson(`/lessons/${targetLesson.id}`, { method: 'PATCH' }, { quizId: created.id });
        console.log('[Quiz] Linked to lesson');
        
        // Immediately open the inline editor
        setQuizModalVisible(false);
        setEditingQuiz(null);
        setTargetLesson(null);
        setQuizSubmitting(false);
        setEditingQuizData(created);
        return;
      }
    } catch (error) {
      console.error('[Quiz] Error saving quiz:', error);
      alert('Error: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setQuizSubmitting(false);
      setQuizModalVisible(false);
      setEditingQuiz(null);
      setTargetLesson(null);
    }
  };

  const handleDeleteQuiz = async (quiz: Quiz, lesson: LessonItemData) => {
    if (!confirm('Delete this quiz?')) return;
    await apiJson(`/quizzes/${quiz.id}`, { method: 'DELETE' });
    setQuizzesByLesson(prev => ({ ...prev, [lesson.id]: (prev[lesson.id] || []).filter(q => q.id !== quiz.id) }));
  };

  const toggleStatisticsView = async () => {
    if (!showStatistics) {
      await Promise.allSettled([loadTeacherStats(), loadTeacherStudents()]);
    }
    setShowStatistics(prev => !prev);
  };

  const handleCloseSettings = () => {
    setSettingsVisible(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleSaveSettings = async () => {
    if (!userId) {
      Alert.alert('Помилка', 'Користувач недоступний');
      return;
    }
    const hasPasswordInput = Boolean(currentPassword || newPassword || confirmPassword);

    if (!hasPasswordInput) {
      Alert.alert('Інфо', 'Немає змін для збереження');
      return;
    }

    if (hasPasswordInput) {
      if (!currentPassword || !newPassword || !confirmPassword) {
        Alert.alert('Перевірка', 'Будь ласка, заповніть усі поля пароля');
        return;
      }

      if (newPassword.length < 6) {
        Alert.alert('Перевірка', 'Новий пароль має містити щонайменше 6 символів');
        return;
      }

      if (newPassword !== confirmPassword) {
        Alert.alert('Перевірка', 'Нові паролі не збігаються');
        return;
      }
    }

    setSettingsSubmitting(true);

    try {
      await apiJson<{ message: string }>(
        '/auth/change-password',
        { method: 'POST' },
        { userId, currentPassword, newPassword }
      );

      Alert.alert('Успіх', 'Налаштування профілю успішно оновлено');
      handleCloseSettings();
    } catch (error: any) {
      Alert.alert('Помилка', error?.message || 'Не вдалося зберегти налаштування');
    } finally {
      setSettingsSubmitting(false);
    }
  };

  if (!isWebTeacher) {
    return <TeacherCoursesManageScreen {...props} />;
  }

  const updatedAtLabel = statsUpdatedAt
    ? `${statsUpdatedAt.getHours().toString().padStart(2, '0')}:${statsUpdatedAt.getMinutes().toString().padStart(2, '0')}`
    : '—';

  return (
    <View style={styles.page}>
      <MaisHeader
        displayName={fullName || email}
        onLogout={logout}
        onOpenSettings={() => setSettingsVisible(true)}
        coursesCount={stats.coursesCount}
        studentsCount={stats.studentsCount}
        enrollmentsCount={stats.enrollmentsCount}
        loadingStats={loadingStats}
        onStatsPress={toggleStatisticsView}
        showStatistics={showStatistics}
      />

      {showStatistics ? (
        <View style={styles.statisticsWrap}>
          <View style={styles.statsHeaderRow}>
            <Text style={styles.statsHeaderTitle}>Teacher Statistics</Text>
            <Text style={styles.statsHeaderHint}>Updated: {loadingStats ? '…' : updatedAtLabel}</Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statsCard}>
              <Text style={styles.statsLabel}>My courses</Text>
              <Text style={styles.statsValue}>{loadingStats ? '…' : stats.coursesCount}</Text>
            </View>

            <View style={styles.statsCard}>
              <Text style={styles.statsLabel}>Users on my courses</Text>
              <Text style={styles.statsValue}>{loadingStats ? '…' : stats.studentsCount}</Text>
            </View>

            <View style={styles.statsCard}>
              <Text style={styles.statsLabel}>Total enrollments</Text>
              <Text style={styles.statsValue}>{loadingStats ? '…' : stats.enrollmentsCount}</Text>
            </View>
          </View>

          <View style={styles.studentsSection}>
            <Text style={styles.studentsTitle}>Students list</Text>
            {loadingStudents ? (
              <Text style={styles.studentsHint}>Loading students…</Text>
            ) : students.length === 0 ? (
              <Text style={styles.studentsHint}>No enrolled students yet.</Text>
            ) : (
              <View style={styles.studentsList}>
                {students.map((student, index) => (
                  <View key={student.email} style={styles.studentsListItem}>
                    <Text style={styles.studentsListMarker}>{index + 1}.</Text>
                    <View style={styles.studentsListContent}>
                      <Text style={styles.studentName}>{student.full_name}</Text>
                      <Text style={styles.studentMeta}>{student.email || '—'}</Text>
                      <Text style={styles.studentCourses}>Courses: {student.courses.join(', ')}</Text>
                      <Text style={styles.studentMeta}>Courses count: {student.courses_count} · Enrollments: {student.enrollments_count}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.root}>
          <CourseListSidebar
            courses={courses}
            selectedId={selectedCourseId}
            loading={loadingCourses}
            onSelect={setSelectedCourseId}
            onAdd={() => openCourseModal()}
            onRefresh={loadCourses}
          />

          <View style={[styles.main, (editingLessonData || editingQuizData) && styles.mainNoPadding]}>
            {editingLessonData ? (
              <LessonEditScreen
                navigation={{ setOptions: () => {}, goBack: () => setEditingLessonData(null) }}
                route={{
                  params: {
                    lesson: editingLessonData,
                    courseId: selectedCourse?.id,
                    onSave: async (lessonData: any) => {
                      await handleSaveLessonFromEditor(lessonData, editingLessonData.id || null);
                      setEditingLessonData(null);
                    },
                    onOpenQuiz: async (lessonId: string | number) => {
                      await handleOpenQuizFromLessonEditor(lessonId);
                    },
                  },
                }}
              />
            ) : editingQuizData ? (
              <QuizEditScreen
                navigation={{ setOptions: () => {}, goBack: () => setEditingQuizData(null) }}
                route={{
                  params: {
                    quizId: editingQuizData.id,
                  },
                }}
              />
            ) : (
              <CourseEditorPanel
                course={selectedCourse}
                lessons={lessons}
                quizzesByLesson={quizzesByLesson}
                loadingLessons={loadingLessons}
                onEditCourse={() => openCourseModal(selectedCourse || undefined)}
                onDeleteCourse={handleDeleteCourse}
                onAddLesson={handleAddLesson}
                onEditLesson={handleEditLesson}
                onDeleteLesson={handleDeleteLesson}
                onAddQuiz={handleAddQuiz}
                onEditQuiz={handleEditQuiz}
                onDeleteQuiz={handleDeleteQuiz}
              />
            )}
          </View>
        </View>
      )}

      <ModalForm
        visible={courseModalVisible}
        title={editingCourseId ? 'Edit Course' : 'Create Course'}
        submitting={courseSubmitting}
        onClose={() => setCourseModalVisible(false)}
        onSubmit={handleSaveCourse}
      >
        <Text style={styles.label}>Title</Text>
        <TextInput
          editable
          value={courseDraft.title}
          onChangeText={(text) => setCourseDraft(prev => ({ ...prev, title: text }))}
          placeholder="Course title"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.input}
        />
        <Text style={styles.label}>Description</Text>
        <TextInput
          editable
          value={courseDraft.description}
          onChangeText={(text) => setCourseDraft(prev => ({ ...prev, description: text }))}
          placeholder="Description"
          placeholderTextColor={theme.colors.textTertiary}
          style={[styles.input, styles.multiline]}
          multiline
        />
        <Text style={styles.label}>Password {editingCourseId ? '(optional)' : '(required)'}</Text>
        <TextInput
          editable
          value={courseDraft.password}
          onChangeText={(text) => setCourseDraft(prev => ({ ...prev, password: text }))}
          placeholder="Course password"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.input}
          secureTextEntry={false}
        />
      </ModalForm>

      <ModalForm
        visible={lessonModalVisible}
        title={editingLesson ? 'Edit Lesson' : 'Add Lesson'}
        submitting={lessonSubmitting}
        onClose={() => { setLessonModalVisible(false); setEditingLesson(null); }}
        onSubmit={handleSaveLesson}
      >
        <Text style={styles.label}>Lesson title</Text>
        <TextInput
          editable
          value={lessonDraft.title}
          onChangeText={(text) => setLessonDraft({ title: text })}
          placeholder="Lesson title"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.input}
        />
      </ModalForm>

      <ModalForm
        visible={quizModalVisible}
        title={editingQuiz ? 'Edit Quiz' : 'Add Quiz'}
        submitting={quizSubmitting}
        onClose={() => { setQuizModalVisible(false); setEditingQuiz(null); setTargetLesson(null); }}
        onSubmit={handleSaveQuiz}
      >
        <Text style={styles.label}>Quiz title</Text>
        <TextInput
          editable
          value={quizDraft.title}
          onChangeText={(text) => setQuizDraft({ title: text })}
          placeholder="Quiz title"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.input}
        />
      </ModalForm>

      {settingsVisible && (
        <View style={styles.settingsOverlay}>
          <Pressable style={styles.settingsBackdrop} onPress={() => handleCloseSettings()} />
          <View style={styles.settingsDialog}>
            <View style={styles.settingsHeaderRow}>
              <View style={styles.settingsHeaderTextWrap}>
                <Text style={styles.settingsTitle}>Налаштування профілю</Text>
                <Text style={styles.settingsSubtitle}>Керуйте акаунтом і безпекою, не покидаючи цю сторінку</Text>
              </View>
              <Pressable style={styles.settingsCloseButton} onPress={() => handleCloseSettings()}><Text style={styles.settingsCloseText}>Закрити</Text></Pressable>
            </View>

            <View style={styles.settingsSectionsRow}>
              <View style={styles.settingsSection}>
                <Text style={[styles.settingsSectionTitle, styles.settingsCompactLabel]}>Профіль</Text>
                <Text style={[styles.settingsSectionHint, styles.settingsCompactLabel]}>Ідентифікатор облікового запису привʼязаний до email</Text>
                <Text style={[styles.label, styles.settingsCompactLabel]}>Email</Text>
                <TextInput
                  editable={false}
                  value={email || ''}
                  placeholder="Email"
                  placeholderTextColor={theme.colors.textTertiary}
                  style={[styles.input, styles.settingsCompactField, styles.settingsSoftBorder]}
                />
              </View>

              <View style={styles.settingsSection}>
                <Text style={[styles.settingsSectionTitle, styles.settingsCompactLabel]}>Безпека</Text>
                <Text style={[styles.settingsSectionHint, styles.settingsCompactLabel]}>Оновіть пароль</Text>
                <Text style={[styles.label, styles.settingsCompactLabel]}>Поточний пароль</Text>
                <TextInput
                  editable
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="none"
                  importantForAutofill="no"
                  autoCorrect={false}
                  placeholder="Поточний пароль"
                  placeholderTextColor={theme.colors.textTertiary}
                  style={[styles.input, styles.settingsCompactField, styles.settingsSoftBorder]}
                />
                <Text style={[styles.label, styles.settingsCompactLabel]}>Новий пароль</Text>
                <TextInput
                  editable
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="newPassword"
                  importantForAutofill="no"
                  autoCorrect={false}
                  placeholder="Новий пароль"
                  placeholderTextColor={theme.colors.textTertiary}
                  style={[styles.input, styles.settingsCompactField, styles.settingsSoftBorder]}
                />
                <Text style={[styles.label, styles.settingsCompactLabel]}>Підтвердьте новий пароль</Text>
                <TextInput
                  editable
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="newPassword"
                  importantForAutofill="no"
                  autoCorrect={false}
                  placeholder="Підтвердьте новий пароль"
                  placeholderTextColor={theme.colors.textTertiary}
                  style={[styles.input, styles.settingsCompactField, styles.settingsSoftBorder]}
                />
                <Pressable
                  style={[styles.settingsSaveButton, styles.settingsCompactButton, settingsSubmitting && styles.settingsSaveButtonDisabled]}
                  onPress={handleSaveSettings}
                  disabled={settingsSubmitting}
                >
                  <Text style={styles.settingsSaveText}>{settingsSubmitting ? 'Збереження...' : 'Зберегти зміни'}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    minHeight: '100vh' as any,
    backgroundColor: theme.colors.background,
  },
  headerShell: {
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTopRow: {
    minHeight: 30,
    backgroundColor: theme.colors.backgroundSecondary,
    paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  headerTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  headerStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.success,
  },
  headerTopText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  headerTopUser: {
    ...theme.typography.caption,
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  headerTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  headerAccentRow: {
    minHeight: 6,
    backgroundColor: theme.colors.warning,
  },
  headerStatsNavRow: {
    minHeight: 36,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerStatsNavButton: {
    backgroundColor: theme.colors.warning,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  headerStatsNavText: {
    ...theme.typography.caption,
    color: theme.colors.background,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  headerTopBrandPill: {
    backgroundColor: theme.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.round,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  headerTopBrand: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  headerLogoutButton: {
    backgroundColor: theme.colors.primary,
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
    borderRadius: theme.borderRadius.round,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  headerSettingsButton: {
    backgroundColor: theme.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.round,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  headerLogoutText: {
    ...theme.typography.caption,
    color: theme.colors.background,
    fontWeight: '600',
  },
  headerSettingsText: {
    ...theme.typography.caption,
    color: theme.colors.textPrimary,
    fontWeight: '600',
  },
  headerBrandRow: {
    minHeight: 48,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  headerLogoBadge: {
    backgroundColor: theme.colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  headerLogoText: {
    ...theme.typography.h3,
    color: theme.colors.primary,
    fontWeight: '700',
    letterSpacing: 1,
  },
  headerTitleText: {
    ...theme.typography.label,
    color: theme.colors.textSecondary,
    letterSpacing: 0.5,
  },
  statisticsWrap: {
    padding: theme.spacing.xl,
    gap: theme.spacing.lg,
  },
  statsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  statsHeaderTitle: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
  },
  statsHeaderHint: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.lg,
  },
  studentsSection: {
    gap: theme.spacing.md,
  },
  studentsList: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
  },
  studentsListItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  studentsListMarker: {
    ...theme.typography.label,
    color: theme.colors.textSecondary,
    minWidth: 24,
    textAlign: 'right',
  },
  studentsListContent: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  studentsTitle: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
  },
  studentsHint: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  studentName: {
    ...theme.typography.label,
    color: theme.colors.textPrimary,
  },
  studentMeta: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  studentCourses: {
    ...theme.typography.caption,
    color: theme.colors.textTertiary,
  },
  statsCard: {
    minWidth: 280,
    flexGrow: 1,
    flexBasis: 280,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  statsLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  statsValue: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  statsHint: {
    ...theme.typography.caption,
    color: theme.colors.textTertiary,
    marginTop: theme.spacing.xs,
  },
  headerDateRow: {
    minHeight: 24,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerDateText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
  },
  main: {
    flex: 1,
    padding: theme.spacing.xl,
  },
  mainNoPadding: {
    padding: 0,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  multiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  settingsOverlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  settingsBackdrop: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.overlay,
  },
  settingsDialog: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '88%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
    ...theme.shadows.lg,
  },
  settingsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: theme.colors.border,
  },
  settingsHeaderTextWrap: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  settingsTitle: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
  },
  settingsSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  settingsCloseButton: {
    borderRadius: theme.borderRadius.round,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.surfaceVariant,
  },
  settingsCloseText: {
    ...theme.typography.caption,
    color: theme.colors.textPrimary,
    fontWeight: '600',
  },
  settingsSectionsRow: {
    flexDirection: 'column',
    gap: theme.spacing.lg,
    alignItems: 'stretch',
  },
  settingsSection: {
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.backgroundSecondary,
    padding: theme.spacing.md,
  },
  settingsSectionTitle: {
    ...theme.typography.label,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },
  settingsSectionHint: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  readonlyField: {
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.surfaceVariant,
  },
  settingsCompactField: {
    width: '100%',
    maxWidth: 340,
    alignSelf: 'center',
  },
  settingsCompactLabel: {
    width: '100%',
    maxWidth: 340,
    alignSelf: 'center',
  },
  settingsSoftBorder: {
    borderWidth: 0.5,
    borderColor: theme.colors.border,
  },
  readonlyValue: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
  },
  settingsSaveButton: {
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    ...theme.shadows.sm,
  },
  settingsCompactButton: {
    width: '100%',
    maxWidth: 340,
    alignSelf: 'center',
  },
  settingsSaveButtonDisabled: {
    opacity: 0.7,
  },
  settingsSaveText: {
    ...theme.typography.label,
    color: theme.colors.background,
    fontWeight: '700',
  },
});

export default TeacherAdminScreen;

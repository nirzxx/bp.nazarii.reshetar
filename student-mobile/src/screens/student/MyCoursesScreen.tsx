import React from 'react';
import { View, FlatList, Text, StyleSheet } from 'react-native';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import { CourseItem } from 'src/components/CourseItem';
import { getEnrolledCourses } from 'src/services/api';
import { ROUTES } from 'src/types/navigation';
import { logFail, logSuccess } from 'src/utils/actionLogger';

export default function MyCoursesScreen({ navigation }: any) {
  const { userId } = useAuth();
  const { t } = useLanguage();
  const [courses, setCourses] = React.useState<any[]>([]);

  React.useEffect(() => {
    (async () => {
      if (!userId) return;
      try {
        const data = await getEnrolledCourses(userId);
        setCourses(data);
        logSuccess('LOAD_MY_COURSES');
      } catch (error) {
        logFail('LOAD_MY_COURSES');
      }
    })();
  }, [userId]);

  if (!userId) return <Text style={styles.info}>{t('myCoursesNotLoggedIn')}</Text>;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={courses}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <CourseItem course={item} onPress={() => navigation.navigate(ROUTES.COURSE_DETAILS, { courseId: item.id })} />
        )}
        ListEmptyComponent={<Text style={styles.info}>{t('myCoursesEmpty')}</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  info: { padding: 16, color: '#666' },
});

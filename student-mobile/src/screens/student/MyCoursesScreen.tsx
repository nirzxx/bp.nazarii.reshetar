import React from 'react';
import { View, FlatList, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from 'src/store/AuthContext';
import { CourseItem } from 'src/components/CourseItem';

const API_URL = 'http://localhost:4000';

export default function MyCoursesScreen({ navigation }: any) {
  const { username } = useAuth();
  const [courses, setCourses] = React.useState<any[]>([]);

  React.useEffect(() => {
    (async () => {
      if (!username) return;
      const res = await fetch(`${API_URL}/enrollments/${username}`);
      const data = await res.json();
      setCourses(data);
    })();
  }, [username]);

  if (!username) return <Text style={styles.info}>Not logged in</Text>;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={courses}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <CourseItem course={item} onPress={() => navigation.navigate('CourseDetail', { id: item.id })} />
        )}
        ListEmptyComponent={<Text style={styles.info}>No enrolled courses.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  info: { padding: 16, color: '#666' },
});

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Linking, Image, Alert } from 'react-native';
import { QuizPlayer } from 'src/components/QuizPlayer';

const isImageUrl = (url: string) => {
  return /\.(jpg|jpeg|png|gif|bmp|webp|svg)$/i.test(url);
};

export default function LessonDetailScreen({ route }: any) {
  const { lesson } = route.params || {};
  
  const blocks = React.useMemo(() => {
    if (!lesson?.content) return [];
    try {
      const parsed = JSON.parse(lesson.content);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [lesson?.content]);

  if (!lesson) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Module not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
      <Text style={styles.title}>{lesson.title}</Text>
      
      <View style={styles.contentSection}>
        <Text style={styles.sectionTitle}>Module Content</Text>
        {blocks.length > 0 ? (
          blocks.map((block: any) => (
            <View key={block.id} style={styles.blockContainer}>
              {block.type === 'text' ? (
                <Text style={styles.content}>{block.content}</Text>
              ) : block.type === 'image' && block.url ? (
                <View style={styles.imageBlock}>
                  <Image 
                    source={{ uri: block.url }}
                    style={styles.image}
                    resizeMode="contain"
                  />
                  <TouchableOpacity
                    style={styles.linkButton}
                    onPress={() => Linking.openURL(block.url)}
                  >
                    <Text style={styles.linkText}>Open Full Size</Text>
                  </TouchableOpacity>
                </View>
              ) : block.type === 'quiz' && block.quizId ? (
                <View style={styles.quizBlock}>
                  <QuizPlayer 
                    quizId={block.quizId} 
                    onSubmitted={({ score, total }) => {
                      Alert.alert('Quiz Result', `Your score: ${score}/${total}`, [{ text: 'OK' }]);
                    }}
                  />
                </View>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No content available</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  container: {
    padding: 20,
    gap: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  contentSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#555',
    marginBottom: 12,
  },
  content: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333',
  },
  attachmentSection: {
    backgroundColor: '#e7f3ff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#b3d9ff',
  },
  attachmentButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  attachmentButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  attachmentUrl: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  image: {
    width: '100%',
    height: 300,
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: '#F2F2F7',
  },
  linkButton: {
    padding: 10,
    alignItems: 'center',
  },
  linkText: {
    color: '#007AFF',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  blockContainer: {
    marginBottom: 16,
  },
  imageBlock: {
    marginVertical: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  quizBlock: {
    marginVertical: 8,
  },
});

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Linking, Alert, Platform, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { QuizPlayer } from 'src/components/QuizPlayer';
import { WebView } from 'react-native-webview';
import { useLanguage } from 'src/store/LanguageContext';

const jsKeywords = new Set([
  'abstract', 'await', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const',
  'continue', 'debugger', 'default', 'delete', 'do', 'double', 'else', 'enum', 'export', 'extends',
  'false', 'final', 'finally', 'float', 'for', 'function', 'goto', 'if', 'implements', 'import',
  'in', 'instanceof', 'int', 'interface', 'let', 'long', 'native', 'new', 'null', 'package',
  'private', 'protected', 'public', 'return', 'short', 'static', 'super', 'switch', 'synchronized',
  'this', 'throw', 'throws', 'transient', 'true', 'try', 'typeof', 'var', 'void', 'volatile',
  'while', 'with', 'yield', 'async', 'of', 'from', 'as', 'any', 'type', 'never',
]);

const jsBooleans = new Set(['true', 'false', 'null', 'undefined']);

type CodeTokenType = 'keyword' | 'string' | 'number' | 'comment' | 'boolean' | 'operator' | 'plain';
type CodeToken = { value: string; type: CodeTokenType };

export default function LessonDetailScreen({ route }: any) {
  const { lesson } = route.params || {};
  const { t } = useLanguage();

  const inlinePdfUrl = React.useMemo(() => {
    const input = (lesson?.attachment_url || '').trim();
    if (!input) return '';

    try {
      const parsed = new URL(input);
      const host = parsed.hostname.toLowerCase();
      if (host.includes('drive.google.com')) {
        const filePathMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
        const fileId = filePathMatch?.[1] || parsed.searchParams.get('id');
        if (fileId) return `https://drive.google.com/file/d/${fileId}/preview`;
      }

      return `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(input)}&chrome=false`;
    } catch {
      return input;
    }
  }, [lesson?.attachment_url]);

  const normalizeImageUrl = (rawUrl?: string) => {
    const input = (rawUrl || '').trim();
    if (!input) return '';
    try {
      const parsed = new URL(input);
      if (parsed.hostname.includes('google.') && parsed.pathname.includes('/imgres')) {
        const imgUrl = parsed.searchParams.get('imgurl');
        if (imgUrl) return decodeURIComponent(imgUrl);
      }
    } catch {
      return input;
    }
    return input;
  };

  const blocks = React.useMemo(() => {
    if (!lesson?.content) return [];
    try {
      const parsed = JSON.parse(lesson.content);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [lesson?.content]);

  const tokenizeJsLine = (line: string): CodeToken[] => {
    const tokens: CodeToken[] = [];
    let index = 0;

    const push = (value: string, type: CodeTokenType) => {
      if (value.length > 0) tokens.push({ value, type });
    };

    while (index < line.length) {
      const current = line[index];
      const next = line[index + 1];

      if (current === '/' && next === '/') {
        push(line.slice(index), 'comment');
        break;
      }

      if (current === '"' || current === '\'' || current === '`') {
        const quote = current;
        let end = index + 1;
        while (end < line.length) {
          if (line[end] === '\\') {
            end += 2;
            continue;
          }
          if (line[end] === quote) {
            end += 1;
            break;
          }
          end += 1;
        }
        push(line.slice(index, end), 'string');
        index = end;
        continue;
      }

      if (/\d/.test(current)) {
        let end = index + 1;
        while (end < line.length && /[\d_.]/.test(line[end])) end += 1;
        push(line.slice(index, end), 'number');
        index = end;
        continue;
      }

      if (/[A-Za-z_$]/.test(current)) {
        let end = index + 1;
        while (end < line.length && /[A-Za-z0-9_$]/.test(line[end])) end += 1;
        const word = line.slice(index, end);
        if (jsKeywords.has(word)) {
          push(word, 'keyword');
        } else if (jsBooleans.has(word)) {
          push(word, 'boolean');
        } else {
          push(word, 'plain');
        }
        index = end;
        continue;
      }

      if (/[=+\-*/%<>!&|?:.]/.test(current)) {
        let end = index + 1;
        while (end < line.length && /[=+\-*/%<>!&|?:.]/.test(line[end])) end += 1;
        push(line.slice(index, end), 'operator');
        index = end;
        continue;
      }

      push(current, 'plain');
      index += 1;
    }

    return tokens;
  };

  const getTokenStyle = (type: CodeTokenType) => {
    switch (type) {
      case 'keyword':
        return styles.codeKeyword;
      case 'string':
        return styles.codeString;
      case 'number':
        return styles.codeNumber;
      case 'comment':
        return styles.codeComment;
      case 'boolean':
        return styles.codeBoolean;
      case 'operator':
        return styles.codeOperator;
      default:
        return styles.codePlain;
    }
  };

  const renderHighlightedCode = (code: string, language: string = 'code') => {
    const lang = (language || 'code').toLowerCase();
    const shouldHighlight = ['js', 'javascript', 'ts', 'typescript', 'jsx', 'tsx'].includes(lang);

    if (!shouldHighlight) {
      return <Text style={styles.codeText}>{code}</Text>;
    }

    const lines = code.split('\n');

    return (
      <Text style={styles.codeText}>
        {lines.map((line, lineIndex) => (
          <Text key={`line-${lineIndex}`}>
            {tokenizeJsLine(line).map((token, tokenIndex) => (
              <Text key={`token-${lineIndex}-${tokenIndex}`} style={getTokenStyle(token.type)}>
                {token.value}
              </Text>
            ))}
            {lineIndex < lines.length - 1 ? '\n' : ''}
          </Text>
        ))}
      </Text>
    );
  };

  const renderCodeBlock = (key: string, code: string, language: string = 'code') => (
    <View key={key} style={styles.codeBlock}>
      <View style={styles.codeHeader}>
        <Text style={styles.codeLanguage}>{language || 'code'}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled={true} scrollEnabled={true}>
        {renderHighlightedCode(code, language)}
      </ScrollView>
    </View>
  );


  if (!lesson) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>{t('lessonModuleNotFound')}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
      <Text style={styles.title}>{lesson.title}</Text>

      {!!inlinePdfUrl && (
        <View style={styles.inlinePdfSection}>
          <WebView
            source={{ uri: inlinePdfUrl }}
            style={styles.inlinePdfViewer}
            originWhitelist={["*"]}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState
            renderLoading={() => (
              <View style={styles.inlinePdfLoader}>
                <ActivityIndicator size="small" color="#007AFF" />
                <Text style={styles.inlinePdfLoaderText}>{t('lessonPdfLoading')}</Text>
              </View>
            )}
          />
        </View>
      )}
      
      {blocks.length > 0 && (
        <View style={styles.contentSection}>
          <Text style={styles.sectionTitle}>{t('lessonModuleContent')}</Text>
          {blocks.map((block: any) => (
            <View key={block.id} style={styles.blockContainer}>
              {block.type === 'text' ? (
                <Text style={styles.content}>{block.content}</Text>
              ) : block.type === 'code' && block.code ? (
                renderCodeBlock(block.id || `code-${block.id}`, block.code, block.language || 'js')
              ) : block.type === 'image' && block.url ? (
                <View style={styles.imageBlock}>
                  <Image 
                    source={{ uri: normalizeImageUrl(block.url) }}
                    style={styles.image}
                    contentFit="contain"
                  />
                  <TouchableOpacity
                    style={styles.linkButton}
                    onPress={() => Linking.openURL(normalizeImageUrl(block.url))}
                  >
                    <Text style={styles.linkText}>{t('lessonOpenFullSize')}</Text>
                  </TouchableOpacity>
                </View>
              ) : block.type === 'quiz' && block.quizId ? (
                <View style={styles.quizBlock}>
                  <QuizPlayer 
                    quizId={block.quizId} 
                    onSubmitted={({ score, total }) => {
                      const message = t('lessonQuizResultScoreTemplate')
                        .replace('{score}', String(score))
                        .replace('{total}', String(total));
                      Alert.alert(t('lessonQuizResultTitle'), message, [{ text: t('commonOk') }]);
                    }}
                  />
                </View>
              ) : null}
            </View>
          ))}
        </View>
      )}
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
  inlinePdfSection: {
    height: 520,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  inlinePdfViewer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  inlinePdfLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  inlinePdfLoaderText: {
    fontSize: 12,
    color: '#666',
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
  codeBlock: {
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    padding: 12,
    marginVertical: 12,
  },
  codeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  codeLanguage: {
    color: '#858585',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  codeText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    lineHeight: 20,
  },
  codeKeyword: {
    color: '#569CD6',
  },
  codeString: {
    color: '#CE9178',
  },
  codeNumber: {
    color: '#B5CEA8',
  },
  codeComment: {
    color: '#6A9955',
    fontStyle: 'italic',
  },
  codeBoolean: {
    color: '#569CD6',
  },
  codeOperator: {
    color: '#D4D4D4',
  },
  codePlain: {
    color: '#D4D4D4',
  },
});

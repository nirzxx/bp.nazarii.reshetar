import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import NativePdfViewer, { toNativePdfUrl } from 'src/components/NativePdfViewer';
import { theme } from 'src/styles/theme';
import { useLanguage } from 'src/store/LanguageContext';

export default function PdfViewerScreen({ route }: any) {
  const { url } = route.params || {};
  const { t } = useLanguage();
  const nativePdfUrl = React.useMemo(() => toNativePdfUrl(String(url || '').trim()), [url]);

  if (!nativePdfUrl) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>{t('pdfLinkMissing')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.viewerCard}>
        <NativePdfViewer url={nativePdfUrl} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 0,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    padding: theme.spacing.lg,
  },
  viewerCard: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  errorText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.error,
    textAlign: 'center',
  },
});


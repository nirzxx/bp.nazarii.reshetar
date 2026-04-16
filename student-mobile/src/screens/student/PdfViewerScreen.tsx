import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';
import { useLanguage } from 'src/store/LanguageContext';

let Pdf: any = null;
try {
  Pdf = require('react-native-pdf').default;
} catch (e) {
  console.warn('react-native-pdf not available, will use WebView fallback');
}

export default function PdfViewerScreen({ route }: any) {
  const { url } = route.params || {};
  const { t } = useLanguage();
  const [forceWebFallback, setForceWebFallback] = React.useState(false);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageCount, setPageCount] = React.useState(0);

  const inputUrl = String(url || '').trim();

  const getGoogleDriveFileId = React.useCallback((rawUrl?: string) => {
    const input = (rawUrl || '').trim();
    if (!input) return null;

    try {
      const parsed = new URL(input);
      const host = parsed.hostname.toLowerCase();
      if (!host.includes('drive.google.com')) return null;

      const filePathMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (filePathMatch?.[1]) return filePathMatch[1];

      const openId = parsed.searchParams.get('id');
      if (openId) return openId;

      return null;
    } catch {
      return null;
    }
  }, []);

  const nativePdfUrl = React.useMemo(() => {
    if (!inputUrl) return '';
    const fileId = getGoogleDriveFileId(inputUrl);
    if (fileId) {
      return `https://drive.google.com/uc?export=download&id=${fileId}`;
    }
    return inputUrl;
  }, [getGoogleDriveFileId, inputUrl]);

  const resolvedUrl = React.useMemo(() => {
    const input = inputUrl;
    if (!input) return '';

    try {
      const parsed = new URL(input);
      const host = parsed.hostname.toLowerCase();
      const pathname = parsed.pathname.toLowerCase();

      const isAlreadyViewerUrl =
        host.includes('docs.google.com') ||
        host.includes('mozilla.github.io') ||
        (host.includes('drive.google.com') && pathname.includes('/file/d/'));

      if (isAlreadyViewerUrl) {
        return input;
      }

      if (host.includes('drive.google.com')) {
        return input;
      }

      return `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(input)}`;
    } catch {
      return input;
    }
  }, [inputUrl]);

  const nativeViewManagerPresent = React.useMemo(() => {
    return Boolean(Pdf);
  }, []);

  const shouldUseNative = nativeViewManagerPresent && !forceWebFallback;

  if (!resolvedUrl) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>{t('pdfLinkMissing')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.viewerCard}>
        {shouldUseNative && Pdf ? (
          <>
            <Pdf
              source={{ uri: nativePdfUrl, cache: true }}
              style={styles.pdf}
              trustAllCerts={false}
              enablePaging
              horizontal={false}
              enableRTL={false}
              onLoadComplete={(pages: number) => {
                setPageCount(pages || 0);
                setCurrentPage(1);
              }}
              onPageChanged={(page: number, pages: number) => {
                setCurrentPage(page || 1);
                setPageCount(pages || pageCount);
              }}
              onError={(error: any) => {
                console.log('Native PDF Error:', error);
                setForceWebFallback(true);
              }}
            />
            {pageCount > 0 && (
              <View style={styles.pageBadge}>
                <Text style={styles.pageBadgeText}>
                  {currentPage}/{pageCount}
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            {forceWebFallback && (
              <View style={styles.fallbackBanner}>
                <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
                <Text style={styles.fallbackText}>{t('pdfFallbackMode')}</Text>
              </View>
            )}
            <WebView
              source={{ uri: resolvedUrl }}
              originWhitelist={["*"]}
              startInLoadingState
              javaScriptEnabled
              domStorageEnabled
              allowsInlineMediaPlayback
              scalesPageToFit
              renderLoading={() => (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                  <Text style={styles.loaderText}>{t('pdfLoading')}</Text>
                </View>
              )}
              style={styles.webview}
            />
          </>
        )}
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
  pdf: {
    flex: 1,
    width: '100%',
    backgroundColor: theme.colors.background,
  },
  webview: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  nativePdf: {
    flex: 1,
    width: '100%',
    backgroundColor: theme.colors.background,
  },
  pageBadge: {
    position: 'absolute',
    right: theme.spacing.lg,
    bottom: theme.spacing.lg,
    backgroundColor: '#00000099',
    borderRadius: theme.borderRadius.round,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  pageBadgeText: {
    color: theme.colors.background,
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '700',
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    gap: theme.spacing.md,
  },
  loaderText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
  },
  errorText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.error,
    textAlign: 'center',
  },
  fallbackBanner: {
    backgroundColor: theme.colors.warning + '15',
    borderBottomColor: theme.colors.warning,
    borderBottomWidth: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  fallbackText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.warning,
    flex: 1,
  },
});
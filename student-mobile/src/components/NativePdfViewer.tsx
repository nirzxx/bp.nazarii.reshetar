import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Pdf from 'react-native-pdf';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';

type NativePdfViewerProps = {
  url: string;
  style?: StyleProp<ViewStyle>;
  showPageBadge?: boolean;
};

const getGoogleDriveFileId = (rawUrl?: string) => {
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
};

export const toNativePdfUrl = (rawUrl: string) => {
  const input = (rawUrl || '').trim();
  if (!input) return '';

  const fileId = getGoogleDriveFileId(input);
  if (fileId) {
    return `https://drive.google.com/uc?export=download&id=${fileId}`;
  }

  return input;
};

export default function NativePdfViewer({ url, style, showPageBadge = true }: NativePdfViewerProps) {
  const [pageCount, setPageCount] = React.useState(0);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [error, setError] = React.useState<string | null>(null);

  const nativeUrl = React.useMemo(() => toNativePdfUrl(url), [url]);

  if (!nativeUrl) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>PDF link is missing.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Pdf
        source={{ uri: nativeUrl, cache: true }}
        style={styles.pdf}
        trustAllCerts={false}
        enablePaging
        horizontal={false}
        enableRTL={false}
        onLoadComplete={(pages: number) => {
          setError(null);
          setPageCount(pages || 0);
          setCurrentPage(1);
        }}
        onPageChanged={(page: number, pages: number) => {
          setCurrentPage(page || 1);
          setPageCount(pages || pageCount);
        }}
        onError={(nextError: any) => {
          setError(nextError?.message || 'Failed to load PDF');
        }}
        renderActivityIndicator={() => (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loaderText}>Loading PDF...</Text>
          </View>
        )}
      />

      {!!error && (
        <View style={styles.errorOverlay}>
          <Ionicons name="alert-circle-outline" size={20} color={theme.colors.error} />
          <Text style={styles.errorOverlayText}>{error}</Text>
        </View>
      )}

      {showPageBadge && pageCount > 0 && (
        <View style={styles.pageBadge}>
          <Text style={styles.pageBadgeText}>
            {currentPage}/{pageCount}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: theme.colors.background,
  },
  pdf: {
    flex: 1,
    width: '100%',
    backgroundColor: theme.colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.background,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.background,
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
  errorOverlay: {
    position: 'absolute',
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    top: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.error,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  errorOverlayText: {
    flex: 1,
    color: theme.colors.error,
    fontSize: theme.typography.caption.fontSize,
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
});
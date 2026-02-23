import React from 'react';
import { View, StyleSheet } from 'react-native';
import { theme } from 'src/styles/theme';

type ScreenContainerProps = {
  children: React.ReactNode;
};

export const ScreenContainer: React.FC<ScreenContainerProps> = ({ children }) => {
  return <View style={styles.container}>{children}</View>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});

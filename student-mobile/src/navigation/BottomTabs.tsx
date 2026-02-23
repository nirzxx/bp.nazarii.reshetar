import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { theme } from 'src/styles/theme';
import HomeScreen from '../screens/student/HomeScreen';
import SearchScreen from '../screens/student/SearchScreen';
import ProfileScreen from '../screens/student/ProfileScreen';

const Tab = createBottomTabNavigator();

type TabConfig = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
};

const tabConfig: Record<string, TabConfig> = {
  HomeTab: { icon: 'home', label: 'Home' },
  SearchTab: { icon: 'search', label: 'Search' },
  ProfileTab: { icon: 'person', label: 'Profile' },
};

export const StudentBottomTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const config = tabConfig[route.name as keyof typeof tabConfig];
        return {
          headerShown: false,
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.textTertiary,
          tabBarStyle: styles.tabBar,
          tabBarShowLabel: false,
          tabBarItemStyle: styles.tabItem,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={config.icon} size={size || 24} color={color} />
          ),
          tabBarBackground: () => (
            <BlurView
              intensity={80}
              tint="dark"
              style={styles.blurView}
            />
          ),
        };
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} />
      <Tab.Screen name="SearchTab" component={SearchScreen} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: 'transparent',
    borderTopColor: 'transparent',
    borderTopWidth: 0,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    height: 72,
    position: 'absolute',
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    bottom: theme.spacing.lg,
    borderRadius: theme.borderRadius.xl,
    ...theme.shadows.lg,
    overflow: 'hidden',
  },
  blurView: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.borderRadius.xl,
    overflow: 'hidden',
  },
  tabItem: {
    paddingVertical: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

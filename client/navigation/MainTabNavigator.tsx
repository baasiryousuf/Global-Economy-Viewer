import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet } from "react-native";
import GlobeStackNavigator from "@/navigation/GlobeStackNavigator";
import DataStackNavigator from "@/navigation/DataStackNavigator";
import TrendsStackNavigator from "@/navigation/TrendsStackNavigator";
import { useTheme } from "@/hooks/useTheme";

export type MainTabParamList = {
  HomeTab: undefined;
  CountriesTab: undefined;
  TrendsTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      screenOptions={{
        tabBarActiveTintColor: theme.tabIconSelected,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: -2,
        },
        tabBarStyle: {
          position: "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.backgroundRoot + "F2",
            web: theme.backgroundRoot + "F2",
          }),
          borderTopWidth: 0,
          elevation: 0,
          height: Platform.OS === "ios" ? 88 : 64,
          paddingTop: 6,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={100}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          ) : null,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={GlobeStackNavigator}
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <Feather name="home" size={focused ? 24 : 22} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="CountriesTab"
        component={DataStackNavigator}
        options={{
          title: "Countries",
          tabBarIcon: ({ color, focused }) => (
            <Feather name="map" size={focused ? 24 : 22} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="TrendsTab"
        component={TrendsStackNavigator}
        options={{
          title: "Trends",
          tabBarIcon: ({ color, focused }) => (
            <Feather
              name="trending-up"
              size={focused ? 24 : 22}
              color={color}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

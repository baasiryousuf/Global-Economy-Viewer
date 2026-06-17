import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View } from "react-native";
import GlobeStackNavigator from "@/navigation/GlobeStackNavigator";
import DataStackNavigator from "@/navigation/DataStackNavigator";
import MarketsStackNavigator from "@/navigation/MarketsStackNavigator";
import ProfileStackNavigator from "@/navigation/ProfileStackNavigator";
import { useTheme } from "@/hooks/useTheme";

export type MainTabParamList = {
  HomeTab: undefined;
  CountriesTab: undefined;
  MarketsTab: undefined;
  ProfileTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

function TabBarBackground() {
  const { theme, isDark } = useTheme();
  if (Platform.OS === "ios") {
    return (
      <>
        <BlurView
          intensity={80}
          tint={isDark ? "dark" : "light"}
          style={StyleSheet.absoluteFill}
        />
        {/* Solid strip overlay so icons are always legible */}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isDark
                ? "rgba(10,14,20,0.55)"
                : "rgba(245,247,250,0.55)",
              borderTopWidth: 1,
              borderTopColor: isDark
                ? "rgba(74,144,217,0.25)"
                : "rgba(21,101,192,0.15)",
            },
          ]}
        />
      </>
    );
  }
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: isDark
            ? "rgba(10,14,20,0.96)"
            : "rgba(245,247,250,0.96)",
          borderTopWidth: 1,
          borderTopColor: isDark
            ? "rgba(74,144,217,0.3)"
            : "rgba(21,101,192,0.18)",
        },
      ]}
    />
  );
}

export default function MainTabNavigator() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      screenOptions={{
        tabBarActiveTintColor: theme.tabIconSelected,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          marginTop: -2,
        },
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          height: Platform.OS === "ios" ? 88 : 64,
          paddingTop: 6,
        },
        tabBarBackground: () => <TabBarBackground />,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={GlobeStackNavigator}
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <Feather name="globe" size={focused ? 24 : 22} color={color} />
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
        name="MarketsTab"
        component={MarketsStackNavigator}
        options={{
          title: "Markets",
          tabBarIcon: ({ color, focused }) => (
            <Feather name="activity" size={focused ? 24 : 22} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <Feather name="user" size={focused ? 24 : 22} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

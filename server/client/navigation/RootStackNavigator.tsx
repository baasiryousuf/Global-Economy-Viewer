import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import CountryDetailScreen from "@/screens/CountryDetailScreen";
import CompareScreen from "@/screens/CompareScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
  Main: undefined;
  CountryDetail: { countryId: string };
  Compare: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Main"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="CountryDetail"
        component={CountryDetailScreen}
        options={({ route }) => ({
          headerTitle: "Country Profile",
        })}
      />
      <Stack.Screen
        name="Compare"
        component={CompareScreen}
        options={{ headerTitle: "Compare Economies" }}
      />
    </Stack.Navigator>
  );
}

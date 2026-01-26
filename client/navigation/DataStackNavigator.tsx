import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DataExplorerScreen from "@/screens/DataExplorerScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type DataStackParamList = {
  DataExplorer: undefined;
};

const Stack = createNativeStackNavigator<DataStackParamList>();

export default function DataStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="DataExplorer"
        component={DataExplorerScreen}
        options={{
          headerTitle: "Data Explorer",
        }}
      />
    </Stack.Navigator>
  );
}

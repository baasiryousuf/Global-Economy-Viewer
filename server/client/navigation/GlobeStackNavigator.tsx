import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import GlobeScreen from "@/screens/GlobeScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type GlobeStackParamList = {
  Globe: undefined;
};

const Stack = createNativeStackNavigator<GlobeStackParamList>();

export default function GlobeStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Globe"
        component={GlobeScreen}
        options={{
          headerTitle: () => <HeaderTitle title="GeoMetrics" />,
        }}
      />
    </Stack.Navigator>
  );
}

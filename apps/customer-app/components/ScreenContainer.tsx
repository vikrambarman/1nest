// apps/customer-app/components/ScreenContainer.tsx
import React from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ScreenContainerProps = {
  children: React.ReactNode;
  style?: ViewStyle;
  backgroundColor?: string;
};

export function ScreenContainer({
  children,
  style,
  backgroundColor = "#f8fafc",
}: ScreenContainerProps) {
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safe, { backgroundColor }]}
    >
      <View style={[styles.body, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
});
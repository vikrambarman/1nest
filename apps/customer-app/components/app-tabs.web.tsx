import React from "react";
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
  type TabListProps,
} from "expo-router/ui";
import { SymbolView } from "expo-symbols";
import {
  Pressable,
  useColorScheme,
  View,
  StyleSheet,
  type PressableInstance,
} from "react-native";

import { Brand, Colors, MaxContentWidth, Spacing } from "@/constants/theme";

import { ExternalLink } from "./external-link";
import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: "100%" }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton>Explore</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export const TabButton = React.forwardRef<PressableInstance, TabTriggerSlotProps>(
  function TabButton({ children, isFocused, style, ...props }, ref) {
    return (
      <Pressable
        ref={ref}
        {...(props as Omit<TabTriggerSlotProps, "ref">)}
        style={(state) => [
          typeof style === "function" ? style(state) : style,
          state.pressed ? styles.pressed : undefined,
        ]}
      >
        <ThemedView
          type={isFocused ? "backgroundSelected" : "backgroundElement"}
          style={styles.tabButtonView}
        >
          <ThemedText
            type="small"
            themeColor={isFocused ? "text" : "textSecondary"}
          >
            {children}
          </ThemedText>
        </ThemedView>
      </Pressable>
    );
  }
);

export const CustomTabList = React.forwardRef<
  React.ComponentRef<typeof View>,
  Omit<TabListProps, "ref"> & { ref?: React.Ref<View> }
>(function CustomTabList({ children, style, ...props }, ref) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === "dark" ? "dark" : "light"];

  return (
    <View ref={ref} {...props} style={[styles.tabListContainer, style as never]}>
      <ThemedView type="backgroundElement" style={styles.innerContainer}>
        <ThemedText type="smallBold" style={styles.brandText}>
          1nest
        </ThemedText>

        {children}

        <ExternalLink href="https://docs.expo.dev" asChild>
          <Pressable style={styles.externalPressable}>
            <ThemedText type="link">Docs</ThemedText>
            <SymbolView
              tintColor={colors.text}
              name={{ ios: "arrow.up.right.square", web: "link" }}
              size={12}
            />
          </Pressable>
        </ExternalLink>
      </ThemedView>
    </View>
  );
});


const styles = StyleSheet.create({
  tabListContainer: {
    position: "absolute",
    width: "100%",
    padding: Spacing.three,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.five,
    flexDirection: "row",
    alignItems: "center",
    flexGrow: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  brandText: {
    marginRight: "auto",
    color: Brand.secondary,
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  externalPressable: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.one,
    marginLeft: Spacing.three,
  },
});

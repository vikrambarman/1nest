import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  Animated,
  Platform,
  Image,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Brand, Colors } from "@/constants/theme";

type NavItem = {
  key: string;
  label: string;
  route: string;
  icon: string;
  matchPrefixes: string[];
};

const BOTTOM_NAV_ITEMS: NavItem[] = [
  {
    key: "home",
    label: "Home",
    route: "/home",
    icon: "⌂",
    matchPrefixes: ["/home", "/dashboard"],
  },
  {
    key: "explore",
    label: "Explore",
    route: "/explore",
    icon: "◈",
    matchPrefixes: ["/explore"],
  },
  {
    key: "requests",
    label: "Requests",
    route: "/requests",
    icon: "☰",
    matchPrefixes: ["/requests"],
  },
  {
    key: "payments",
    label: "Payments",
    route: "/payments",
    icon: "₹",
    matchPrefixes: ["/payments", "/payables", "/receipt"],
  },
  {
    key: "profile",
    label: "Profile",
    route: "/profile",
    icon: "◉",
    matchPrefixes: ["/profile"],
  },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/home": { title: "1nest", subtitle: "Ambikapur Local Services" },
  "/dashboard": { title: "Dashboard", subtitle: "Overview & Activity" },
  "/explore": { title: "Explore", subtitle: "Categories & Trending" },
  "/requests": { title: "My Requests", subtitle: "Live Booking Tracker" },
  "/payments": { title: "Payments", subtitle: "Transactions & Receipts" },
  "/payables": { title: "Payables", subtitle: "Pending Dues & Checkout" },
  "/profile": { title: "Profile", subtitle: "Account & Settings" },
};

type ScreenContainerProps = {
  children: React.ReactNode;
  style?: ViewStyle;
  backgroundColor?: string;
  headerTitle?: string;
  headerSubtitle?: string;
  showHeader?: boolean;
  showBottomNav?: boolean;
};

function BottomNavTab({
  item,
  active,
  onPress,
}: {
  item: NavItem;
  active: boolean;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const indicatorOpacity = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: active ? 1.07 : 1,
        useNativeDriver: true,
        speed: 28,
        bounciness: 6,
      }),
      Animated.timing(indicatorOpacity, {
        toValue: active ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [active, scale, indicatorOpacity]);

  return (
    <TouchableOpacity
      style={styles.navItem}
      activeOpacity={0.82}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.navPill,
          active && styles.navPillActive,
          { transform: [{ scale }] },
        ]}
      >
        <Text style={[styles.navIcon, active && styles.navIconActive]}>
          {item.icon}
        </Text>
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[styles.navLabel, active && styles.navLabelActive]}
      >
        {item.label}
      </Text>
      <Animated.View
        style={[styles.activeDot, { opacity: indicatorOpacity }]}
      />
    </TouchableOpacity>
  );
}

export function ScreenContainer({
  children,
  style,
  backgroundColor = Colors.light.background,
  headerTitle,
  headerSubtitle,
  showHeader = true,
  showBottomNav = true,
}: ScreenContainerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const isAuthRoute =
    pathname === "/" ||
    pathname === "/index" ||
    pathname.startsWith("/login");

  const shouldRenderHeader = showHeader && !isAuthRoute;
  const shouldRenderBottomNav = showBottomNav && !isAuthRoute;

  const matchedMeta =
    Object.entries(ROUTE_TITLES).find(([prefix]) =>
      pathname.startsWith(prefix)
    )?.[1] ?? {
      title: Brand.name,
      subtitle: "Ambikapur Services",
    };

  const displayTitle = headerTitle ?? matchedMeta.title;
  const displaySubtitle = headerSubtitle ?? matchedMeta.subtitle;
  const userLabel = user?.name?.trim() || user?.phone || "Customer";
  const initial = userLabel.charAt(0).toUpperCase() || "1";

  function handleNavigate(route: string) {
    if (pathname === route) return;
    router.push(route as never);
  }

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[
        styles.safe,
        {
          backgroundColor: shouldRenderHeader
            ? Brand.ink
            : backgroundColor,
        },
      ]}
    >
      {shouldRenderHeader ? (
        <View style={styles.topBarWrapper}>
          <View style={styles.topAccentOrb} />
          <View style={styles.topHeader}>
            <TouchableOpacity
              style={styles.brandBlock}
              activeOpacity={0.85}
              onPress={() => router.push("/home")}
            >
              <View style={styles.brandLogo}>
                <Image
                  source={require("@/assets/images/icon.png")}
                  style={styles.brandLogoImage}
                  resizeMode="contain"
                />
              </View>
              <View style={styles.brandTextWrap}>
                <Text style={styles.topTitle} numberOfLines={1}>
                  {displayTitle}
                </Text>
                <View style={styles.subtitleRow}>
                  <View style={styles.onlineDot} />
                  <Text style={styles.topSubtitle} numberOfLines={1}>
                    {displaySubtitle}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.duesBtn}
                activeOpacity={0.85}
                onPress={() => router.push("/payables")}
              >
                <Text style={styles.duesBtnText} numberOfLines={1}>
                  ₹ Dues
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.profileBtn}
                activeOpacity={0.85}
                onPress={() => router.push("/profile")}
              >
                <Text style={styles.profileBtnText}>{initial}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : null}

      <View
        style={[
          styles.body,
          { backgroundColor },
          shouldRenderBottomNav && {
            paddingBottom: 78 + Math.max(insets.bottom, 6),
          },
          style,
        ]}
      >
        {children}
      </View>

      {shouldRenderBottomNav ? (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 8) },
          ]}
        >
          {BOTTOM_NAV_ITEMS.map((item) => {
            const isActive = item.matchPrefixes.some((p) =>
              pathname.startsWith(p)
            );
            return (
              <BottomNavTab
                key={item.key}
                item={item}
                active={isActive}
                onPress={() => handleNavigate(item.route)}
              />
            );
          })}
        </View>
      ) : null}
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
  topBarWrapper: {
    backgroundColor: Brand.ink,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    overflow: "hidden",
    zIndex: 25,
    elevation: 6,
    ...Platform.select({
      ios: {
        shadowColor: Brand.ink,
        shadowOpacity: 0.22,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      },
      default: {},
    }),
  },
  topAccentOrb: {
    position: "absolute",
    right: -20,
    top: -34,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: "rgba(21, 128, 61, 0.28)",
  },
  topHeader: {
    minHeight: 66,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  brandBlock: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  brandLogo: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    overflow: "hidden",
  },
  brandLogoImage: {
    width: 34,
    height: 34,
  },
  brandTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.2,
  },
  subtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#22C55E",
  },
  topSubtitle: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    color: "#FDE68A",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
    gap: 8,
  },
  duesBtn: {
    backgroundColor: "rgba(217, 119, 6, 0.22)",
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.55)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  duesBtnText: {
    color: "#FEF3C7",
    fontSize: 12,
    fontWeight: "800",
  },
  profileBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Brand.primarySoft,
    borderWidth: 1.5,
    borderColor: Brand.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  profileBtnText: {
    color: Brand.ink,
    fontSize: 15,
    fontWeight: "900",
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.light.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingTop: 8,
    zIndex: 30,
    elevation: 12,
    ...Platform.select({
      ios: {
        shadowColor: Brand.ink,
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -4 },
      },
      default: {},
    }),
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  navPill: {
    width: 40,
    height: 28,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  navPillActive: {
    backgroundColor: Brand.secondarySoft,
  },
  navIcon: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.light.textSecondary,
  },
  navIconActive: {
    color: Brand.secondary,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.light.textSecondary,
  },
  navLabelActive: {
    color: Brand.secondary,
    fontWeight: "800",
  },
  activeDot: {
    width: 14,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: Brand.primary,
    marginTop: 2,
  },
});

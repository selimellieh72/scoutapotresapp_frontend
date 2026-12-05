import React from "react"
import { View } from "react-native"
import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { Providers } from "../src/providers"
import { MusicProvider } from "../src/features/music"
import { useTheme } from "../src/ui/theme"

const BrandStripe = () => {
  const { colors } = useTheme()
  return (
    <View style={{ flexDirection: "row", height: 4 }}>
      <View style={{ flex: 1, backgroundColor: colors.yellow }} />
      <View style={{ flex: 1, backgroundColor: colors.brandGreen }} />
      <View style={{ flex: 1, backgroundColor: colors.primary }} />
    </View>
  )
}

function AppShell() {
  const { colors, scheme } = useTheme()
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 720,
          alignSelf: "center",
          backgroundColor: colors.canvas,
        }}>
        <BrandStripe />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
            // iOS uses view-controller-based status bar appearance, so the style must be set per screen here.
            statusBarStyle: scheme === "dark" ? "light" : "dark",
          }}
        />
        <BrandStripe />
      </View>
    </>
  )
}

export default function RootLayout() {
  return (
    <Providers>
      <MusicProvider>
        <AppShell />
      </MusicProvider>
    </Providers>
  )
}

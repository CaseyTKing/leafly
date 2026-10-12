import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Appearance, View } from 'react-native';
import { House, Leaf, Droplets, ShoppingBag, Settings } from 'lucide-react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './static/authStore';
import { PlantsProvider } from './static/plantsStore';
import { SettingsProvider, useSettings, useThemeColors } from './static/settingsStore';
import { TutorialOverlay } from './static/tutorial';
import { ErrorBoundary } from './static/errorBoundary';
import { useReminders } from './static/useReminders';
import { useReminderTaps } from './static/useReminderTaps';
import WelcomeScreen from './screens/welcome';
import LoginScreen from './screens/logIn';
import SignupScreen from './screens/signUp';
import DashboardScreen from './screens/dashboard';
import WeatherScreen from './screens/weather';
import SettingsScreen from './screens/settings';
import WaterScreen from './screens/water';
import PlantsScreen from './screens/plants';
import ShopScreen from './screens/shop';
import DetailsScreen from './screens/details';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const tabIcon = Icon => ({ color, size }) => (
  <Icon color={color} size={size ?? 24} strokeWidth={2} />
);

function MainTabs() {
  const colors = useThemeColors();
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surfaceSolid,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarLabel: 'Home', tabBarIcon: tabIcon(House) }}
      />
      <Tab.Screen
        name="Plants"
        component={PlantsScreen}
        options={{ tabBarLabel: 'My Plants', tabBarIcon: tabIcon(Leaf) }}
      />
      <Tab.Screen
        name="Water"
        component={WaterScreen}
        options={{ tabBarLabel: 'Water Levels', tabBarIcon: tabIcon(Droplets) }}
      />
      <Tab.Screen
        name="Shop"
        component={ShopScreen}
        options={{ tabBarLabel: 'Shop', tabBarIcon: tabIcon(ShoppingBag) }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarLabel: 'Settings', tabBarIcon: tabIcon(Settings) }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { theme, colors } = useSettings();
  const { signedIn, initializing } = useAuth();
  const navigationRef = useNavigationContainerRef();
  // Keep scheduled watering reminders in step with plants and settings, and
  // open the plant when one is tapped.
  useReminders();
  useReminderTaps(navigationRef, signedIn);

  // Native UI (alerts, keyboard, pickers) follows the in-app theme setting
  // rather than the phone's. Needs `userInterfaceStyle: "automatic"` in
  // app.json; with "light" iOS would ignore this.
  useEffect(() => {
    Appearance.setColorScheme?.(theme);
  }, [theme]);

  // Hold the UI until Firebase has restored (or ruled out) a persisted
  // session, so a signed-in user never sees the Welcome screen on launch.
  if (initializing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const base = theme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.bg,
      card: colors.surfaceSolid,
      text: colors.text,
      border: colors.border,
      primary: colors.accent,
      notification: colors.accent,
    },
  };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surfaceSolid },
          headerTintColor: colors.heading,
          headerTitleStyle: { color: colors.heading },
          headerShadowVisible: false,
          cardStyle: { backgroundColor: colors.bg },
        }}
      >
        {/* Auth-flow pattern: only one set of screens exists at a time, so
            signing in/out (or the session ending on its own) switches
            between them without any manual navigation.reset calls. */}
        {signedIn ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="Weather" component={WeatherScreen} />
            <Stack.Screen name="Details" component={DetailsScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        )}
      </Stack.Navigator>
      {/* Mounted at the root (not inside the Settings tab) so it can be
          triggered from anywhere, e.g. right after signup. */}
      <TutorialOverlay />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AuthProvider>
          <SettingsProvider>
            <PlantsProvider>
              <RootNavigator />
            </PlantsProvider>
          </SettingsProvider>
        </AuthProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

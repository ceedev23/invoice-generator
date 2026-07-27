import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { FileText, Settings, History, MoreHorizontal } from 'lucide-react-native';
import { InvoiceProvider, useInvoice } from './context/InvoiceContext';
import { InvoiceScreen } from './screens/InvoiceScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { DraftsScreen } from './screens/DraftsScreen';
import { MoreScreen } from './screens/MoreScreen';
import { colors } from './theme';

const Tab = createBottomTabNavigator();

function TabNavigator() {
  const { savedList } = useInvoice();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.blue600,
        tabBarInactiveTintColor: colors.gray500,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.gray200,
          paddingBottom: 4,
          height: 60,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Invoice"
        component={InvoiceScreen}
        options={{
          tabBarIcon: ({ color, size }) => <FileText color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Style"
        component={SettingsScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Settings color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Drafts"
        component={DraftsScreen}
        options={{
          tabBarIcon: ({ color, size }) => <History color={color} size={size} />,
          tabBarBadge: savedList.length > 0 ? savedList.length : undefined,
        }}
      />
      <Tab.Screen
        name="More"
        component={MoreScreen}
        options={{
          tabBarIcon: ({ color, size }) => <MoreHorizontal color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <InvoiceProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <TabNavigator />
      </NavigationContainer>
    </InvoiceProvider>
  );
}

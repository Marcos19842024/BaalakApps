import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { 
  MainMenuScreen, 
  ChecklistScreen, 
  TemplateChecklistScreen,
  RemindersScreen,
  ReportsScreen,
  DriveFilesScreen,
  DosageCalculatorScreen,
  ZoneCalculatorScreen
} from './src/screens';
import { InventoryCountScreen } from 'src/screens/InventoryCountScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator 
        initialRouteName="MainMenu"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#white',
            borderBottomWidth: 1,
            borderBottomColor: '#e0e0e0',
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
          },
          headerTintColor: '#05aaca',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        <Stack.Screen 
          name="MainMenu" 
          component={MainMenuScreen}
          options={{
            title: 'Inicio'
          }}
        />
        <Stack.Screen 
          name="Checklist" 
          component={ChecklistScreen}
          options={{
            title: 'Checklist'
          }}
        />
        <Stack.Screen 
          name="TemplateChecklist" 
          component={TemplateChecklistScreen}
          options={{
            title: 'Plantillas'
          }}
        />
        <Stack.Screen 
          name="Reminders" 
          component={RemindersScreen}
          options={{
            title: 'Recordatorios'
          }}
        />
        <Stack.Screen 
          name="Reports" 
          component={ReportsScreen}
          options={{
            title: 'Generador de Reportes'
          }}
        />
        <Stack.Screen 
          name="DosageCalculator" 
          component={DosageCalculatorScreen} 
          options={{ title: 'Calculadora de Dosis' }}
        />
        <Stack.Screen 
          name="ZoneCalculator" 
          component={ZoneCalculatorScreen} 
          options={{ title: 'Cotizador por Zonas' }} 
        />
        <Stack.Screen 
          name="InventoryCount" 
          component={InventoryCountScreen}
          options={{ title: 'Conteo de Inventario' }}
        />

        <Stack.Screen 
          name="DriveFiles" 
          component={DriveFilesScreen}
          options={{
            title: 'Administrador de Documentos'
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
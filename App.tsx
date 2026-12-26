import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RemoteScreen } from './src/screens/RemoteScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <RemoteScreen />
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

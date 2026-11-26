import { Alert } from 'react-native';

export function showError(title: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  // Native errors are wrapped in technical text; only the last cause is meant for people.
  Alert.alert(title, message.split('Caused by: ').pop()?.trim());
}

/** Turns a native call into a press handler: drops the press event and shows errors instead of crashing. */
export function run(action: () => void) {
  return () => {
    try {
      action();
    } catch (error) {
      showError('Something went wrong', error);
    }
  };
}

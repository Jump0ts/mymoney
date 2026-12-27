import { Button } from './Button';
import { ThemedText } from './themed-text';

// Lo que se ve si no se pueden cargar los datos de una pantalla.
export const LoadError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <>
    <ThemedText themeColor="danger" accessibilityRole="alert">
      {message}
    </ThemedText>
    <Button label="Reintentar" variant="secondary" onPress={onRetry} />
  </>
);

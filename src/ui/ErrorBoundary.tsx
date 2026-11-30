import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { scaledStyles } from './scale';
import { Button } from './Button';
import { STRINGS } from './strings';
import { UI } from './theme';

interface Props {
  readonly children: ReactNode;
  /** Called when the player leaves the error screen (go back to a safe screen). */
  readonly onReset: () => void;
}

interface State {
  readonly failed: boolean;
  /** Bumped on reset so the whole tree mounts fresh (a new GL context included). */
  readonly attempt: number;
}

/**
 * Catches render errors (the 3D scene included) and shows a calm message instead of a blank screen.
 * Progress lives in the persisted stores, so nothing is lost.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false, attempt: 0 };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Hook for crash reporting (e.g. Sentry) once it is set up.
    console.error('Tumble crashed:', error, info.componentStack);
  }

  private reset = () => {
    this.props.onReset();
    this.setState((state) => ({ failed: false, attempt: state.attempt + 1 }));
  };

  override render() {
    if (!this.state.failed) {
      return (
        <View key={this.state.attempt} style={styles.fill}>
          {this.props.children}
        </View>
      );
    }
    return (
      <View style={[styles.fill, styles.center]}>
        <Text style={styles.title}>{STRINGS.errorTitle}</Text>
        <Text style={styles.body}>{STRINGS.errorBody}</Text>
        <Button label={STRINGS.errorBack} variant="primary" onPress={this.reset} />
      </View>
    );
  }
}

const styles = scaledStyles({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: UI.background },
  title: { fontSize: 22, fontWeight: '800', color: UI.ink, textAlign: 'center' },
  body: { fontSize: 16, color: UI.muted, textAlign: 'center', lineHeight: 22 },
});

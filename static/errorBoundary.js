import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { logError } from './log';

// Last-resort catch for render errors anywhere in the app. Without it one
// bad value (e.g. a malformed plant) unmounts the whole tree and leaves a
// blank screen. "Try again" re-mounts everything below, which is enough for
// most one-off errors; if it keeps failing the user at least sees why.
//
// Deliberately uses plain styles and no theme/context hooks: those live
// inside the tree that just crashed.
export class ErrorBoundary extends React.Component {
  state = { error: null, resetKey: 0 };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    logError('ErrorBoundary', error);
  }

  reset = () => this.setState(s => ({ error: null, resetKey: s.resetKey + 1 }));

  render() {
    if (!this.state.error) {
      return <React.Fragment key={this.state.resetKey}>{this.props.children}</React.Fragment>;
    }
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.body}>
          Leafly hit an unexpected problem. Your plants are saved on this phone.
        </Text>
        <TouchableOpacity style={styles.button} onPress={this.reset} accessibilityRole="button">
          <Text style={styles.buttonText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#d3ecdd' },
  title: { fontSize: 22, fontWeight: '700', color: '#136043', marginBottom: 10 },
  body: { fontSize: 15, color: '#1f3b30', textAlign: 'center', marginBottom: 20 },
  button: { backgroundColor: '#26a869', paddingVertical: 12, paddingHorizontal: 28, borderRadius: 24 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});

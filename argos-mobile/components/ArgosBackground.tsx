import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export const ArgosBackground: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isDark, colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: isDark ? colors.bg : '#EAF2FA' }]}>
      {!isDark && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.ribbonTop} />
          <View style={styles.ribbonMid} />
          <View style={styles.curveBottom} />
        </View>
      )}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, position: 'relative', overflow: 'hidden' },
  ribbonTop: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(186, 230, 253, 0.45)',
    transform: [{ rotate: '25deg' }],
  },
  ribbonMid: {
    position: 'absolute',
    top: 180,
    left: -120,
    width: 360,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(224, 242, 254, 0.65)',
    transform: [{ rotate: '-18deg' }],
  },
  curveBottom: {
    position: 'absolute',
    bottom: -100,
    right: -60,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(204, 251, 241, 0.35)',
  },
});

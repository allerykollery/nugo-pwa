import { useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export function useReducedMotion() {
  const [reduced, setReduced] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduced(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}

export function Reveal({
  active,
  children,
  delay = 0,
  reduced,
  style,
}: {
  active: boolean;
  children: ReactNode;
  delay?: number;
  reduced: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));

  useEffect(() => {
    if (!active && !reduced) return;
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      delay,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [active, delay, progress, reduced]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
              }),
            },
          ],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

type ObjectVariant = 'door' | 'parcel' | 'calendar' | 'pop' | 'bubble';

export function ObjectMotion({
  active,
  children,
  delay = 0,
  reduced,
  style,
  variant,
}: {
  active: boolean;
  children: ReactNode;
  delay?: number;
  reduced: boolean;
  style?: StyleProp<ViewStyle>;
  variant: ObjectVariant;
}) {
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));

  useEffect(() => {
    if (!active && !reduced) return;
    if (reduced) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const spring =
      variant === 'door'
        ? Animated.sequence([
            Animated.timing(progress, {
              toValue: 0.88,
              delay,
              duration: 360,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.spring(progress, {
              toValue: 1,
              damping: 9,
              stiffness: 190,
              mass: 0.65,
              useNativeDriver: true,
            }),
          ])
        : Animated.spring(progress, {
            toValue: 1,
            delay,
            damping: variant === 'bubble' ? 8 : 10,
            stiffness: variant === 'bubble' ? 180 : 150,
            mass: 0.68,
            useNativeDriver: true,
          });
    spring.start();
    return () => spring.stop();
  }, [active, delay, progress, reduced, variant]);

  const transforms =
    variant === 'parcel'
      ? [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [36, 0],
            }),
          },
          {
            rotate: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ['9deg', '0deg'],
            }),
          },
          {
            scale: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0.86, 1],
            }),
          },
        ]
      : variant === 'calendar'
        ? [
            {
              rotateX: progress.interpolate({
                inputRange: [0, 1],
                outputRange: ['68deg', '0deg'],
              }),
            },
            {
              scale: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0.82, 1],
              }),
            },
          ]
        : [
            {
              translateY: progress.interpolate({
                inputRange: [0, 0.8, 1],
                outputRange: [variant === 'door' ? 44 : 24, -4, 0],
              }),
            },
            {
              scale: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [variant === 'bubble' ? 0.55 : 0.86, 1],
              }),
            },
          ];

  return (
    <Animated.View style={[style, { opacity: progress, transform: transforms }]}>
      {children}
    </Animated.View>
  );
}

export function AnimatedBar({
  active,
  color,
  delay = 0,
  percent,
  reduced,
}: {
  active: boolean;
  color: string;
  delay?: number;
  percent: number;
  reduced: boolean;
}) {
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));

  useEffect(() => {
    if (!active && !reduced) return;
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      delay,
      duration: 620,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [active, delay, progress, reduced]);

  return (
    <Animated.View
      style={{
        backgroundColor: color,
        borderRadius: 999,
        height: '100%',
        width: progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0%', `${Math.max(0, Math.min(percent, 100))}%`],
        }),
      }}
    />
  );
}

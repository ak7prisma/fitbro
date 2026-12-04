import { Bot } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  useWindowDimensions,
  type PanResponderInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tone } from '@/theme/tokens';

import {
  AI_FAB_SIZE,
  clampFabPoint,
  computeFabBounds,
  getCornerPosition,
  snapToNearestCorner,
  type FabCorner,
} from '../services/fabSnap';

type DraggableAiFabProps = {
  onPress: () => void;
};

export function DraggableAiFab({ onPress }: DraggableAiFabProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const bounds = useMemo(
    () =>
      computeFabBounds({
        width,
        height,
        topInset: insets.top,
        bottomInset: insets.bottom,
      }),
    [height, insets.bottom, insets.top, width]
  );

  const initialPos = getCornerPosition('bottom-right', bounds);
  const [pan] = useState(() => new Animated.ValueXY(initialPos));
  const [panResponder, setPanResponder] = useState<PanResponderInstance | null>(null);

  const boundsRef = useRef(bounds);
  const cornerRef = useRef<FabCorner>('bottom-right');
  const currentPosRef = useRef(initialPos);
  const dragStartRef = useRef(initialPos);
  const wasDraggedRef = useRef(false);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    boundsRef.current = bounds;
    if (isDraggingRef.current) return;
    const snapped = getCornerPosition(cornerRef.current, bounds);
    currentPosRef.current = snapped;
    pan.setValue(snapped);
  }, [bounds, pan]);

  useEffect(() => {
    const finishDrag = (dx: number, dy: number) => {
      isDraggingRef.current = false;
      const nextPoint = {
        x: dragStartRef.current.x + dx,
        y: dragStartRef.current.y + dy,
      };
      const { corner, position } = snapToNearestCorner(nextPoint, boundsRef.current);
      cornerRef.current = corner;
      currentPosRef.current = position;

      Animated.spring(pan, {
        toValue: position,
        tension: 120,
        friction: 14,
        useNativeDriver: false,
      }).start();

      setTimeout(() => {
        wasDraggedRef.current = false;
      }, 90);
    };

    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_, gesture) => Math.hypot(gesture.dx, gesture.dy) >= 6,
      onMoveShouldSetPanResponder: (_, gesture) => Math.hypot(gesture.dx, gesture.dy) >= 6,
      onPanResponderGrant: () => {
        isDraggingRef.current = true;
        wasDraggedRef.current = true;
        dragStartRef.current = currentPosRef.current;
      },
      onPanResponderMove: (_, gesture) => {
        const clamped = clampFabPoint(
          {
            x: dragStartRef.current.x + gesture.dx,
            y: dragStartRef.current.y + gesture.dy,
          },
          boundsRef.current
        );
        currentPosRef.current = clamped;
        pan.setValue(clamped);
      },
      onPanResponderRelease: (_, gesture) => {
        finishDrag(gesture.dx, gesture.dy);
      },
      onPanResponderTerminate: (_, gesture) => {
        finishDrag(gesture.dx, gesture.dy);
      },
    });

    setPanResponder(responder);
  }, [pan]);

  return (
    <Animated.View
      {...(panResponder?.panHandlers ?? {})}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: AI_FAB_SIZE,
        height: AI_FAB_SIZE,
        transform: [{ translateX: pan.x }, { translateY: pan.y }],
      }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Buka FitBro AI (geser untuk pindah ke pojok layar)"
        onPress={() => {
          if (!wasDraggedRef.current) {
            onPress();
          }
        }}
        style={{
          width: AI_FAB_SIZE,
          height: AI_FAB_SIZE,
          backgroundColor: Tone.primaryStrong,
          shadowColor: Tone.primaryStrong,
          shadowOpacity: 0.45,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 12,
        }}
        className="h-14 w-14 items-center justify-center rounded-full active:opacity-80">
        <Bot size={24} color={Tone.white} strokeWidth={2} />
      </Pressable>
    </Animated.View>
  );
}

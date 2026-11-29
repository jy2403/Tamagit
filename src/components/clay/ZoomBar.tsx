import { useMemo, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { clay } from '@/estilos';

type ZoomBarProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function ZoomBar({ value, onChange, min = 1.8, max = 6 }: ZoomBarProps) {
  const [height, setHeight] = useState(0);

  const panResponder = useMemo(() => {
    const apply = (locationY: number) => {
      if (!height) return;
      const ratio = clamp(locationY / height, 0, 1);
      onChange(min + ratio * (max - min));
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: (event) => apply(event.nativeEvent.locationY),
      onPanResponderMove: (event) => apply(event.nativeEvent.locationY),
    });
  }, [height, max, min, onChange]);

  const ratio = clamp((value - min) / (max - min), 0, 1);

  return (
    <View
      style={{
        position: 'absolute',
        right: 8,
        top: 12,
        bottom: 12,
        width: 34,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2,
      }}
      {...panResponder.panHandlers}>
      <Text style={{ fontSize: 12, fontWeight: '900', color: clay.texto }}>+</Text>
      <View
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        style={{
          flex: 1,
          width: 10,
          marginVertical: 6,
          borderRadius: 5,
          backgroundColor: 'rgba(64,32,42,0.16)',
        }}>
        <View
          style={{
            height: `${ratio * 100}%`,
            width: '100%',
            borderRadius: 5,
            backgroundColor: clay.violeta[0],
          }}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: `${ratio * 100}%`,
            left: -5,
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: '#FFFFFF',
            borderWidth: 3,
            borderColor: clay.violeta[0],
            transform: [{ translateY: -10 }],
          }}
        />
      </View>
      <Text style={{ fontSize: 12, fontWeight: '900', color: clay.texto }}>−</Text>
    </View>
  );
}

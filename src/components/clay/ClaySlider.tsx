import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { clay } from '@/estilos';

type ClaySliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
};

const KNOB = 18;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function ClaySlider({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  formatValue,
}: ClaySliderProps) {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const panResponder = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          apply(event.nativeEvent.locationX);
        },
        onPanResponderMove: (event) => {
          apply(event.nativeEvent.locationX);
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [min, max, step]
  );

  function apply(locationX: number) {
    const trackWidth = widthRef.current;
    if (!trackWidth) return;
    const ratio = clamp(locationX / trackWidth, 0, 1);
    const raw = min + ratio * (max - min);
    const stepped = Math.round(raw / step) * step;
    onChangeRef.current(Number(stepped.toFixed(3)));
  }

  const ratio = max === min ? 0 : clamp((value - min) / (max - min), 0, 1);
  const knobLeft = ratio * Math.max(width - KNOB, 0);
  const labelValue = formatValue ? formatValue(value) : String(value);

  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 10, fontWeight: '800', color: clay.textoSuave }}>{label}</Text>
        <Text style={{ fontSize: 10, fontWeight: '800', color: clay.texto }}>{labelValue}</Text>
      </View>
      <View
        onLayout={(event) => {
          widthRef.current = event.nativeEvent.layout.width;
          setWidth(event.nativeEvent.layout.width);
        }}
        style={{ height: KNOB + 8, justifyContent: 'center' }}
        {...panResponder.panHandlers}>
        <View
          style={{
            height: 8,
            borderRadius: 4,
            backgroundColor: 'rgba(64,32,42,0.12)',
            overflow: 'hidden',
          }}>
          <View
            style={{
              width: `${ratio * 100}%`,
              height: '100%',
              backgroundColor: clay.violeta[0],
            }}
          />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: knobLeft,
            width: KNOB,
            height: KNOB,
            borderRadius: KNOB / 2,
            backgroundColor: '#FFFFFF',
            borderWidth: 3,
            borderColor: clay.violeta[0],
          }}
        />
      </View>
    </View>
  );
}

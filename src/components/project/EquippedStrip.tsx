import { Text, View } from 'react-native';
import type { Appearance } from '@/hooks/useAppearance';
import { SLOTS, SLOT_LABELS } from '@/lib/appearance';
import { ItemCover } from '@/components/ItemCover';
import { ClaySurface } from '@/components/clay/ClaySurface';
import { clay, radios } from '@/estilos';

export function EquippedStrip({ appearance }: { appearance: Appearance }) {
  const { equippedBySlot } = appearance;

  return (
    <View>
      <Text style={{ marginBottom: 6, fontSize: 10, fontWeight: '900', color: clay.textoSuave }}>
        VESTIMENTA
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {SLOTS.map((slot) => {
          const item = equippedBySlot[slot];
          return (
            <View key={slot} style={{ flex: 1 }}>
              <ClaySurface
                colors={item ? clay.menta : clay.fondoClaro}
                radius={radios.chip}
                border
                shadow="suave"
                contentStyle={{ padding: 9, minHeight: 58 }}>
                <Text style={{ fontSize: 8, fontWeight: '900', color: clay.textoTenue }}>
                  {SLOT_LABELS[slot]}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 }}>
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 7,
                      backgroundColor: 'rgba(255,255,255,0.7)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    {item ? (
                      <ItemCover item={item} size={20} />
                    ) : (
                      <Text style={{ fontSize: 11 }}>·</Text>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      fontSize: 10,
                      fontWeight: '900',
                      color: item ? clay.texto : clay.textoTenue,
                    }}>
                    {item ? item.name : 'Vacío'}
                  </Text>
                </View>
              </ClaySurface>
            </View>
          );
        })}
      </View>
    </View>
  );
}

import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { Pet3DView } from '@/components/Pet3DView';
import { ClayBackground } from '@/components/clay/ClayBackground';
import { ClayButton } from '@/components/clay/ClayButton';
import { ClayPill } from '@/components/clay/ClayPill';
import { ClaySurface } from '@/components/clay/ClaySurface';
import { PetAvatar } from '@/components/project/PetAvatar';
import { useAppearance } from '@/hooks/useAppearance';
import { usePetCoverSync } from '@/hooks/usePetCoverSync';
import { useProjects } from '@/hooks/useProjects';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { ItemCover } from '@/components/ItemCover';
import { describeUnlock, SLOT_LABELS, SLOT_ORDER } from '@/lib/cosmetics';
import type { Slot } from '@/lib/types';
import { clay, colorMascotaPorId, fondo3D, radios, sombras } from '@/estilos';

type Filtro = 'TODOS' | Slot;

const FILTROS: readonly { value: Filtro; label: string }[] = [
  { value: 'TODOS', label: 'Todos' },
  ...SLOT_ORDER.map((slot) => ({ value: slot, label: SLOT_LABELS[slot] })),
];

export default function ShopScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const authStatus = useRequireAuth();
  const { pets, loading } = useProjects();
  const [selectedPetId, setSelectedPetId] = useState<number | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('TODOS');
  const coverCaptureRef = useRef<(() => Promise<string | null>) | null>(null);

  const activePetId = selectedPetId ?? pets[0]?.pet.id ?? null;
  const selectedPet = useMemo(
    () => pets.find((entry) => entry.pet.id === activePetId)?.pet ?? null,
    [pets, activePetId]
  );

  const appearance = useAppearance(activePetId);
  const lookKey = SLOT_ORDER.map((slot) => appearance.equippedBySlot[slot]?.id ?? '-').join('|');
  usePetCoverSync({
    petId: activePetId,
    captureRef: coverCaptureRef,
    lookKey,
    color: selectedPet?.bodyColor ?? (selectedPet ? colorMascotaPorId(selectedPet.id).hex : null),
    enabled: Boolean(activePetId && appearance.status === 'ready'),
  });

  const visibleEntries = useMemo(
    () =>
      filtro === 'TODOS'
        ? appearance.entries
        : appearance.entries.filter((entry) => entry.item.slot === filtro),
    [appearance.entries, filtro]
  );

  const action = useCallback(
    (itemId: number) => {
      const entry = appearance.entries.find((item) => item.item.id === itemId);
      if (!entry) return;
      if (!entry.owned) {
        void appearance.unlock(entry.item);
        return;
      }
      if (entry.equipped) {
        void appearance.unequip(entry.item);
        return;
      }
      void appearance.equip(entry.item);
    },
    [appearance]
  );

  if (authStatus === 'loading' || loading) {
    return (
      <ClayBackground>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={clay.fucsia[0]} />
        </View>
      </ClayBackground>
    );
  }
  if (authStatus === 'anonymous') return <Redirect href="/login" />;

  const cardWidth = Math.max(0, (width - 16 * 2 - 12) / 2);
  const bodyColor =
    selectedPet?.bodyColor ?? (selectedPet ? colorMascotaPorId(selectedPet.id).hex : undefined);

  return (
    <ClayBackground>
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: clay.texto }}>Tienda</Text>
          <Text style={{ fontSize: 10, color: clay.textoSuave }}>
            Compra prendas para tu mascota
          </Text>
        </View>
        <ClayPill
          label={`Monedas ${appearance.coins ?? 0}`}
          colors={clay.vino}
          textColor="#FFFFFF"
        />
      </View>

      <FlatList
        data={visibleEntries}
        keyExtractor={(entry) => String(entry.item.id)}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom + 24, 36),
          gap: 12,
        }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ gap: 12, paddingBottom: 4 }}>
            <View style={sombras.tarjeta}>
              <View
                style={{
                  height: 180,
                  borderRadius: radios.tarjetaGrande,
                  overflow: 'hidden',
                  backgroundColor: fondo3D,
                }}>
                {selectedPet ? (
                  <Pet3DView
                    key={`${bodyColor}-${lookKey}`}
                    bodyColor={bodyColor}
                    backdrop="egg"
                    idle
                    autoRotate={false}
                    background={fondo3D}
                    items={appearance.petItems}
                    captureRef={coverCaptureRef}
                    style={{ flex: 1 }}
                  />
                ) : (
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: clay.textoSuave, fontSize: 12 }}>
                      Crea una mascota para comprar
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {pets.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {pets.map((entry) => (
                    <Pressable
                      key={entry.pet.id}
                      onPress={() => setSelectedPetId(entry.pet.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: entry.pet.id === activePetId }}
                      style={{ opacity: entry.pet.id === activePetId ? 1 : 0.68 }}>
                      <ClaySurface
                        colors={entry.pet.id === activePetId ? clay.menta : clay.blanco}
                        radius={radios.pastilla}
                        border
                        contentStyle={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                          paddingRight: 12,
                        }}>
                        <PetAvatar pet={entry.pet} size={34} shadow={false} />
                        <Text style={{ fontSize: 11, fontWeight: '900', color: clay.texto }}>
                          {entry.pet.name}
                        </Text>
                      </ClaySurface>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            ) : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {FILTROS.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setFiltro(option.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: filtro === option.value }}>
                    <ClaySurface
                      colors={filtro === option.value ? clay.fucsia : clay.blanco}
                      radius={radios.pastilla}
                      border
                      contentStyle={{ paddingHorizontal: 14, paddingVertical: 8 }}>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '900',
                          color: filtro === option.value ? '#FFFFFF' : clay.texto,
                        }}>
                        {option.label}
                      </Text>
                    </ClaySurface>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => {
          const entry = item;
          const busy = appearance.busyItemId === entry.item.id;
          const title = !entry.owned
            ? busy
              ? 'Comprando...'
              : 'Comprar'
            : entry.equipped
              ? 'Quitar'
              : 'Equipar';

          return (
            <ClaySurface
              colors={clay.blanco}
              radius={radios.tarjeta}
              border
              style={{ width: cardWidth, ...sombras.suave }}
              contentStyle={{ padding: 12, gap: 8 }}>
              <View
                style={{
                  height: 108,
                  borderRadius: 18,
                  overflow: 'hidden',
                  backgroundColor: '#F1EFF8',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <ItemCover item={entry.item} size={108} style={{ width: '100%' }} />
              </View>
              <Text
                numberOfLines={1}
                style={{ fontSize: 13, fontWeight: '900', color: clay.texto }}>
                {entry.item.name}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: 10, color: clay.textoSuave }}>
                {describeUnlock(entry.item)}
              </Text>
              <ClayButton
                title={title}
                colors={entry.owned ? clay.blanco : clay.fucsia}
                textColor={entry.owned ? clay.texto : '#FFFFFF'}
                pixel={false}
                size="md"
                disabled={busy || !activePetId}
                onPress={() => action(entry.item.id)}
              />
            </ClaySurface>
          );
        }}
        ListEmptyComponent={
          <View style={{ paddingVertical: 30, alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: clay.textoSuave }}>
              No hay prendas en esta categoría
            </Text>
          </View>
        }
      />
      <FeedbackBanner feedback={appearance.feedback} onDone={() => appearance.setFeedback(null)} />
    </ClayBackground>
  );
}

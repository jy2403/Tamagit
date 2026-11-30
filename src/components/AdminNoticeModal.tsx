import { useEffect, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { ClayButton } from '@/components/clay/ClayButton';
import { ClaySurface } from '@/components/clay/ClaySurface';
import { clay, radios, sombras, textoClay } from '@/estilos';
import {
  acknowledgeAdminNotice,
  subscribeAdminNotice,
  type AdminNotice,
} from '@/lib/notifications';

/** Look of each Notification type; anything not listed is an admin notice. */
const STYLES: Record<string, { title: string; icon: string; colors: typeof clay.violeta }> = {
  coins_reward: { title: '¡Ganaste monedas!', icon: '$', colors: clay.amarillo },
  pet_deleted: { title: 'Tu mascota fue eliminada', icon: '!', colors: clay.violeta },
  item_removed: { title: 'Te quitaron un item', icon: '!', colors: clay.violeta },
  banned: { title: 'Cuenta suspendida', icon: '!', colors: clay.violeta },
};
const ADMIN_STYLE = { title: 'Aviso del administrador', icon: '!', colors: clay.violeta };

/** Unread Notifications (admin notices, coin rewards) in the app's clay style, instead of the native Alert. */
export function AdminNoticeModal() {
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  useEffect(() => subscribeAdminNotice(setNotice), []);

  if (!notice) return null;

  const [first] = notice.notifications;
  const more = notice.notifications.length - 1;
  const look = STYLES[first.type] ?? ADMIN_STYLE;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={acknowledgeAdminNotice}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(26,26,31,0.58)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}>
        <View style={{ width: '100%', maxWidth: 360 }} accessibilityRole="alert">
          <ClaySurface
            colors={clay.blanco}
            radius={radios.tarjetaGrande}
            glass
            border
            style={sombras.tarjeta}>
            <View style={{ padding: 24, alignItems: 'center' }}>
              <ClaySurface
                colors={look.colors}
                radius={999}
                shadow="boton"
                contentStyle={{
                  width: 58,
                  height: 58,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '900' }}>
                  {look.icon}
                </Text>
              </ClaySurface>
              <Text
                style={{
                  marginTop: 16,
                  fontSize: textoClay.titulo,
                  fontWeight: '900',
                  color: clay.texto,
                  textAlign: 'center',
                }}>
                {look.title}
              </Text>
              <Text
                style={{
                  marginTop: 8,
                  fontSize: textoClay.cuerpo,
                  lineHeight: 19,
                  color: clay.textoSuave,
                  textAlign: 'center',
                }}>
                {first.message}
              </Text>
              {more > 0 ? (
                <Text
                  style={{
                    marginTop: 10,
                    fontSize: 12,
                    fontWeight: '800',
                    color: clay.textoTenue,
                    textAlign: 'center',
                  }}>
                  Y {more} aviso{more === 1 ? '' : 's'} más.
                </Text>
              ) : null}
              <View style={{ marginTop: 22, alignSelf: 'stretch' }}>
                <ClayButton
                  title="Entendido"
                  colors={clay.violeta}
                  pixel={false}
                  size="md"
                  onPress={acknowledgeAdminNotice}
                />
              </View>
            </View>
          </ClaySurface>
        </View>
      </View>
    </Modal>
  );
}

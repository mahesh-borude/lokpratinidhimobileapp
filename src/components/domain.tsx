import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { getService, STATUS_FLOW, STATUS_STYLE, type ServiceDef } from '@/data/services';
import { formatDate, useT } from '@/i18n';
import { LANG_SHORT } from '@/i18n/strings';
import { useAppStore } from '@/store/useAppStore';
import type { Lang, RequestStatus, ServiceRequest, TimelineEvent } from '@/types';

import { AppText, Card, haptic, IconBubble } from './ui';

export function StatusBadge({ status }: { status: RequestStatus }) {
  const { t } = useT();
  const s = STATUS_STYLE[status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <View style={[styles.dot, { backgroundColor: s.color }]} />
      <AppText size={12} weight="semibold" color={s.color}>
        {t(`status_${status}`)}
      </AppText>
    </View>
  );
}

export function UrgentBadge() {
  const { t } = useT();
  return (
    <View style={[styles.badge, { backgroundColor: Colors.red }]}>
      <Ionicons name="flash" size={11} color="#fff" />
      <AppText size={11} weight="bold" color="#fff">
        {t('urgent')}
      </AppText>
    </View>
  );
}

/** Request row for the staff queue: shows who raised it and where. Opens the manage screen. */
export function StaffRequestCard({ request }: { request: ServiceRequest }) {
  const { t, lang, tl } = useT();
  const service = getService(request.service);
  const urgent = request.priority === 'urgent';
  return (
    <Card
      onPress={() => router.push(`/manage/${request.id}`)}
      style={[styles.requestCard, urgent && request.status === 'registered' && styles.urgentCard]}>
      {service && <IconBubble name={service.icon} color={service.color} bg={service.soft} size={42} />}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText weight="semibold" numberOfLines={1}>
          {request.title}
        </AppText>
        <AppText size={12} color={Colors.textMuted} numberOfLines={1}>
          {request.citizenName} · {t(`area_${request.area}`)} · {formatDate(request.createdAt, lang)}
        </AppText>
        <View style={{ flexDirection: 'row', marginTop: 4, gap: 6, alignItems: 'center' }}>
          <StatusBadge status={request.status} />
          {urgent && <UrgentBadge />}
          {service && !urgent && (
            <AppText size={11} color={Colors.textMuted} numberOfLines={1} style={{ flexShrink: 1 }}>
              {tl(service.title)}
            </AppText>
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
    </Card>
  );
}

/** Status history of a request plus the remaining steps of the normal flow (greyed out). */
export function RequestTimeline({ request }: { request: ServiceRequest }) {
  const { t, tl, lang } = useT();
  const staff = useAppStore((s) => s.staff);
  const reached = new Set(request.timeline.map((e) => e.status));
  const terminal = request.status === 'resolved' || request.status === 'rejected';
  const upcoming: RequestStatus[] = terminal ? [] : STATUS_FLOW.filter((s) => !reached.has(s));
  const items: (TimelineEvent & { future?: boolean })[] = [
    ...request.timeline,
    ...upcoming.map((status) => ({ status, at: '', future: true })),
  ];

  return (
    <Card>
      {items.map((e, i) => {
        const st = STATUS_STYLE[e.status];
        const last = i === items.length - 1;
        const color = e.future ? Colors.border : st.color;
        const by = e.by ? staff.find((s) => s.id === e.by) : undefined;
        return (
          <View key={`${e.status}-${i}`} style={styles.tlRow}>
            <View style={styles.tlRail}>
              <View style={[styles.tlDot, { backgroundColor: e.future ? Colors.surface : st.bg, borderColor: color }]}>
                <Ionicons name={st.icon} size={14} color={e.future ? Colors.textMuted : st.color} />
              </View>
              {!last && <View style={[styles.tlLine, { backgroundColor: items[i + 1]?.future ? Colors.border : color }]} />}
            </View>
            <View style={{ flex: 1, paddingBottom: last ? 0 : Spacing.lg }}>
              <AppText weight={e.future ? 'regular' : 'semibold'} color={e.future ? Colors.textMuted : Colors.text}>
                {t(`status_${e.status}`)}
              </AppText>
              {!e.future && (
                <AppText size={12} color={Colors.textMuted}>
                  {formatDate(e.at, lang)}
                  {by ? ` · ${tl(by.name)}` : ''}
                </AppText>
              )}
              {e.note ? (
                <AppText size={13} color={Colors.text} style={styles.note}>
                  {e.note}
                </AppText>
              ) : null}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

export function RequestCard({ request }: { request: ServiceRequest }) {
  const { lang, tl } = useT();
  const service = getService(request.service);
  return (
    <Card onPress={() => router.push(`/request/${request.id}`)} style={styles.requestCard}>
      {service && <IconBubble name={service.icon} color={service.color} bg={service.soft} size={42} />}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText weight="semibold" numberOfLines={1}>
          {request.title}
        </AppText>
        <AppText size={12} color={Colors.textMuted}>
          {request.id} · {formatDate(request.createdAt, lang)}
        </AppText>
        <View style={{ flexDirection: 'row', marginTop: 4, gap: 6, alignItems: 'center' }}>
          <StatusBadge status={request.status} />
          {service && (
            <AppText size={11} color={Colors.textMuted} numberOfLines={1} style={{ flexShrink: 1 }}>
              {tl(service.title)}
            </AppText>
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
    </Card>
  );
}

export function ServiceTile({ service, onPress }: { service: ServiceDef; onPress: () => void }) {
  const { tl } = useT();
  return (
    <Card onPress={onPress} style={styles.tile}>
      <IconBubble name={service.icon} color={service.color} bg={service.soft} />
      <AppText size={14} weight="semibold" numberOfLines={2}>
        {tl(service.title)}
      </AppText>
    </Card>
  );
}

export function LanguageToggle({ dark }: { dark?: boolean }) {
  const lang = useAppStore((s) => s.lang);
  const setLang = useAppStore((s) => s.setLang);
  return (
    <View style={[styles.langWrap, dark && { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
      {(Object.keys(LANG_SHORT) as Lang[]).map((l) => {
        const active = l === lang;
        return (
          <Pressable
            key={l}
            onPress={() => {
              haptic();
              setLang(l);
            }}
            style={[styles.langBtn, active && { backgroundColor: dark ? '#fff' : Colors.primary }]}>
            <AppText
              size={12}
              weight="semibold"
              color={active ? (dark ? Colors.primaryDark : '#fff') : dark ? '#fff' : Colors.textMuted}>
              {LANG_SHORT[l]}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  requestCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  urgentCard: { borderColor: '#F5B5B5', backgroundColor: '#FFF8F8' },
  tlRow: { flexDirection: 'row', gap: Spacing.md },
  tlRail: { alignItems: 'center', width: 28 },
  tlDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  tlLine: { width: 2, flex: 1, marginVertical: 2 },
  note: { marginTop: 6, backgroundColor: Colors.graySoft, padding: Spacing.sm, borderRadius: Radius.sm },
  tile: { flex: 1, gap: Spacing.sm, minHeight: 110, padding: Spacing.md },
  langWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.graySoft,
    borderRadius: Radius.pill,
    padding: 3,
  },
  langBtn: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.pill },
});

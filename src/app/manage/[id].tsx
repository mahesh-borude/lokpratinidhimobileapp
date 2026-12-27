import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, errorKey, fileUrl } from '@/api/client';
import { RequestTimeline, StatusBadge, UrgentBadge } from '@/components/domain';
import { AppText, Button, Card, EmptyState, Field, IconBubble } from '@/components/ui';
import { Colors, glow, Radius, Spacing } from '@/constants/theme';
import { getService } from '@/data/services';
import { formatDate, toLocalDigits, useT } from '@/i18n';
import { ageFromDob, maskDoc } from '@/lib/citizen';
import { canAct, useAppStore, useStaffMember, useStaffUser } from '@/store/useAppStore';
import type { Citizen, RequestStatus, ServiceRequest } from '@/types';

type IconName = Parameters<typeof IconBubble>[0]['name'];

/** Election Commission voter search, where staff look up an EPIC number by hand. */
const ECI_SEARCH_URL = 'https://electoralsearch.eci.gov.in/';

/** Staff view of a request: citizen details, history, and approve / reject / progress actions. */
export default function ManageRequestScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, tl, lang } = useT();
  const staff = useStaffUser();
  const request = useAppStore((s) => s.requests.find((r) => r.id === id));
  const officer = useStaffMember(request?.assignedTo);
  const token = useAppStore((s) => s.token);
  const updateStatus = useAppStore((s) => s.updateRequestStatus);
  const [citizen, setCitizen] = useState<Citizen | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [busy, setBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const verifier = useStaffMember(citizen?.verified?.by);

  const setVerified = async (verified: boolean) => {
    if (!citizen) return;
    setVerifyError('');
    setVerifyBusy(true);
    try {
      const res = await api<{ citizen: Citizen }>(`/citizens/${citizen.phone}/verified`, {
        method: 'PUT',
        body: { verified },
        token,
      });
      setCitizen(res.citizen);
    } catch (e) {
      setVerifyError(t(errorKey(e)));
    } finally {
      setVerifyBusy(false);
    }
  };

  // The citizen's profile (ID, email…) is only sent to staff, per request.
  useEffect(() => {
    if (!id || !token) return;
    api<{ request: ServiceRequest; citizen: Citizen | null }>(`/requests/${id}`, { token })
      .then((res) => setCitizen(res.citizen))
      .catch(() => {});
  }, [id, token]);

  if (!staff) return <Redirect href="/" />;
  if (!request) return <EmptyState icon="alert-circle-outline" title={t('notFound')} />;

  const svc = getService(request.service);
  const sub = svc?.subTypes.find((s) => s.key === request.subType);
  const allowed = canAct(staff, request);
  const closed = request.status === 'resolved' || request.status === 'rejected';

  const act = async (status: RequestStatus) => {
    if (status === 'rejected' && !note.trim()) return setError(t('rejectReasonRequired'));
    setError('');
    setBusy(true);
    try {
      await updateStatus(request.id, status, note.trim());
      setNote('');
      setFlash(t('statusUpdated'));
      setTimeout(() => setFlash(''), 2500);
    } catch (e) {
      setError(t(errorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: request.id }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
        {/* Request */}
        <Card style={{ gap: Spacing.md }}>
          <View style={styles.headRow}>
            {svc && <IconBubble name={svc.icon} color={svc.color} bg={svc.soft} size={48} />}
            <View style={{ flex: 1 }}>
              <AppText size={18} weight="bold">
                {request.title}
              </AppText>
              <AppText size={12} color={Colors.textMuted}>
                {svc ? tl(svc.title) : ''}
                {sub ? ` · ${tl(sub.label)}` : ''}
              </AppText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <StatusBadge status={request.status} />
            {request.priority === 'urgent' && <UrgentBadge />}
          </View>
          <AppText>{request.description}</AppText>
          <View style={styles.meta}>
            <Meta icon="calendar-outline" label={t('submittedOn')} value={formatDate(request.createdAt, lang)} />
            <Meta icon="location-outline" label={t('area')} value={`${request.village}, ${t(`area_${request.area}`)}`} />
            {officer && <Meta icon="person-outline" label={t('assignedTo')} value={tl(officer.name)} />}
          </View>
          {request.attachments.length > 0 && (
            <View style={styles.photos}>
              {request.attachments.map((uri) => (
                <Image key={uri} source={{ uri: fileUrl(uri) }} style={styles.photo} contentFit="cover" />
              ))}
            </View>
          )}
        </Card>

        {/* Citizen */}
        <AppText weight="bold" style={styles.sectionTitle}>
          {t('citizenDetails')}
        </AppText>
        <Card style={{ gap: Spacing.md }}>
          <View style={styles.headRow}>
            <View style={styles.avatar}>
              <AppText size={18} weight="bold" color={Colors.navy}>
                {request.citizenName.trim()[0]}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText weight="bold">{request.citizenName}</AppText>
              <AppText size={12} color={Colors.textMuted}>
                +91 {request.citizenPhone}
                {citizen ? ` · ${t('age')} ${toLocalDigits(String(ageFromDob(citizen.dob)), lang)}` : ''}
              </AppText>
            </View>
            <Button
              small
              variant="outline"
              icon="call-outline"
              title={t('callCitizen')}
              onPress={() => Linking.openURL(`tel:${request.citizenPhone}`)}
            />
          </View>
          {citizen && (
            <View style={styles.meta}>
              <Meta icon="mail-outline" label={t('email')} value={citizen.email} />
              <Meta
                icon={citizen.docType === 'voter' ? 'finger-print-outline' : 'card-outline'}
                label={citizen.docType === 'voter' ? t('voterIdShort') : t('aadhaarShort')}
                // Staff see the full voter ID to look it up on the ECI site; Aadhaar is only ever masked.
                value={citizen.docType === 'voter' ? citizen.docNumber : maskDoc(citizen.docType, citizen.docNumber)}
              />
              {citizen.guardianName ? <Meta icon="people-outline" label={t('guardianName')} value={citizen.guardianName} /> : null}
              <View style={[styles.idStatus, { backgroundColor: citizen.verified ? Colors.greenSoft : Colors.graySoft }]}>
                <Ionicons
                  name={citizen.verified ? 'shield-checkmark' : 'time-outline'}
                  size={16}
                  color={citizen.verified ? Colors.green : Colors.textMuted}
                />
                <AppText size={12} weight="semibold" color={citizen.verified ? Colors.green : Colors.textMuted} style={{ flex: 1 }}>
                  {citizen.verified
                    ? `${t('idVerified')} · ${verifier ? tl(verifier.name) : ''} · ${formatDate(citizen.verified.at, lang)}`
                    : t('idNotVerified')}
                </AppText>
              </View>
              {allowed && (
                <>
                  {!citizen.verified && citizen.docType === 'voter' && (
                    <AppText size={12} color={Colors.textMuted}>
                      {t('verifyHint')}
                    </AppText>
                  )}
                  <View style={styles.actions}>
                    {citizen.docType === 'voter' && (
                      <Button
                        small
                        variant="outline"
                        icon="open-outline"
                        title={t('checkOnEci')}
                        onPress={() => Linking.openURL(ECI_SEARCH_URL)}
                        style={{ flex: 1 }}
                      />
                    )}
                    <Button
                      small
                      variant={citizen.verified ? 'ghost' : 'success'}
                      icon={citizen.verified ? 'close-circle-outline' : 'shield-checkmark-outline'}
                      title={citizen.verified ? t('unmarkVerified') : t('markVerified')}
                      onPress={() => setVerified(!citizen.verified)}
                      loading={verifyBusy}
                      style={{ flex: 1 }}
                    />
                  </View>
                  {verifyError ? (
                    <AppText size={12} color={Colors.red}>
                      {verifyError}
                    </AppText>
                  ) : null}
                </>
              )}
            </View>
          )}
        </Card>

        {/* Actions */}
        <AppText weight="bold" style={styles.sectionTitle}>
          {t('takeAction')}
        </AppText>
        {flash ? (
          <View style={styles.flash}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.green} />
            <AppText size={13} weight="semibold" color={Colors.green}>
              {flash}
            </AppText>
          </View>
        ) : null}
        {!allowed ? (
          <Notice icon="lock-closed-outline" text={t('notYourQueue')} />
        ) : closed ? (
          <Notice icon="checkmark-done-outline" text={t('caseClosed')} />
        ) : (
          <Card style={{ gap: Spacing.md }}>
            <Field
              label={t('remark')}
              value={note}
              onChangeText={(v) => {
                setNote(v);
                if (error) setError('');
              }}
              placeholder={t('remarkPh')}
              multiline
              error={error}
            />
            {request.status === 'registered' && (
              <View style={styles.actions}>
                <Button title={t('reject')} variant="danger" icon="close-circle-outline" onPress={() => act('rejected')} disabled={busy} style={{ flex: 1 }} />
                <Button title={t('approve')} icon="checkmark-circle-outline" onPress={() => act('approved')} loading={busy} variant="success" style={{ flex: 1 }} />
              </View>
            )}
            {request.status === 'approved' && (
              <View style={styles.actions}>
                <Button title={t('startWork')} variant="secondary" icon="construct-outline" onPress={() => act('in_progress')} disabled={busy} style={{ flex: 1 }} />
                <Button title={t('markResolved')} icon="checkmark-done-outline" onPress={() => act('resolved')} loading={busy} variant="success" style={{ flex: 1 }} />
              </View>
            )}
            {request.status === 'in_progress' && (
              <Button title={t('markResolved')} icon="checkmark-done-outline" onPress={() => act('resolved')} loading={busy} variant="success" />
            )}
          </Card>
        )}

        <AppText weight="bold" style={styles.sectionTitle}>
          {t('progress')}
        </AppText>
        <RequestTimeline request={request} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Meta({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={16} color={Colors.textMuted} />
      <AppText size={12} color={Colors.textMuted} style={{ width: 110 }}>
        {label}
      </AppText>
      <AppText size={13} weight="medium" style={{ flex: 1 }}>
        {value}
      </AppText>
    </View>
  );
}

function Notice({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.notice}>
      <Ionicons name={icon} size={18} color={Colors.textMuted} />
      <AppText size={13} color={Colors.textMuted} style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg },
  headRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  meta: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: Spacing.md, gap: Spacing.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  sectionTitle: { marginTop: Spacing.xl, marginBottom: Spacing.sm },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  photo: { width: 88, height: 88, borderRadius: Radius.md },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.navySoft, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', ...glow(Colors.navy), shadowOpacity: 0.2 },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  idStatus: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: Spacing.sm, borderRadius: Radius.sm },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.graySoft,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  flash: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.greenSoft,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    marginBottom: Spacing.sm,
  },
});

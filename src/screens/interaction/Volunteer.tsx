import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome5';
import normalize from 'react-native-normalize';
import { COLOR } from '../../utils/Color';
import Toast from 'react-native-toast-message';
import { requireKyc } from '../../utils/authGuard';
import api from '../../services/api';

interface VolunteerProgram {
  id: number;
  title: string;
  description: string;
  quota: number;
  location: string;
  schedule: string;
  status: 'active' | 'inactive' | 'completed';
  applicantsCount?: number;
  approvedCount?: number;
  myApplicationStatus?: 'pending' | 'approved' | 'rejected' | null;
}

const REQUIREMENTS = [
  'Minimal usia 18 tahun dan bersedia mengikuti kode etik PBI.',
  'Memiliki komitmen minimal 1 bulan untuk program berjalan.',
  'Mengikuti sesi onboarding dan briefing bersama koordinator relawan.',
];

const APPLICATION_STATUS_MAP: Record<
  'pending' | 'approved' | 'rejected',
  { label: string; bg: string; text: string }
> = {
  pending: { label: 'Menunggu Seleksi', bg: '#FEF3C7', text: '#B45309' },
  approved: { label: 'Diterima', bg: '#D1FAE5', text: '#047857' },
  rejected: { label: 'Ditolak', bg: '#FEE2E2', text: '#B91C1C' },
};

export default function Volunteer({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  const [programs, setPrograms] = React.useState<VolunteerProgram[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [selectedProgram, setSelectedProgram] = React.useState<VolunteerProgram | null>(null);
  const [isModalVisible, setModalVisible] = React.useState(false);

  const fetchPrograms = React.useCallback(async () => {
    try {
      const response = await api.get('/volunteers', {
        params: { status: 'active', limit: 50 },
      });
      const items = response.data?.items || [];
      setPrograms(items);
    } catch (error) {
      console.error('Failed to fetch volunteer programs:', error);
      Toast.show({
        type: 'error',
        text1: 'Gagal memuat program',
        text2: 'Silakan tarik ke bawah untuk mencoba lagi.',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchPrograms();
  }, [fetchPrograms]);

  const { refreshing, onRefresh } = usePullToRefresh(fetchPrograms);

  const handleApply = (program: VolunteerProgram) => {
    if (program.myApplicationStatus) {
      return;
    }
    requireKyc(navigation, () => {
      setSelectedProgram(program);
      setModalVisible(true);
    });
  };

  const handleConfirm = async () => {
    if (!selectedProgram || submitting) return;

    setSubmitting(true);
    try {
      await api.post(`/volunteers/${selectedProgram.id}/apply`);
      Toast.show({
        type: 'success',
        text1: 'Permohonan dikirim',
        text2: `Tim kami akan menghubungi Anda untuk ${selectedProgram.title}.`,
        position: 'top',
      });
      setModalVisible(false);
      setSelectedProgram(null);
      await fetchPrograms();
    } catch (error: any) {
      const message =
        error?.response?.data?.message || 'Gagal mengirim permohonan relawan.';
      Toast.show({
        type: 'error',
        text1: 'Pengajuan gagal',
        text2: message,
        position: 'top',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLOR.WHITE, paddingTop: insets.top }}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLOR.PRIMARY]} />}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: normalize(32) + insets.bottom }}
      >
        <View
          style={{
            paddingHorizontal: normalize(20),
            paddingTop: normalize(28),
            paddingBottom: normalize(24),
            backgroundColor: COLOR.SECONDARY,
            borderBottomLeftRadius: normalize(24),
            borderBottomRightRadius: normalize(24),
          }}
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={{
              width: normalize(42),
              height: normalize(42),
              borderRadius: normalize(21),
              backgroundColor: COLOR.PRIMARY,
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: normalize(20),
            }}
          >
            <Icon name="arrow-left" size={normalize(16)} color={COLOR.SECONDARY} solid />
          </TouchableOpacity>

          <Text style={{ fontSize: normalize(24), fontWeight: '700', color: COLOR.PRIMARY, marginBottom: normalize(6) }}>
            Volunteer PBI
          </Text>
          <Text style={{ fontSize: normalize(14), color: COLOR.DARK_GRAY, lineHeight: normalize(20) }}>
            Pilih program yang sesuai dengan passion Anda dan jadilah bagian dari perubahan positif di komunitas.
          </Text>
        </View>

        <View style={{ paddingHorizontal: normalize(20), marginTop: normalize(24) }}>
          <Text style={{ fontSize: normalize(16), fontWeight: '700', color: COLOR.PRIMARY, marginBottom: normalize(14) }}>
            Program Aktif
          </Text>

          {loading ? (
            <View style={{ paddingVertical: normalize(32), alignItems: 'center' }}>
              <ActivityIndicator size="large" color={COLOR.PRIMARY} />
            </View>
          ) : programs.length === 0 ? (
            <View
              style={{
                backgroundColor: COLOR.SECONDARY,
                borderRadius: normalize(18),
                padding: normalize(20),
                alignItems: 'center',
                marginBottom: normalize(14),
              }}
            >
              <Text style={{ color: COLOR.PRIMARY, fontSize: normalize(14), fontWeight: '600' }}>
                Belum ada program volunteer aktif saat ini.
              </Text>
            </View>
          ) : (
            programs.map((program) => {
              const statusBadge = program.myApplicationStatus
                ? APPLICATION_STATUS_MAP[program.myApplicationStatus]
                : null;

              return (
                <View
                  key={program.id}
                  style={{
                    backgroundColor: COLOR.WHITE,
                    borderRadius: normalize(18),
                    borderWidth: 1,
                    borderColor: COLOR.SECONDARY,
                    padding: normalize(16),
                    marginBottom: normalize(14),
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: normalize(6),
                    }}
                  >
                    <Text style={{ flex: 1, fontSize: normalize(16), fontWeight: '700', color: COLOR.PRIMARY }}>
                      {program.title}
                    </Text>
                    {statusBadge && (
                      <View
                        style={{
                          backgroundColor: statusBadge.bg,
                          paddingHorizontal: normalize(10),
                          paddingVertical: normalize(4),
                          borderRadius: normalize(12),
                          marginLeft: normalize(8),
                        }}
                      >
                        <Text style={{ fontSize: normalize(11), fontWeight: '700', color: statusBadge.text }}>
                          {statusBadge.label}
                        </Text>
                      </View>
                    )}
                  </View>

                  {!!program.description && (
                    <Text style={{ fontSize: normalize(13), color: COLOR.DARK_GRAY, lineHeight: normalize(20), marginBottom: normalize(10) }}>
                      {program.description}
                    </Text>
                  )}

                  <View style={{ marginBottom: normalize(8), flexDirection: 'row', alignItems: 'center' }}>
                    <Icon name="users" size={normalize(12)} color={COLOR.PRIMARY} solid />
                    <Text style={{ marginLeft: normalize(8), color: COLOR.PRIMARY, fontSize: normalize(12) }}>
                      {program.quota} relawan
                    </Text>
                  </View>
                  <View style={{ marginBottom: normalize(8), flexDirection: 'row', alignItems: 'center' }}>
                    <Icon name="map-marker-alt" size={normalize(12)} color={COLOR.PRIMARY} solid />
                    <Text style={{ marginLeft: normalize(8), color: COLOR.PRIMARY, fontSize: normalize(12) }}>
                      {program.location}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Icon name="clock" size={normalize(12)} color={COLOR.PRIMARY} solid />
                    <Text style={{ marginLeft: normalize(8), color: COLOR.PRIMARY, fontSize: normalize(12) }}>
                      {program.schedule}
                    </Text>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={!!program.myApplicationStatus}
                    style={{
                      marginTop: normalize(14),
                      backgroundColor: program.myApplicationStatus ? COLOR.SECONDARY : COLOR.PRIMARY,
                      paddingVertical: normalize(12),
                      borderRadius: normalize(16),
                      alignItems: 'center',
                    }}
                    onPress={() => handleApply(program)}
                  >
                    <Text
                      style={{
                        color: program.myApplicationStatus ? COLOR.PRIMARY : COLOR.SECONDARY,
                        fontWeight: '700',
                      }}
                    >
                      {program.myApplicationStatus ? statusBadge?.label || 'Sudah Terdaftar' : 'Ajukan Sebagai Relawan'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

        <View style={{ paddingHorizontal: normalize(20), paddingTop: normalize(10) }}>
          <Text style={{ fontSize: normalize(16), fontWeight: '700', color: COLOR.PRIMARY, marginBottom: normalize(14) }}>
            Persyaratan Umum
          </Text>

          <View
            style={{
              backgroundColor: COLOR.SECONDARY,
              borderRadius: normalize(18),
              padding: normalize(16),
            }}
          >
            {REQUIREMENTS.map((item, index) => (
              <View key={`req-${index}`} style={{ flexDirection: 'row', marginBottom: normalize(10) }}>
                <Icon name="check-circle" size={normalize(14)} color={COLOR.PRIMARY} solid style={{ marginRight: normalize(10), marginTop: normalize(2) }} />
                <Text style={{ flex: 1, color: COLOR.PRIMARY, fontSize: normalize(13), lineHeight: normalize(20) }}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <Modal transparent visible={isModalVisible} animationType="fade" onRequestClose={() => !submitting && setModalVisible(false)}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.4)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: normalize(20),
          }}
        >
          <View
            style={{
              width: '100%',
              backgroundColor: COLOR.WHITE,
              borderRadius: normalize(20),
              padding: normalize(20),
            }}
          >
            <Text style={{ fontSize: normalize(18), fontWeight: '700', color: COLOR.PRIMARY, marginBottom: normalize(6) }}>
              Konfirmasi Pengajuan
            </Text>
            <Text style={{ fontSize: normalize(13), color: COLOR.DARK_GRAY, marginBottom: normalize(16), lineHeight: normalize(20) }}>
              Pastikan Anda siap mengikuti jadwal dan komitmen program berikut.
            </Text>
            {selectedProgram && (
              <View
                style={{
                  backgroundColor: COLOR.SECONDARY,
                  borderRadius: normalize(16),
                  padding: normalize(14),
                  marginBottom: normalize(16),
                }}
              >
                <Text style={{ fontSize: normalize(15), fontWeight: '700', color: COLOR.PRIMARY }}>{selectedProgram.title}</Text>
                <Text style={{ fontSize: normalize(12), color: COLOR.PRIMARY, marginTop: normalize(6) }}>{selectedProgram.location}</Text>
                <Text style={{ fontSize: normalize(12), color: COLOR.PRIMARY, marginTop: normalize(4) }}>{selectedProgram.schedule}</Text>
              </View>
            )}

            <Text style={{ fontSize: normalize(12), color: COLOR.GRAY, marginBottom: normalize(16) }}>
              Dengan melanjutkan, data Anda akan dikirim ke koordinator relawan untuk proses seleksi.
            </Text>

            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={submitting}
                onPress={() => {
                  setModalVisible(false);
                  setSelectedProgram(null);
                }}
                style={{
                  flex: 1,
                  borderWidth: 1.5,
                  borderColor: COLOR.PRIMARY,
                  borderRadius: normalize(16),
                  paddingVertical: normalize(12),
                  alignItems: 'center',
                  marginRight: normalize(10),
                }}
              >
                <Text style={{ color: COLOR.PRIMARY, fontWeight: '700' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={submitting}
                onPress={handleConfirm}
                style={{
                  flex: 1,
                  backgroundColor: COLOR.PRIMARY,
                  borderRadius: normalize(16),
                  paddingVertical: normalize(12),
                  alignItems: 'center',
                }}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={COLOR.SECONDARY} />
                ) : (
                  <Text style={{ color: COLOR.SECONDARY, fontWeight: '700' }}>Kirim</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

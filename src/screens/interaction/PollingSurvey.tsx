import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Share,
  Animated,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome5';
import normalize from 'react-native-normalize';
import Toast from 'react-native-toast-message';
import { COLOR } from '../../utils/Color';
import { requireKyc } from '../../utils/authGuard';
import api from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';

interface PollOption {
  id: string;
  text: string;
  votes: number;
}

interface PollItem {
  id: string;
  question: string;
  description?: string;
  endDate?: string | null;
  totalVotes: number;
  selectedOptionId?: string | null;
  options: PollOption[];
}

type FilterTab = 'all' | 'active' | 'ended';

const normalizePoll = (raw: any): PollItem => {
  const options: PollOption[] = Array.isArray(raw?.options)
    ? raw.options.map((opt: any) => ({
        id: String(opt.id),
        text: opt.text || opt.label || '-',
        votes: Number(opt.votes) || 0,
      }))
    : [];

  const computedTotal = options.reduce((sum, opt) => sum + opt.votes, 0);
  const totalVotes =
    typeof raw?.totalVotes === 'number' && !Number.isNaN(raw.totalVotes)
      ? raw.totalVotes
      : computedTotal;

  return {
    id: String(raw.id),
    question: raw.question || '-',
    description: raw.description || '',
    endDate: raw.endDate || null,
    totalVotes,
    selectedOptionId:
      raw?.selectedOptionId !== undefined && raw?.selectedOptionId !== null
        ? String(raw.selectedOptionId)
        : null,
    options,
  };
};

const isPollExpired = (endDate?: string | null): boolean => {
  if (!endDate) return false;
  const date = new Date(endDate);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
};

const formatDeadlineInfo = (endDate?: string | null): string => {
  if (!endDate) return 'Tanpa batas waktu';
  const date = new Date(endDate);
  if (Number.isNaN(date.getTime())) return endDate;

  const diffMs = date.getTime() - Date.now();
  const formattedDate = date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (diffMs < 0) {
    return `Berakhir ${formattedDate}`;
  }

  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 1) return `Hari terakhir (${formattedDate})`;
  if (diffDays <= 7) return `${diffDays} hari lagi (${formattedDate})`;
  return `Sampai ${formattedDate}`;
};

const getPercentage = (votes: number, totalVotes: number): number => {
  if (!totalVotes || totalVotes <= 0) return 0;
  return Math.round((votes / totalVotes) * 100);
};

function AnimatedProgressBar({
  percentage,
  selected,
  expired,
}: {
  percentage: number;
  selected: boolean;
  expired: boolean;
}) {
  const widthAnim = useRef(new Animated.Value(percentage)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: percentage,
      duration: 380,
      useNativeDriver: false,
    }).start();
  }, [percentage, widthAnim]);

  const widthInterpolated = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View
      style={{
        marginTop: normalize(10),
        height: normalize(7),
        borderRadius: normalize(999),
        backgroundColor: selected ? 'rgba(255,255,255,0.22)' : '#F1F5F9',
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={{
          width: widthInterpolated,
          height: '100%',
          borderRadius: normalize(999),
          backgroundColor: selected
            ? COLOR.SECONDARY
            : expired
            ? '#94A3B8'
            : COLOR.PRIMARY,
        }}
      />
    </View>
  );
}

export default function PollingSurvey({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  const [polls, setPolls] = useState<PollItem[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery);
  const [showTips, setShowTips] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [votingPollId, setVotingPollId] = useState<string | null>(null);

  const fetchPolls = useCallback(async (showLoader = true) => {
    if (showLoader) setIsLoading(true);
    setError(null);

    try {
      const response = await api.get('/polls', {
        params: { page: 1, limit: 20 },
      });
      const data = response.data;
      const rawItems = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
        ? data.data
        : [];

      const normalizedPolls: PollItem[] = rawItems.map(normalizePoll);
      setPolls(normalizedPolls);
      setSelectedOptions(() => {
        const next: Record<string, string> = {};
        for (const poll of normalizedPolls) {
          if (poll.selectedOptionId) {
            next[poll.id] = poll.selectedOptionId;
          }
        }
        return next;
      });
    } catch (err: any) {
      setError(
        err?.response?.data?.message || 'Gagal memuat data polling & survey.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPolls(true);
  }, [fetchPolls]);

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchPolls(false);
  }, [fetchPolls]);

  const applyLocalVote = (pollId: string, optionId: string) => {
    const previousOptionId = selectedOptions[pollId];
    if (previousOptionId === optionId) return;

    setSelectedOptions((prev) => ({ ...prev, [pollId]: optionId }));
    setPolls((prev) =>
      prev.map((poll) => {
        if (poll.id !== pollId) return poll;

        const nextOptions = poll.options.map((opt) => {
          if (opt.id === optionId) {
            return { ...opt, votes: opt.votes + 1 };
          }
          if (previousOptionId && opt.id === previousOptionId) {
            return { ...opt, votes: Math.max(0, opt.votes - 1) };
          }
          return opt;
        });

        const nextTotal = previousOptionId
          ? poll.totalVotes
          : poll.totalVotes + 1;

        return {
          ...poll,
          options: nextOptions,
          totalVotes: nextTotal,
        };
      })
    );
  };

  const handleVote = (poll: PollItem, optionId: string) => {
    if (selectedOptions[poll.id] === optionId) {
      return;
    }

    if (isPollExpired(poll.endDate)) {
      Toast.show({
        type: 'info',
        text1: 'Polling Berakhir',
        text2: 'Batas waktu pengisian polling ini telah berakhir.',
        position: 'top',
      });
      return;
    }

    requireKyc(navigation, async () => {
      if (votingPollId === poll.id) return;
      setVotingPollId(poll.id);

      try {
        const response = await api.post(`/polls/${poll.id}/vote`, {
          optionId: Number(optionId) || optionId,
        });

        if (response.data?.poll || response.data?.options) {
          const updated = normalizePoll(response.data.poll || response.data);
          setPolls((prev) =>
            prev.map((p) => (p.id === poll.id ? updated : p))
          );
          setSelectedOptions((prev) => ({
            ...prev,
            [poll.id]: updated.selectedOptionId || optionId,
          }));
        } else {
          applyLocalVote(poll.id, optionId);
        }

        Toast.show({
          type: 'success',
          text1: 'Suara Tercatat',
          text2: 'Terima kasih telah berpartisipasi dalam polling.',
          position: 'top',
        });
      } catch (err: any) {
        Toast.show({
          type: 'error',
          text1: 'Gagal Mengirim Suara',
          text2: err?.response?.data?.message || 'Silakan coba lagi.',
          position: 'top',
        });
      } finally {
        setVotingPollId(null);
      }
    });
  };

  const handleShare = async (poll: PollItem) => {
    const summary = poll.options
      .map(
        (opt) =>
          `- ${opt.text}: ${getPercentage(opt.votes, poll.totalVotes)}% (${opt.votes} suara)`
      )
      .join('\n');

    try {
      await Share.share({
        message: `${poll.question}\n\n${summary}\n\nTotal: ${poll.totalVotes} responden`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const stats = useMemo(() => {
    const active = polls.filter((p) => !isPollExpired(p.endDate)).length;
    const ended = polls.length - active;
    return { total: polls.length, active, ended };
  }, [polls]);

  const filteredPolls = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    return polls.filter((poll) => {
      const expired = isPollExpired(poll.endDate);
      if (activeFilter === 'active' && expired) return false;
      if (activeFilter === 'ended' && !expired) return false;
      if (query && !poll.question.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [polls, activeFilter, debouncedSearchQuery]);

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC', paddingTop: insets.top }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: normalize(36) + insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[COLOR.PRIMARY]}
          />
        }
      >
        {/* Header */}
        <View
          style={{
            paddingHorizontal: normalize(20),
            paddingTop: normalize(20),
            paddingBottom: normalize(22),
            backgroundColor: COLOR.SECONDARY,
            borderBottomLeftRadius: normalize(26),
            borderBottomRightRadius: normalize(26),
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: normalize(16),
            }}
          >
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{
                width: normalize(40),
                height: normalize(40),
                borderRadius: normalize(20),
                backgroundColor: COLOR.PRIMARY,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Icon name="arrow-left" size={normalize(15)} color={COLOR.SECONDARY} solid />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowTips((prev) => !prev)}
              activeOpacity={0.8}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: 'rgba(0,41,85,0.08)',
                paddingHorizontal: normalize(12),
                paddingVertical: normalize(7),
                borderRadius: normalize(16),
              }}
            >
              <Icon name="lightbulb" size={normalize(13)} color={COLOR.PRIMARY} solid />
              <Text
                style={{
                  marginLeft: normalize(6),
                  fontSize: normalize(12),
                  fontWeight: '700',
                  color: COLOR.PRIMARY,
                }}
              >
                Tips
              </Text>
            </TouchableOpacity>
          </View>

          <Text
            style={{
              fontSize: normalize(24),
              fontWeight: '800',
              color: COLOR.PRIMARY,
              marginBottom: normalize(4),
            }}
          >
            Polling & Survey
          </Text>
          <Text
            style={{
              fontSize: normalize(13),
              color: COLOR.DARK_GRAY,
              lineHeight: normalize(19),
            }}
          >
            Suara Anda menentukan arah program komunitas PBI.
          </Text>

          {/* Compact Stats Strip */}
          <View
            style={{
              flexDirection: 'row',
              marginTop: normalize(16),
              gap: normalize(10),
            }}
          >
            {[
              { label: 'Total', value: stats.total, color: COLOR.PRIMARY },
              { label: 'Aktif', value: stats.active, color: '#059669' },
              { label: 'Berakhir', value: stats.ended, color: '#DC2626' },
            ].map((item) => (
              <View
                key={item.label}
                style={{
                  flex: 1,
                  backgroundColor: COLOR.WHITE,
                  borderRadius: normalize(14),
                  paddingVertical: normalize(10),
                  paddingHorizontal: normalize(12),
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: normalize(17),
                    fontWeight: '800',
                    color: item.color,
                  }}
                >
                  {item.value}
                </Text>
                <Text
                  style={{
                    fontSize: normalize(11),
                    fontWeight: '600',
                    color: COLOR.GRAY,
                    marginTop: normalize(2),
                  }}
                >
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Collapsible Tips Banner */}
        {showTips && (
          <View style={{ paddingHorizontal: normalize(20), paddingTop: normalize(16) }}>
            <View
              style={{
                backgroundColor: COLOR.PRIMARY,
                borderRadius: normalize(16),
                padding: normalize(16),
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: normalize(6),
                }}
              >
                <Text
                  style={{
                    color: COLOR.SECONDARY,
                    fontWeight: '700',
                    fontSize: normalize(14),
                  }}
                >
                  Panduan Partisipasi
                </Text>
                <TouchableOpacity onPress={() => setShowTips(false)}>
                  <Icon name="times" size={normalize(14)} color={COLOR.SECONDARY} />
                </TouchableOpacity>
              </View>
              <Text
                style={{
                  color: '#E2E8F0',
                  fontSize: normalize(12),
                  lineHeight: normalize(18),
                }}
              >
                • Ketuk salah satu opsi untuk memberikan suara Anda.{'\n'}
                • Polling akan ditutup otomatis saat tenggat waktu berakhir.{'\n'}
                • Pastikan akun Anda telah terverifikasi KYC untuk berpartisipasi.
              </Text>
            </View>
          </View>
        )}

        {/* Search & Filter Tabs */}
        <View style={{ paddingHorizontal: normalize(20), paddingTop: normalize(18) }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: COLOR.WHITE,
              borderRadius: normalize(14),
              paddingHorizontal: normalize(14),
              borderWidth: 1,
              borderColor: '#E2E8F0',
              marginBottom: normalize(12),
            }}
          >
            <Icon name="search" size={normalize(14)} color={COLOR.GRAY} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari topik polling..."
              placeholderTextColor={COLOR.GRAY}
              style={{
                flex: 1,
                paddingVertical: normalize(11),
                paddingHorizontal: normalize(10),
                fontSize: normalize(13),
                color: COLOR.DARK_GRAY,
              }}
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Icon name="times-circle" size={normalize(15)} color={COLOR.GRAY} solid />
              </TouchableOpacity>
            )}
          </View>

          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#E2E8F0',
              borderRadius: normalize(14),
              padding: normalize(4),
              marginBottom: normalize(18),
            }}
          >
            {(
              [
                { key: 'all', label: 'Semua' },
                { key: 'active', label: 'Aktif' },
                { key: 'ended', label: 'Berakhir' },
              ] as const
            ).map((tab) => {
              const isActive = activeFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setActiveFilter(tab.key)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    paddingVertical: normalize(8),
                    borderRadius: normalize(11),
                    backgroundColor: isActive ? COLOR.WHITE : 'transparent',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: normalize(12),
                      fontWeight: '700',
                      color: isActive ? COLOR.PRIMARY : '#64748B',
                    }}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Poll List */}
        <View style={{ paddingHorizontal: normalize(20) }}>
          {isLoading ? (
            <View style={{ paddingVertical: normalize(52), alignItems: 'center' }}>
              <ActivityIndicator size="large" color={COLOR.PRIMARY} />
              <Text
                style={{
                  marginTop: normalize(12),
                  color: COLOR.GRAY,
                  fontSize: normalize(13),
                  fontWeight: '600',
                }}
              >
                Memuat polling & survey...
              </Text>
            </View>
          ) : error ? (
            <View
              style={{
                backgroundColor: COLOR.WHITE,
                borderRadius: normalize(20),
                padding: normalize(24),
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#FECACA',
              }}
            >
              <View
                style={{
                  width: normalize(48),
                  height: normalize(48),
                  borderRadius: normalize(24),
                  backgroundColor: '#FEE2E2',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="exclamation-triangle" size={normalize(20)} color="#DC2626" solid />
              </View>
              <Text
                style={{
                  marginTop: normalize(12),
                  color: '#991B1B',
                  fontSize: normalize(14),
                  fontWeight: '700',
                  textAlign: 'center',
                }}
              >
                {error}
              </Text>
              <TouchableOpacity
                onPress={() => fetchPolls(true)}
                style={{
                  marginTop: normalize(16),
                  backgroundColor: COLOR.PRIMARY,
                  paddingHorizontal: normalize(22),
                  paddingVertical: normalize(11),
                  borderRadius: normalize(12),
                }}
              >
                <Text style={{ color: COLOR.WHITE, fontWeight: '700', fontSize: normalize(13) }}>
                  Coba Lagi
                </Text>
              </TouchableOpacity>
            </View>
          ) : filteredPolls.length === 0 ? (
            <View
              style={{
                backgroundColor: COLOR.WHITE,
                borderRadius: normalize(20),
                padding: normalize(32),
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#E2E8F0',
              }}
            >
              <View
                style={{
                  width: normalize(52),
                  height: normalize(52),
                  borderRadius: normalize(26),
                  backgroundColor: '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="poll" size={normalize(24)} color="#94A3B8" solid />
              </View>
              <Text
                style={{
                  marginTop: normalize(14),
                  color: COLOR.PRIMARY,
                  fontSize: normalize(15),
                  fontWeight: '700',
                }}
              >
                {searchQuery
                  ? 'Polling Tidak Ditemukan'
                  : activeFilter === 'active'
                  ? 'Belum Ada Polling Aktif'
                  : activeFilter === 'ended'
                  ? 'Belum Ada Polling Berakhir'
                  : 'Belum Ada Polling'}
              </Text>
              <Text
                style={{
                  marginTop: normalize(6),
                  color: COLOR.GRAY,
                  fontSize: normalize(13),
                  textAlign: 'center',
                  lineHeight: normalize(18),
                }}
              >
                {searchQuery
                  ? 'Coba kata kunci lain untuk menemukan polling.'
                  : 'Tarik ke bawah untuk menyegarkan daftar polling terbaru.'}
              </Text>
            </View>
          ) : (
            filteredPolls.map((poll) => {
              const expired = isPollExpired(poll.endDate);
              const isVoting = votingPollId === poll.id;
              const hasVoted = Boolean(selectedOptions[poll.id]);

              return (
                <View
                  key={poll.id}
                  style={{
                    backgroundColor: COLOR.WHITE,
                    borderRadius: normalize(20),
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    padding: normalize(18),
                    marginBottom: normalize(16),
                    shadowColor: '#0F172A',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 8,
                    elevation: 2,
                  }}
                >
                  {/* Top Status & Deadline */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: normalize(10),
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: expired ? '#FEF2F2' : '#ECFDF5',
                        paddingHorizontal: normalize(10),
                        paddingVertical: normalize(4),
                        borderRadius: normalize(999),
                      }}
                    >
                      <View
                        style={{
                          width: normalize(6),
                          height: normalize(6),
                          borderRadius: normalize(3),
                          backgroundColor: expired ? '#DC2626' : '#059669',
                          marginRight: normalize(6),
                        }}
                      />
                      <Text
                        style={{
                          fontSize: normalize(11),
                          fontWeight: '700',
                          color: expired ? '#DC2626' : '#059669',
                        }}
                      >
                        {expired ? 'Berakhir' : 'Aktif'}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Icon name="clock" size={normalize(11)} color={COLOR.GRAY} />
                      <Text
                        style={{
                          marginLeft: normalize(5),
                          fontSize: normalize(11),
                          fontWeight: '600',
                          color: COLOR.GRAY,
                        }}
                      >
                        {formatDeadlineInfo(poll.endDate)}
                      </Text>
                    </View>
                  </View>

                  {/* Question */}
                  <Text
                    style={{
                      fontSize: normalize(16),
                      fontWeight: '800',
                      color: COLOR.PRIMARY,
                      lineHeight: normalize(22),
                      marginBottom: normalize(poll.description ? 6 : 14),
                    }}
                  >
                    {poll.question}
                  </Text>

                  {!!poll.description && (
                    <Text
                      style={{
                        fontSize: normalize(13),
                        color: '#475569',
                        marginBottom: normalize(14),
                        lineHeight: normalize(19),
                      }}
                    >
                      {poll.description}
                    </Text>
                  )}

                  {/* Options */}
                  {poll.options.map((option) => {
                    const selected = selectedOptions[poll.id] === option.id;
                    const percentage = getPercentage(option.votes, poll.totalVotes);
                    return (
                      <TouchableOpacity
                        key={option.id}
                        onPress={() => handleVote(poll, option.id)}
                        disabled={isVoting || expired}
                        activeOpacity={0.85}
                        style={{
                          borderWidth: 1.5,
                          borderColor: selected
                            ? COLOR.PRIMARY
                            : expired
                            ? '#E2E8F0'
                            : '#CBD5E1',
                          backgroundColor: selected
                            ? COLOR.PRIMARY
                            : expired
                            ? '#F8FAFC'
                            : COLOR.WHITE,
                          borderRadius: normalize(15),
                          paddingVertical: normalize(12),
                          paddingHorizontal: normalize(14),
                          marginBottom: normalize(10),
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              flex: 1,
                              paddingRight: normalize(10),
                            }}
                          >
                            <Icon
                              name={selected ? 'check-circle' : 'circle'}
                              size={normalize(15)}
                              color={
                                selected
                                  ? COLOR.SECONDARY
                                  : expired
                                  ? '#CBD5E1'
                                  : '#94A3B8'
                              }
                              solid={selected}
                            />
                            <Text
                              style={{
                                marginLeft: normalize(10),
                                color: selected
                                  ? COLOR.WHITE
                                  : expired
                                  ? '#64748B'
                                  : COLOR.PRIMARY,
                                fontWeight: '700',
                                fontSize: normalize(13.5),
                                flexShrink: 1,
                              }}
                            >
                              {option.text}
                            </Text>
                          </View>

                          <Text
                            style={{
                              color: selected
                                ? COLOR.SECONDARY
                                : expired
                                ? '#64748B'
                                : COLOR.PRIMARY,
                              fontSize: normalize(13),
                              fontWeight: '800',
                            }}
                          >
                            {percentage}%
                          </Text>
                        </View>

                        <AnimatedProgressBar
                          percentage={percentage}
                          selected={selected}
                          expired={expired}
                        />

                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginTop: normalize(6),
                          }}
                        >
                          <Text
                            style={{
                              color: selected ? 'rgba(255,255,255,0.85)' : '#64748B',
                              fontSize: normalize(11),
                              fontWeight: '600',
                            }}
                          >
                            {option.votes} suara
                          </Text>
                          {selected && (
                            <Text
                              style={{
                                color: COLOR.SECONDARY,
                                fontSize: normalize(10.5),
                                fontWeight: '700',
                              }}
                            >
                              Pilihan Anda
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}

                  {/* Footer */}
                  <View
                    style={{
                      marginTop: normalize(6),
                      paddingTop: normalize(12),
                      borderTopWidth: 1,
                      borderTopColor: '#F1F5F9',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Icon name="users" size={normalize(12)} color={COLOR.GRAY} solid />
                      <Text
                        style={{
                          marginLeft: normalize(6),
                          color: '#64748B',
                          fontSize: normalize(12),
                          fontWeight: '600',
                        }}
                      >
                        {poll.totalVotes} responden
                      </Text>
                      {hasVoted && !expired && (
                        <Text
                          style={{
                            marginLeft: normalize(8),
                            color: '#059669',
                            fontSize: normalize(11),
                            fontWeight: '700',
                          }}
                        >
                          • Sudah memilih
                        </Text>
                      )}
                    </View>

                    <TouchableOpacity
                      onPress={() => handleShare(poll)}
                      activeOpacity={0.8}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: 'rgba(0,41,85,0.06)',
                        paddingHorizontal: normalize(12),
                        paddingVertical: normalize(6),
                        borderRadius: normalize(12),
                      }}
                    >
                      <Icon name="share-alt" size={normalize(11)} color={COLOR.PRIMARY} solid />
                      <Text
                        style={{
                          marginLeft: normalize(6),
                          color: COLOR.PRIMARY,
                          fontSize: normalize(12),
                          fontWeight: '700',
                        }}
                      >
                        Bagikan
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

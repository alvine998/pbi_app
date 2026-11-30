import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  RefreshControl,
} from 'react-native';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { COLOR } from '../../utils/Color';
import normalize from 'react-native-normalize';
import Icon from 'react-native-vector-icons/FontAwesome5';
import Toast from 'react-native-toast-message';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import { updateUserData } from '../../services/storage';
import { getKycStatus } from '../../utils/kyc';
import { getAvatarUrl } from '../../utils/imageUrl';
import { useIsFocused } from '@react-navigation/native';

interface ProfileProps {
  navigation: any;
}

interface MenuItem {
  id: number;
  title: string;
  subtitle?: string;
  icon: string;
  action: () => void;
  color?: string;
}

export default function Profile({ navigation }: ProfileProps) {
  const { isAuthenticated, user, refreshAuth } = useAuth();
  const isFocused = useIsFocused();
  const [loading, setLoading] = useState<boolean>(false);
  const [profile, setProfile] = useState<any>(null);
  const [avatarError, setAvatarError] = useState<boolean>(false);

  const fetchProfile = useCallback(async (showLoader = true) => {
    if (!isAuthenticated || !user?.id) return;
    try {
      if (showLoader) setLoading(true);
      const response = await api.get(`/users/${user.id}`);
      const fetchedProfile = response.data?.data || response.data || null;
      setProfile(fetchedProfile);
      if (fetchedProfile) {
        await updateUserData({
          name: fetchedProfile.name,
          email: fetchedProfile.email,
          phone: fetchedProfile.phone,
          avatar: fetchedProfile.avatar ?? null,
          kycStatus: fetchedProfile.kycStatus,
          isKycVerified: Boolean(fetchedProfile.isKycVerified),
          kycRejectionReason: fetchedProfile.kycRejectionReason || null,
        });
        await refreshAuth(true);
      }
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Gagal memuat profil',
        text2: 'Silakan coba lagi',
        position: 'top',
      });
    } finally {
      if (showLoader) setLoading(false);
    }
  }, [isAuthenticated, user?.id, refreshAuth]);

  const { refreshing, onRefresh } = usePullToRefresh(async () => {
    await refreshAuth(true);
    await fetchProfile(false);
  });

  useEffect(() => {
    if (isFocused) {
      refreshAuth();
      fetchProfile(true);
    }
  }, [isFocused, fetchProfile]);

  // Default user profile data (will be overridden by API data if available)
  const baseUserProfile = {
    name: 'Admin User',
    email: 'admin@pbi.web.id',
    phone: '+62 812 3456 7890',
    joinDate: 'Oktober 2024',
    location: 'Jakarta, Indonesia',
    bio: 'Relawan aktif PBI yang berkomitmen untuk kemajuan Indonesia melalui dukungan penuh terhadap visi Asta Cita Presiden Prabowo Subianto.',
    avatar: 'https://via.placeholder.com/150x150/4A90E2/FFFFFF?text=AU',
    level: 'Bronze',
    points: 1250,
    achievements: 8,
    volunteerHours: 156,
  };

  const avatarUri = getAvatarUrl(profile?.avatar ?? user?.avatar);

  useEffect(() => {
    setAvatarError(false);
  }, [avatarUri]);

  const userProfile = {
    ...baseUserProfile,
    name: profile?.name ?? user?.name ?? baseUserProfile.name,
    email: profile?.email ?? user?.email ?? baseUserProfile.email,
    phone: profile?.phone ?? user?.phone ?? baseUserProfile.phone,
    avatar: avatarUri,
    joinDate: profile?.createdAt
      ? new Date(profile.createdAt).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
      : baseUserProfile.joinDate,
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#F8F9FA' }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLOR.PRIMARY]} />
      }
    >
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: normalize(20),
          paddingTop: normalize(50),
          paddingBottom: normalize(20),
          backgroundColor: COLOR.SECONDARY,
          borderBottomLeftRadius: normalize(20),
          borderBottomRightRadius: normalize(20),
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
          <Icon
            name="arrow-left"
            size={normalize(16)}
            color={COLOR.SECONDARY}
            solid
          />
        </TouchableOpacity>

        <Text
          style={{
            fontSize: normalize(18),
            fontWeight: 'bold',
            color: COLOR.PRIMARY,
          }}
        >
          Profil Saya
        </Text>

        <TouchableOpacity
          onPress={() => navigation.navigate('EditProfile')}
          style={{
            width: normalize(40),
            height: normalize(40),
            borderRadius: normalize(20),
            backgroundColor: COLOR.PRIMARY,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Icon
            name="pencil-alt"
            size={normalize(16)}
            color={COLOR.SECONDARY}
            solid
          />
        </TouchableOpacity>
      </View>

      {/* Profile Header Card */}
      <View
        style={{
          margin: normalize(20),
          backgroundColor: COLOR.WHITE,
          borderRadius: normalize(20),
          padding: normalize(25),
          elevation: 3,
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 2,
          },
          shadowOpacity: 0.1,
          shadowRadius: 3.84,
        }}
      >
        {/* Profile Picture and Basic Info */}
        <View style={{ alignItems: 'center', marginBottom: normalize(25) }}>
          <View
            style={{
              width: normalize(100),
              height: normalize(100),
              borderRadius: normalize(50),
              backgroundColor: COLOR.PRIMARY,
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: normalize(15),
              borderWidth: 3,
              borderColor: COLOR.SECONDARY,
            }}
          >
            {userProfile.avatar && !avatarError ? (
              <Image
                source={{ uri: userProfile.avatar }}
                onError={() => setAvatarError(true)}
                style={{
                  width: normalize(90),
                  height: normalize(90),
                  borderRadius: normalize(45),
                }}
              />
            ) : (
              <Text style={{ color: COLOR.WHITE, fontSize: normalize(32), fontWeight: 'bold' }}>
                {userProfile.name ? userProfile.name.charAt(0).toUpperCase() : 'U'}
              </Text>
            )}
          </View>

          <Text
            style={{
              fontSize: normalize(20),
              fontWeight: 'bold',
              color: COLOR.PRIMARY,
              marginBottom: normalize(5),
            }}
          >
            {userProfile.name}
          </Text>

          <Text
            style={{
              fontSize: normalize(14),
              color: COLOR.GRAY,
              textAlign: 'center',
            }}
          >
            {userProfile.email}
          </Text>

          {/* KYC Status Badge */}
          <View style={{ marginTop: normalize(10) }}>
            {(() => {
              const currentKycStatus = getKycStatus(profile || user);
              if (currentKycStatus === 'approved') {
                return (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: COLOR.SUCCESS + '20',
                      paddingHorizontal: normalize(12),
                      paddingVertical: normalize(6),
                      borderRadius: normalize(12),
                    }}
                  >
                    <Icon name="check-circle" size={normalize(14)} color={COLOR.SUCCESS} solid />
                    <Text
                      style={{
                        fontSize: normalize(12),
                        fontWeight: '600',
                        color: COLOR.SUCCESS,
                        marginLeft: normalize(6),
                      }}
                    >
                      KYC Terverifikasi
                    </Text>
                  </View>
                );
              }
              if (currentKycStatus === 'waiting') {
                return (
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#3B82F620',
                      paddingHorizontal: normalize(12),
                      paddingVertical: normalize(6),
                      borderRadius: normalize(12),
                    }}
                    onPress={() => navigation.navigate('LengkapiKYC')}
                  >
                    <Icon name="clock" size={normalize(14)} color="#2563EB" solid />
                    <Text
                      style={{
                        fontSize: normalize(12),
                        fontWeight: '600',
                        color: '#2563EB',
                        marginLeft: normalize(6),
                      }}
                    >
                      Menunggu Persetujuan Admin
                    </Text>
                  </TouchableOpacity>
                );
              }
              if (currentKycStatus === 'rejected') {
                return (
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#EF444420',
                      paddingHorizontal: normalize(12),
                      paddingVertical: normalize(6),
                      borderRadius: normalize(12),
                    }}
                    onPress={() => navigation.navigate('LengkapiKYC')}
                  >
                    <Icon name="times-circle" size={normalize(14)} color="#DC2626" solid />
                    <Text
                      style={{
                        fontSize: normalize(12),
                        fontWeight: '600',
                        color: '#DC2626',
                        marginLeft: normalize(6),
                      }}
                    >
                      KYC Ditolak - Ajukan Ulang
                    </Text>
                  </TouchableOpacity>
                );
              }
              return (
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#FFA500' + '20',
                    paddingHorizontal: normalize(12),
                    paddingVertical: normalize(6),
                    borderRadius: normalize(12),
                  }}
                  onPress={() => navigation.navigate('LengkapiKYC')}
                >
                  <Icon name="exclamation-circle" size={normalize(14)} color="#FFA500" solid />
                  <Text
                    style={{
                      fontSize: normalize(12),
                      fontWeight: '600',
                      color: '#FFA500',
                      marginLeft: normalize(6),
                    }}
                  >
                    Verifikasi KYC
                  </Text>
                </TouchableOpacity>
              );
            })()}
          </View>
        </View>
      </View>

      {/* Profile Details */}
      <View
        style={{
          paddingHorizontal: normalize(20),
          marginBottom: normalize(20),
        }}
      >
        <View
          style={{
            backgroundColor: COLOR.WHITE,
            borderRadius: normalize(15),
            padding: normalize(20),
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: 1,
            },
            shadowOpacity: 0.1,
            shadowRadius: 2,
          }}
        >
          <Text
            style={{
              fontSize: normalize(16),
              fontWeight: 'bold',
              color: COLOR.PRIMARY,
              marginBottom: normalize(15),
            }}
          >
            Informasi Profil
          </Text>

          <View style={{ marginBottom: normalize(15) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: normalize(8) }}>
              <Icon name="phone" size={normalize(16)} color={COLOR.PRIMARY} solid style={{ marginRight: normalize(12), width: normalize(20) }} />
              <Text style={{ fontSize: normalize(14), color: COLOR.DARK_GRAY, flex: 1 }}>
                {userProfile.phone}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: normalize(8) }}>
              <Icon name="map-marker-alt" size={normalize(16)} color={COLOR.PRIMARY} solid style={{ marginRight: normalize(12), width: normalize(20) }} />
              <Text style={{ fontSize: normalize(14), color: COLOR.DARK_GRAY, flex: 1 }}>
                {userProfile.location}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="calendar-alt" size={normalize(16)} color={COLOR.PRIMARY} solid style={{ marginRight: normalize(12), width: normalize(20) }} />
              <Text style={{ fontSize: normalize(14), color: COLOR.DARK_GRAY, flex: 1 }}>
                Bergabung sejak {userProfile.joinDate}
              </Text>
            </View>
          </View>

          <View
            style={{
              padding: normalize(12),
              backgroundColor: '#F8F9FA',
              borderRadius: normalize(10),
            }}
          >
            <Text
              style={{
                fontSize: normalize(12),
                color: COLOR.DARK_GRAY,
                lineHeight: normalize(18),
                textAlign: 'justify',
              }}
            >
              {userProfile.bio}
            </Text>
          </View>
        </View>
      </View>

      {/* Footer */}
      <View
        style={{
          padding: normalize(20),
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            fontSize: normalize(12),
            color: COLOR.GRAY,
            textAlign: 'center',
          }}
        >
          PBI - Profil Relawan
        </Text>
      </View>
    </ScrollView>
  );
}

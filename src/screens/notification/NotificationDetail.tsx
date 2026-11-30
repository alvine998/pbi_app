import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { COLOR } from '../../utils/Color';
import normalize from 'react-native-normalize';
import Icon from 'react-native-vector-icons/FontAwesome5';
import Toast from 'react-native-toast-message';
import {
  notificationService,
  formatRelativeTime,
  type NotificationItem,
} from '../../services/notificationService';

interface NotificationDetailProps {
  navigation: any;
  route: any;
}

export default function NotificationDetail({
  navigation,
  route,
}: NotificationDetailProps) {
  const { notification: initialNotification, notificationId } = route.params || {};
  const targetId: number | undefined = notificationId || initialNotification?.id;

  const [notification, setNotification] = useState<NotificationItem | null>(
    initialNotification || null,
  );
  const [loading, setLoading] = useState(!initialNotification && Boolean(targetId));
  const [refreshing, setRefreshing] = useState(false);

  const loadNotification = useCallback(async () => {
    if (!targetId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const data = await notificationService.getById(targetId);
      setNotification(data);
      if (data.status === 'Unread') {
        const updated = await notificationService.markAsRead(data.id);
        setNotification(updated || { ...data, status: 'Read' });
      }
    } catch (error) {
      console.error('Error loading notification detail:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [targetId]);

  useEffect(() => {
    loadNotification();
  }, [loadNotification]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadNotification();
  }, [loadNotification]);

  const handleDelete = () => {
    if (!notification) return;
    Alert.alert(
      'Hapus Notifikasi',
      'Apakah Anda yakin ingin menghapus notifikasi ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await notificationService.remove(notification.id);
              Toast.show({
                type: 'success',
                text1: 'Notifikasi Dihapus',
                position: 'top',
              });
              navigation.goBack();
            } catch {
              Toast.show({
                type: 'error',
                text1: 'Gagal Menghapus',
                text2: 'Terjadi kesalahan saat menghapus notifikasi',
                position: 'top',
              });
            }
          },
        },
      ],
    );
  };

  const handleNavigateReference = () => {
    if (!notification?.referenceType) return;
    switch (notification.referenceType) {
      case 'KycSubmission':
        navigation.navigate('KYCVerification');
        break;
      case 'Event':
        navigation.navigate('Event');
        break;
      case 'Forum':
        navigation.navigate('DiscussionDetail', {
          discussionId: notification.referenceId
            ? String(notification.referenceId)
            : undefined,
        });
        break;
      case 'Aspiration':
        navigation.navigate('AspirasiHistory');
        break;
      default:
        break;
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return 'check-circle';
      case 'warning':
        return 'exclamation-triangle';
      case 'error':
        return 'times-circle';
      default:
        return 'info-circle';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'success':
        return COLOR.SUCCESS;
      case 'warning':
        return COLOR.WARNING;
      case 'error':
        return COLOR.DANGER;
      default:
        return COLOR.INFO;
    }
  };

  const notifType = notification?.type || 'info';
  const category = notification?.category || 'Sistem';

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[COLOR.PRIMARY]}
        />
      }
      style={{ flex: 1, backgroundColor: '#F8F9FA' }}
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
          Detail Notifikasi
        </Text>

        {notification ? (
          <TouchableOpacity
            onPress={handleDelete}
            style={{
              width: normalize(40),
              height: normalize(40),
              borderRadius: normalize(20),
              backgroundColor: COLOR.DANGER,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Icon name="trash" size={normalize(15)} color={COLOR.WHITE} solid />
          </TouchableOpacity>
        ) : (
          <View style={{ width: normalize(40) }} />
        )}
      </View>

      {loading ? (
        <View style={{ paddingVertical: normalize(60), alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLOR.PRIMARY} />
        </View>
      ) : !notification ? (
        <View style={{ padding: normalize(30), alignItems: 'center' }}>
          <Text style={{ fontSize: normalize(15), color: COLOR.GRAY }}>
            Notifikasi tidak ditemukan.
          </Text>
        </View>
      ) : (
        <View
          style={{
            margin: normalize(20),
            backgroundColor: COLOR.WHITE,
            borderRadius: normalize(20),
            overflow: 'hidden',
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
          {/* Card Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: normalize(20),
              borderBottomWidth: 1,
              borderBottomColor: '#E5E5E5',
            }}
          >
            <View
              style={{
                width: normalize(50),
                height: normalize(50),
                borderRadius: normalize(25),
                backgroundColor: getNotificationColor(notifType),
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: normalize(15),
              }}
            >
              <Icon
                name={getNotificationIcon(notifType)}
                size={normalize(24)}
                color={COLOR.WHITE}
                solid
              />
            </View>

            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: normalize(4),
                }}
              >
                <Text
                  style={{
                    fontSize: normalize(12),
                    color: COLOR.GRAY,
                    marginRight: normalize(8),
                  }}
                >
                  {category}
                </Text>
                <Text style={{ fontSize: normalize(12), color: COLOR.GRAY }}>
                  • {formatRelativeTime(notification.createdAt)}
                </Text>
              </View>
              <Text
                style={{
                  fontSize: normalize(18),
                  fontWeight: 'bold',
                  color: COLOR.PRIMARY,
                }}
              >
                {notification.title}
              </Text>
            </View>
          </View>

          {/* Body */}
          <View style={{ padding: normalize(20) }}>
            <Text
              style={{
                fontSize: normalize(14),
                color: '#333333',
                lineHeight: normalize(22),
              }}
            >
              {notification.message}
            </Text>

            {notification.sender ? (
              <Text
                style={{
                  fontSize: normalize(12),
                  color: COLOR.GRAY,
                  marginTop: normalize(16),
                }}
              >
                Pengirim: {notification.sender}
              </Text>
            ) : null}

            {notification.referenceType ? (
              <TouchableOpacity
                onPress={handleNavigateReference}
                style={{
                  backgroundColor: COLOR.PRIMARY,
                  borderRadius: normalize(10),
                  padding: normalize(15),
                  marginTop: normalize(20),
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: normalize(14),
                    fontWeight: 'bold',
                    color: COLOR.SECONDARY,
                  }}
                >
                  Lihat Detail Terkait
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

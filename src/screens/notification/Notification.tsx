import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLOR } from '../../utils/Color';
import normalize from 'react-native-normalize';
import Icon from 'react-native-vector-icons/FontAwesome5';
import Toast from 'react-native-toast-message';
import {
  notificationService,
  formatRelativeTime,
  type NotificationItem,
} from '../../services/notificationService';

interface NotificationProps {
  navigation: any;
}

const PAGE_SIZE = 10;

export default function Notification({ navigation }: NotificationProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(
    async (targetPage: number = 1, append: boolean = false) => {
      try {
        const res = await notificationService.list({
          page: targetPage,
          limit: PAGE_SIZE,
        });
        const items = res.items || [];
        setNotifications((prev) => (append ? [...prev, ...items] : items));
        setUnreadCount(res.unreadCount ?? 0);
        setTotalItems(res.totalItems ?? items.length);
        setTotalPages(Math.max(1, res.totalPages ?? 1));
        setPage(targetPage);
      } catch (error) {
        console.error('Error fetching notifications:', error);
        Toast.show({
          type: 'error',
          text1: 'Gagal Memuat Notifikasi',
          text2: 'Periksa koneksi internet Anda dan coba lagi',
          position: 'top',
        });
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      fetchNotifications(1, false);
    }, [fetchNotifications]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNotifications(1, false);
  }, [fetchNotifications]);

  const handleLoadMore = () => {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    fetchNotifications(page + 1, true);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, status: 'Read' })));
      setUnreadCount(0);
      Toast.show({
        type: 'success',
        text1: 'Semua Ditandai Dibaca',
        text2: 'Semua notifikasi telah ditandai sebagai dibaca',
        position: 'top',
      });
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Gagal',
        text2: 'Tidak dapat menandai notifikasi sebagai dibaca',
        position: 'top',
      });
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

  const renderNotification = ({ item }: { item: NotificationItem }) => {
    const isRead = item.status === 'Read';
    const notifType = item.type || 'info';
    const category = item.category || 'Sistem';

    return (
      <TouchableOpacity
        style={{
          backgroundColor: isRead ? COLOR.WHITE : '#E3F2FD',
          borderRadius: normalize(15),
          marginBottom: normalize(12),
          overflow: 'hidden',
          borderLeftWidth: normalize(4),
          borderLeftColor: getNotificationColor(notifType),
          elevation: 2,
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 1,
          },
          shadowOpacity: 0.1,
          shadowRadius: 2,
        }}
        onPress={() =>
          navigation.navigate('NotificationDetail', {
            notificationId: item.id,
            notification: item,
          })
        }
        activeOpacity={0.9}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            padding: normalize(15),
          }}
        >
          {/* Icon */}
          <View
            style={{
              width: normalize(40),
              height: normalize(40),
              borderRadius: normalize(20),
              backgroundColor: getNotificationColor(notifType),
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: normalize(12),
            }}
          >
            <Icon
              name={getNotificationIcon(notifType)}
              size={normalize(16)}
              color={COLOR.WHITE}
              solid
            />
          </View>

          {/* Content */}
          <View style={{ flex: 1 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: normalize(4),
              }}
            >
              <Text
                style={{
                  fontSize: normalize(14),
                  fontWeight: isRead ? 'normal' : 'bold',
                  color: COLOR.PRIMARY,
                  flex: 1,
                  marginRight: normalize(8),
                }}
              >
                {item.title}
              </Text>
              {!isRead && (
                <View
                  style={{
                    width: normalize(8),
                    height: normalize(8),
                    borderRadius: normalize(4),
                    backgroundColor: getNotificationColor(notifType),
                  }}
                />
              )}
            </View>

            <Text
              style={{
                fontSize: normalize(12),
                color: COLOR.GRAY,
                lineHeight: normalize(16),
                marginBottom: normalize(6),
              }}
              numberOfLines={2}
            >
              {item.message}
            </Text>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="clock" size={normalize(10)} color={COLOR.GRAY} solid />
                <Text
                  style={{
                    fontSize: normalize(10),
                    color: COLOR.GRAY,
                    marginLeft: normalize(4),
                  }}
                >
                  {formatRelativeTime(item.createdAt)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="tag" size={normalize(10)} color={COLOR.GRAY} solid />
                <Text
                  style={{
                    fontSize: normalize(10),
                    color: COLOR.GRAY,
                    marginLeft: normalize(4),
                  }}
                >
                  {category}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const hasMoreNotifications = page < totalPages;
  const remainingCount = Math.max(0, totalItems - notifications.length);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#F8F9FA' }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[COLOR.PRIMARY]}
        />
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

        <View style={{ alignItems: 'center' }}>
          <Text
            style={{
              fontSize: normalize(18),
              fontWeight: 'bold',
              color: COLOR.PRIMARY,
              marginBottom: normalize(4),
            }}
          >
            Notifikasi
          </Text>
          {unreadCount > 0 && (
            <View
              style={{
                backgroundColor: COLOR.DANGER,
                borderRadius: normalize(10),
                paddingHorizontal: normalize(8),
                paddingVertical: normalize(2),
              }}
            >
              <Text
                style={{
                  fontSize: normalize(10),
                  fontWeight: 'bold',
                  color: COLOR.WHITE,
                }}
              >
                {unreadCount} baru
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('NotificationSettings')}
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
            name="cog"
            size={normalize(16)}
            color={COLOR.SECONDARY}
            solid
          />
        </TouchableOpacity>
      </View>

      {/* Notification Summary */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          margin: normalize(20),
          padding: normalize(15),
          backgroundColor: COLOR.WHITE,
          borderRadius: normalize(15),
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
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Icon
            name="bell"
            size={normalize(20)}
            color={COLOR.PRIMARY}
            solid
            style={{ marginRight: normalize(10) }}
          />
          <View>
            <Text
              style={{
                fontSize: normalize(14),
                fontWeight: 'bold',
                color: COLOR.PRIMARY,
              }}
            >
              Total Notifikasi
            </Text>
            <Text
              style={{
                fontSize: normalize(12),
                color: COLOR.GRAY,
              }}
            >
              {totalItems} notifikasi • {unreadCount} belum dibaca
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={{
            paddingHorizontal: normalize(12),
            paddingVertical: normalize(6),
            backgroundColor: COLOR.PRIMARY,
            borderRadius: normalize(15),
          }}
          onPress={handleMarkAllRead}
        >
          <Text
            style={{
              fontSize: normalize(12),
              fontWeight: 'bold',
              color: COLOR.SECONDARY,
            }}
          >
            Tandai Dibaca
          </Text>
        </TouchableOpacity>
      </View>

      {/* Notifications List */}
      <View style={{ paddingHorizontal: normalize(20) }}>
        {loading ? (
          <View style={{ paddingVertical: normalize(40), alignItems: 'center' }}>
            <ActivityIndicator size="large" color={COLOR.PRIMARY} />
          </View>
        ) : (
          <FlatList
            data={notifications}
            renderItem={renderNotification}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
            ListEmptyComponent={
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: normalize(50),
                }}
              >
                <Icon name="bell-slash" size={normalize(50)} color={COLOR.GRAY} solid />
                <Text
                  style={{
                    fontSize: normalize(16),
                    color: COLOR.GRAY,
                    marginTop: normalize(15),
                    textAlign: 'center',
                  }}
                >
                  Belum ada notifikasi
                </Text>
                <Text
                  style={{
                    fontSize: normalize(12),
                    color: COLOR.GRAY,
                    textAlign: 'center',
                    marginTop: normalize(5),
                  }}
                >
                  Notifikasi akan muncul di sini ketika ada update
                </Text>
              </View>
            }
          />
        )}

        {/* Load More Button */}
        {hasMoreNotifications && (
          <TouchableOpacity
            style={{
              backgroundColor: COLOR.PRIMARY,
              borderRadius: normalize(15),
              padding: normalize(15),
              alignItems: 'center',
              marginTop: normalize(10),
              marginBottom: normalize(20),
            }}
            onPress={handleLoadMore}
            disabled={loadingMore}
          >
            {loadingMore ? (
              <ActivityIndicator size="small" color={COLOR.SECONDARY} />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon
                  name="chevron-down"
                  size={normalize(16)}
                  color={COLOR.SECONDARY}
                  solid
                  style={{ marginRight: normalize(8) }}
                />
                <Text
                  style={{
                    fontSize: normalize(14),
                    fontWeight: 'bold',
                    color: COLOR.SECONDARY,
                  }}
                >
                  Lihat Lainnya ({remainingCount} tersisa)
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}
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
          PBI - Update & Informasi
        </Text>
      </View>
    </ScrollView>
  );
}

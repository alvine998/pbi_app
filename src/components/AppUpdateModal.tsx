import React from 'react';
import {
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { AppVersionCheckResponse } from '../services/appVersionService';
import { COLOR } from '../utils/Color';

interface AppUpdateModalProps {
  visible: boolean;
  versionInfo: AppVersionCheckResponse | null;
  onDismiss: () => void;
}

const DEFAULT_ANDROID_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.pbi.app';

const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  visible,
  versionInfo,
  onDismiss,
}) => {
  if (!versionInfo || !versionInfo.updateRequired) {
    return null;
  }

  const isForce = versionInfo.forceUpdate || versionInfo.updateType === 'force';
  const title =
    versionInfo.title ||
    (isForce ? 'Pembaruan Wajib Diperlukan' : 'Pembaruan Tersedia');
  const message =
    versionInfo.message ||
    (isForce
      ? 'Versi aplikasi Anda sudah tidak didukung. Silakan perbarui aplikasi ke versi terbaru untuk melanjutkan.'
      : 'Versi terbaru aplikasi telah tersedia. Perbarui sekarang untuk mendapatkan fitur dan perbaikan terbaru.');

  const handleUpdatePress = async () => {
    const targetUrl =
      versionInfo.storeUrl ||
      (Platform.OS === 'android' ? DEFAULT_ANDROID_STORE_URL : null);

    if (!targetUrl) {
      return;
    }

    try {
      const supported = await Linking.canOpenURL(targetUrl);
      if (supported) {
        await Linking.openURL(targetUrl);
      } else {
        await Linking.openURL(targetUrl);
      }
    } catch (error) {
      console.warn('Unable to open store URL:', error);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!isForce) {
          onDismiss();
        }
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View
            style={[
              styles.iconContainer,
              isForce ? styles.iconContainerForce : styles.iconContainerOptional,
            ]}
          >
            <MaterialIcons
              name={isForce ? 'system-security-update-warning' : 'system-update'}
              size={36}
              color={isForce ? COLOR.DANGER : COLOR.PRIMARY}
            />
          </View>

          <Text style={styles.title}>{title}</Text>

          {(versionInfo.currentVersion || versionInfo.latestVersion) && (
            <View style={styles.versionBadge}>
              <Text style={styles.versionText}>
                v{versionInfo.currentVersion || '-'} {'->'} v
                {versionInfo.latestVersion || '-'}
              </Text>
            </View>
          )}

          <Text style={styles.message}>{message}</Text>

          <View style={styles.actions}>
            {!isForce && (
              <TouchableOpacity
                style={[styles.button, styles.laterButton]}
                onPress={onDismiss}
                activeOpacity={0.8}
              >
                <Text style={styles.laterButtonText}>Nanti</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.button,
                styles.updateButton,
                isForce && styles.fullWidthButton,
              ]}
              onPress={handleUpdatePress}
              activeOpacity={0.8}
            >
              <Text style={styles.updateButtonText}>Perbarui Sekarang</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLOR.WHITE,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  iconContainer: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainerForce: {
    backgroundColor: '#FCE8E8',
  },
  iconContainerOptional: {
    backgroundColor: '#E6EEF7',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLOR.DARK_GRAY,
    textAlign: 'center',
    marginBottom: 10,
  },
  versionBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  versionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLOR.PRIMARY,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: '#555555',
    textAlign: 'center',
    marginBottom: 22,
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  button: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullWidthButton: {
    flex: 1,
  },
  laterButton: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  laterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLOR.DARK_GRAY,
  },
  updateButton: {
    backgroundColor: COLOR.PRIMARY,
  },
  updateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLOR.WHITE,
  },
});

export default AppUpdateModal;

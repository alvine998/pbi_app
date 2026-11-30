import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import normalize from 'react-native-normalize';
import Icon from 'react-native-vector-icons/FontAwesome5';
import Toast from 'react-native-toast-message';
import { Asset, launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { COLOR } from '../../utils/Color';
import { useAuth } from '../../hooks/useAuth';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import api from '../../services/api';
import { updateUserData } from '../../services/storage';
import { getAvatarUrl } from '../../utils/imageUrl';

interface EditProfileProps {
  navigation: any;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EditProfile({ navigation }: EditProfileProps) {
  const { user, refreshAuth } = useAuth();

  const [name, setName] = useState<string>(user?.name ?? '');
  const [email, setEmail] = useState<string>(user?.email ?? '');
  const [phone, setPhone] = useState<string>(user?.phone ?? '');
  const [currentAvatar, setCurrentAvatar] = useState<string | null | undefined>(user?.avatar);
  const [selectedAvatar, setSelectedAvatar] = useState<Asset | null>(null);
  const [avatarError, setAvatarError] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const loadProfile = useCallback(
    async (showLoader = true) => {
      if (!user?.id) {
        return;
      }
      try {
        if (showLoader) {
          setLoading(true);
        }
        const response = await api.get(`/users/${user.id}`);
        const fetched = response.data?.data || response.data;
        if (fetched) {
          setName((fetched.name ?? '').toString());
          setEmail((fetched.email ?? '').toString());
          setPhone((fetched.phone ?? '').toString());
          setCurrentAvatar(fetched.avatar ?? null);
        }
      } catch (err) {
        Toast.show({
          type: 'error',
          text1: 'Gagal memuat data profil',
          text2: 'Menggunakan data tersimpan',
          position: 'top',
        });
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [user?.id],
  );

  useEffect(() => {
    loadProfile(true);
  }, [loadProfile]);

  const { refreshing, onRefresh } = usePullToRefresh(async () => {
    await loadProfile(false);
  });

  const handlePickFromGallery = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
    });
    if (result.didCancel || !result.assets?.length) {
      return;
    }
    setSelectedAvatar(result.assets[0]);
  };

  const handleTakePhoto = async () => {
    const result = await launchCamera({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      saveToPhotos: false,
    });
    if (result.didCancel || !result.assets?.length) {
      return;
    }
    setSelectedAvatar(result.assets[0]);
  };

  const handleSelectAvatar = () => {
    Alert.alert('Ubah Foto Profil', 'Pilih sumber foto', [
      { text: 'Kamera', onPress: handleTakePhoto },
      { text: 'Galeri', onPress: handlePickFromGallery },
      { text: 'Batal', style: 'cancel' },
    ]);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      Toast.show({
        type: 'error',
        text1: 'Nama wajib diisi',
        position: 'top',
      });
      return;
    }

    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      Toast.show({
        type: 'error',
        text1: 'Email tidak valid',
        text2: 'Masukkan alamat email yang benar',
        position: 'top',
      });
      return;
    }

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append('name', trimmedName);
      formData.append('email', trimmedEmail);
      formData.append('phone', trimmedPhone);

      if (selectedAvatar?.uri) {
        formData.append('avatar', {
          uri: selectedAvatar.uri,
          type: selectedAvatar.type || 'image/jpeg',
          name: selectedAvatar.fileName || `avatar-${Date.now()}.jpg`,
        } as any);
      }

      const response = await api.put('/auth/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const updatedUser = response.data?.user || response.data?.data;
      await updateUserData({
        name: updatedUser?.name ?? trimmedName,
        email: updatedUser?.email ?? trimmedEmail,
        phone: updatedUser?.phone ?? trimmedPhone,
        ...(updatedUser?.avatar !== undefined ? { avatar: updatedUser.avatar } : {}),
      });
      await refreshAuth(true);

      Toast.show({
        type: 'success',
        text1: 'Profil berhasil diperbarui',
        position: 'top',
      });
      navigation.goBack();
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Terjadi kesalahan saat menyimpan profil';
      Toast.show({
        type: 'error',
        text1: 'Gagal menyimpan profil',
        text2: message,
        position: 'top',
      });
    } finally {
      setSaving(false);
    }
  };

  const avatarPreviewUri = selectedAvatar?.uri || getAvatarUrl(currentAvatar);
  const avatarInitial = (name || user?.name || 'U').trim().charAt(0).toUpperCase();

  useEffect(() => {
    setAvatarError(false);
  }, [avatarPreviewUri]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          disabled={saving}
        >
          <Icon name="arrow-left" size={normalize(16)} color={COLOR.SECONDARY} solid />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profil</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLOR.PRIMARY]} />
        }
      >
        {loading && (
          <View style={styles.loaderRow}>
            <ActivityIndicator size="small" color={COLOR.PRIMARY} />
            <Text style={styles.loaderText}>Memuat profil...</Text>
          </View>
        )}

        {/* Avatar Section */}
        <View style={styles.avatarCard}>
          <TouchableOpacity
            onPress={handleSelectAvatar}
            activeOpacity={0.8}
            style={styles.avatarWrapper}
            disabled={saving}
          >
            {avatarPreviewUri && !avatarError ? (
              <Image
                source={{ uri: avatarPreviewUri }}
                onError={() => setAvatarError(true)}
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitial}>{avatarInitial}</Text>
              </View>
            )}
            <View style={styles.cameraBadge}>
              <Icon name="camera" size={normalize(13)} color={COLOR.SECONDARY} solid />
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSelectAvatar} disabled={saving}>
            <Text style={styles.changePhotoText}>Ubah Foto Profil</Text>
          </TouchableOpacity>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          <Text style={styles.label}>Nama Lengkap</Text>
          <View style={styles.inputWrapper}>
            <Icon name="user" size={normalize(14)} color={COLOR.GRAY} style={styles.inputIcon} />
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Masukkan nama lengkap"
              placeholderTextColor={COLOR.GRAY}
              style={styles.input}
              editable={!saving}
            />
          </View>

          <Text style={styles.label}>Email</Text>
          <View style={styles.inputWrapper}>
            <Icon name="envelope" size={normalize(14)} color={COLOR.GRAY} style={styles.inputIcon} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Masukkan alamat email"
              placeholderTextColor={COLOR.GRAY}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              editable={!saving}
            />
          </View>

          <Text style={styles.label}>Nomor Telepon</Text>
          <View style={[styles.inputWrapper, styles.lastInputWrapper]}>
            <Icon name="phone" size={normalize(14)} color={COLOR.GRAY} style={styles.inputIcon} />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Masukkan nomor telepon"
              placeholderTextColor={COLOR.GRAY}
              keyboardType="phone-pad"
              style={styles.input}
              editable={!saving}
            />
          </View>
        </View>

        {/* Action Buttons */}
        <TouchableOpacity
          onPress={handleSave}
          disabled={saving}
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator size="small" color={COLOR.SECONDARY} />
          ) : (
            <Text style={styles.saveButtonText}>Simpan Perubahan</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          disabled={saving}
          style={styles.cancelButton}
          activeOpacity={0.85}
        >
          <Text style={styles.cancelButtonText}>Batal</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: normalize(20),
    paddingTop: normalize(50),
    paddingBottom: normalize(20),
    backgroundColor: COLOR.SECONDARY,
    borderBottomLeftRadius: normalize(20),
    borderBottomRightRadius: normalize(20),
  },
  backButton: {
    width: normalize(40),
    height: normalize(40),
    borderRadius: normalize(20),
    backgroundColor: COLOR.PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: normalize(18),
    fontWeight: 'bold',
    color: COLOR.PRIMARY,
  },
  headerSpacer: {
    width: normalize(40),
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: normalize(20),
    paddingBottom: normalize(40),
  },
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: normalize(12),
  },
  loaderText: {
    marginLeft: normalize(8),
    fontSize: normalize(13),
    color: COLOR.GRAY,
  },
  avatarCard: {
    alignItems: 'center',
    backgroundColor: COLOR.WHITE,
    borderRadius: normalize(20),
    paddingVertical: normalize(24),
    paddingHorizontal: normalize(20),
    marginBottom: normalize(16),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  avatarWrapper: {
    position: 'relative',
    width: normalize(104),
    height: normalize(104),
    borderRadius: normalize(52),
    borderWidth: 3,
    borderColor: COLOR.SECONDARY,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: normalize(12),
  },
  avatarImage: {
    width: normalize(96),
    height: normalize(96),
    borderRadius: normalize(48),
  },
  avatarFallback: {
    width: normalize(96),
    height: normalize(96),
    borderRadius: normalize(48),
    backgroundColor: COLOR.PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: normalize(32),
    fontWeight: 'bold',
    color: COLOR.WHITE,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: normalize(32),
    height: normalize(32),
    borderRadius: normalize(16),
    backgroundColor: COLOR.PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLOR.WHITE,
  },
  changePhotoText: {
    fontSize: normalize(14),
    fontWeight: '600',
    color: COLOR.PRIMARY,
  },
  formCard: {
    backgroundColor: COLOR.WHITE,
    borderRadius: normalize(20),
    padding: normalize(20),
    marginBottom: normalize(20),
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  label: {
    fontSize: normalize(13),
    fontWeight: '600',
    color: COLOR.DARK_GRAY,
    marginBottom: normalize(6),
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: normalize(12),
    paddingHorizontal: normalize(12),
    marginBottom: normalize(14),
    backgroundColor: '#FAFAFA',
  },
  lastInputWrapper: {
    marginBottom: 0,
  },
  inputIcon: {
    marginRight: normalize(10),
    width: normalize(16),
    textAlign: 'center',
  },
  input: {
    flex: 1,
    height: normalize(46),
    fontSize: normalize(14),
    color: COLOR.DARK_GRAY,
  },
  saveButton: {
    backgroundColor: COLOR.PRIMARY,
    borderRadius: normalize(14),
    paddingVertical: normalize(15),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: normalize(10),
  },
  saveButtonDisabled: {
    backgroundColor: '#9AA6A6',
  },
  saveButtonText: {
    fontSize: normalize(15),
    fontWeight: 'bold',
    color: COLOR.SECONDARY,
  },
  cancelButton: {
    backgroundColor: '#EAEAEA',
    borderRadius: normalize(14),
    paddingVertical: normalize(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: normalize(15),
    fontWeight: '600',
    color: COLOR.DARK_GRAY,
  },
});

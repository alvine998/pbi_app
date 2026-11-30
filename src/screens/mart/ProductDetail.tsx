import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  RefreshControl,
  FlatList,
  Modal,
  StatusBar,
  Dimensions,
} from 'react-native';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { COLOR } from '../../utils/Color';
import normalize from 'react-native-normalize';
import Icon from 'react-native-vector-icons/FontAwesome5';
import Toast from 'react-native-toast-message';
import { useCart } from '../../context/CartContext';
import { normalizeImageUrl } from '../../utils/imageUrl';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface ProductDetailProps {
  navigation: any;
  route: any;
}

interface Product {
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  images: string[];
  sold: number;
  category: string;
  rating: number;
  description?: string;
  stock?: number;
}

export default function ProductDetail({ navigation, route }: ProductDetailProps) {
  const { refreshing, onRefresh } = usePullToRefresh();
  const { addItem, isCartReady } = useCart();
  const { product } = route.params || {};
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const imagePagerRef = useRef<FlatList<string>>(null);
  const viewerPagerRef = useRef<FlatList<string>>(null);

  const currentProduct: Product = product || {
    id: 0,
    name: 'Produk tidak tersedia',
    price: 0,
    images: [],
    sold: 0,
    category: '',
    rating: 0,
    description: '',
    stock: 0,
  };
  const productImages = Array.isArray(currentProduct.images)
    ? currentProduct.images
        .filter((image): image is string => typeof image === 'string' && image.trim().length > 0)
        .map(image => normalizeImageUrl(image.trim()) || '')
        .filter(Boolean)
    : [];

  const selectImage = (index: number) => {
    setSelectedImageIndex(index);
    imagePagerRef.current?.scrollToIndex({ index, animated: true });
  };

  const openImageViewer = () => {
    if (productImages.length === 0) return;
    setIsImageViewerOpen(true);
    requestAnimationFrame(() => {
      viewerPagerRef.current?.scrollToIndex({ index: selectedImageIndex, animated: false });
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const handleAddToCart = async () => {
    if (!isCartReady) return;
    const stock = Math.max(0, Number(currentProduct.stock) || 0);
    if (stock < 1) {
      Toast.show({
        type: 'error',
        text1: 'Stok Habis',
        text2: 'Produk ini sedang tidak tersedia',
        position: 'top',
      });
      return;
    }

    try {
      await addItem({
        productId: Number(currentProduct.id),
        quantity: Math.min(quantity, stock),
      });

      Toast.show({
        type: 'success',
        text1: 'Berhasil Ditambahkan',
        text2: `${currentProduct.name} telah ditambahkan ke keranjang`,
        position: 'top',
      });

      navigation.navigate('Cart');
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Gagal Menambahkan Produk',
        text2: error?.response?.data?.message || error?.message || 'Silakan coba lagi.',
        position: 'top',
      });
    }
  };

  const handleBuyNow = () => {
    // Create cart item from current product
    const cartItems = [
      {
        id: currentProduct.id,
        name: currentProduct.name,
        price: currentProduct.price,
        image: productImages[0] || '',
        quantity: quantity,
        stock: currentProduct.stock || 99,
      },
    ];

    const subtotal = currentProduct.price * quantity;
    const shipping = 15000;
    const total = subtotal + shipping;

    Toast.show({
      type: 'info',
      text1: 'Beli Sekarang',
      text2: 'Mengalihkan ke halaman checkout...',
      position: 'top',
    });

    // Navigate to checkout with product data
    setTimeout(() => {
      navigation.navigate('Checkout', { cartItems, total });
    }, 500);
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <Icon key={i} name="star" size={normalize(14)} color="#FFD700" solid />
      );
    }

    if (hasHalfStar) {
      stars.push(
        <Icon key="half" name="star-half-alt" size={normalize(14)} color="#FFD700" solid />
      );
    }

    const remainingStars = 5 - Math.ceil(rating);
    for (let i = 0; i < remainingStars; i++) {
      stars.push(
        <Icon key={`empty-${i}`} name="star" size={normalize(14)} color="#E5E5E5" />
      );
    }

    return stars;
  };

  return (
    <ScrollView
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLOR.PRIMARY]} />} style={{ flex: 1, backgroundColor: '#F8F9FA' }}>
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
          Detail Produk
        </Text>

        <TouchableOpacity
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
            name="heart"
            size={normalize(16)}
            color={COLOR.SECONDARY}
            solid
          />
        </TouchableOpacity>
      </View>

      {/* Product Image */}
      <View style={{ margin: normalize(20) }}>
        <TouchableOpacity
          activeOpacity={productImages.length ? 0.92 : 1}
          onPress={openImageViewer}
          accessibilityRole="button"
          accessibilityLabel={productImages.length ? 'Buka foto produk layar penuh' : 'Foto produk tidak tersedia'}
          style={{
            height: normalize(300),
            borderRadius: normalize(18),
            overflow: 'hidden',
            backgroundColor: COLOR.WHITE,
            elevation: 3,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 3.84,
          }}
        >
          {productImages.length ? (
            <FlatList
              ref={imagePagerRef}
              data={productImages}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(image, index) => `${image}-${index}`}
              onMomentumScrollEnd={event => {
                const pageWidth = SCREEN_WIDTH - normalize(40);
                const index = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
                setSelectedImageIndex(Math.max(0, Math.min(index, productImages.length - 1)));
              }}
              getItemLayout={(_, index) => {
                const pageWidth = SCREEN_WIDTH - normalize(40);
                return { length: pageWidth, offset: pageWidth * index, index };
              }}
              renderItem={({ item }) => (
                <View style={{ width: SCREEN_WIDTH - normalize(40), height: normalize(300), alignItems: 'center', justifyContent: 'center' }}>
                  <Image source={{ uri: item }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
                </View>
              )}
            />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6' }}>
              <Icon name="image" size={normalize(36)} color={COLOR.GRAY} />
              <Text style={{ color: COLOR.GRAY, fontSize: normalize(13), marginTop: normalize(8) }}>Foto produk belum tersedia</Text>
            </View>
          )}
          {currentProduct.originalPrice && (
            <View style={{ position: 'absolute', top: normalize(15), left: normalize(15), backgroundColor: COLOR.DANGER, paddingHorizontal: normalize(8), paddingVertical: normalize(4), borderRadius: normalize(12) }}>
              <Text style={{ fontSize: normalize(12), color: COLOR.WHITE, fontWeight: 'bold' }}>
                {Math.round(((currentProduct.originalPrice - currentProduct.price) / currentProduct.originalPrice) * 100)}% OFF
              </Text>
            </View>
          )}
          {!!productImages.length && (
            <View style={{ position: 'absolute', right: normalize(12), bottom: normalize(12), backgroundColor: 'rgba(0,0,0,0.62)', borderRadius: normalize(14), paddingHorizontal: normalize(10), paddingVertical: normalize(5), flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="expand" size={normalize(11)} color={COLOR.WHITE} />
              <Text style={{ color: COLOR.WHITE, fontSize: normalize(11), marginLeft: normalize(6) }}>Lihat foto</Text>
            </View>
          )}
        </TouchableOpacity>

        {productImages.length > 1 && (
          <>
            <Text style={{ fontSize: normalize(12), color: COLOR.GRAY, marginTop: normalize(10), marginBottom: normalize(8) }}>
              Geser foto untuk melihat lainnya · {selectedImageIndex + 1}/{productImages.length}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: normalize(10) }}>
              {productImages.map((image, index) => (
                <TouchableOpacity
                  key={`${image}-thumbnail-${index}`}
                  onPress={() => selectImage(index)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Lihat foto ${index + 1}`}
                  style={{ width: normalize(62), height: normalize(62), borderRadius: normalize(10), overflow: 'hidden', borderWidth: index === selectedImageIndex ? 2 : 1, borderColor: index === selectedImageIndex ? COLOR.PRIMARY : '#E5E7EB', backgroundColor: COLOR.WHITE }}
                >
                  <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}
      </View>

      <Modal visible={isImageViewerOpen} transparent animationType="fade" onRequestClose={() => setIsImageViewerOpen(false)}>
        <StatusBar backgroundColor="#000000" barStyle="light-content" />
        <View style={{ flex: 1, backgroundColor: '#000000' }}>
          <View style={{ position: 'absolute', top: normalize(48), left: normalize(20), right: normalize(20), zIndex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: COLOR.WHITE, fontSize: normalize(14), fontWeight: '600' }}>{selectedImageIndex + 1} / {productImages.length}</Text>
            <TouchableOpacity onPress={() => setIsImageViewerOpen(false)} style={{ width: normalize(40), height: normalize(40), borderRadius: normalize(20), backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel="Tutup foto">
              <Icon name="times" size={normalize(18)} color={COLOR.WHITE} />
            </TouchableOpacity>
          </View>
          <FlatList
            ref={viewerPagerRef}
            data={productImages}
            horizontal
            pagingEnabled
            initialScrollIndex={selectedImageIndex}
            getItemLayout={(_, index) => ({ length: SCREEN_WIDTH, offset: SCREEN_WIDTH * index, index })}
            showsHorizontalScrollIndicator={false}
            keyExtractor={(image, index) => `viewer-${image}-${index}`}
            onMomentumScrollEnd={event => setSelectedImageIndex(Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH))}
            renderItem={({ item }) => (
              <View style={{ width: SCREEN_WIDTH, flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Image source={{ uri: item }} style={{ width: SCREEN_WIDTH, height: '78%' }} resizeMode="contain" />
              </View>
            )}
          />
        </View>
      </Modal>

      {/* Product Info */}
      <View style={{ paddingHorizontal: normalize(20) }}>
        {/* Title and Price */}
        <View style={{ marginBottom: normalize(15) }}>
          <Text
            style={{
              fontSize: normalize(20),
              fontWeight: 'bold',
              color: COLOR.PRIMARY,
              marginBottom: normalize(8),
            }}
          >
            {currentProduct.name}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: normalize(10) }}>
            <Text
              style={{
                fontSize: normalize(20),
                fontWeight: 'bold',
                color: COLOR.PRIMARY,
                marginRight: normalize(10),
              }}
            >
              {formatPrice(currentProduct.price)}
            </Text>
            {currentProduct.originalPrice && (
              <Text
                style={{
                  fontSize: normalize(14),
                  color: COLOR.GRAY,
                  textDecorationLine: 'line-through',
                }}
              >
                {formatPrice(currentProduct.originalPrice)}
              </Text>
            )}
          </View>

          {/* Rating and Sold */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: normalize(10) }}>
            <View style={{ flexDirection: 'row', marginRight: normalize(15) }}>
              {renderStars(currentProduct.rating)}
              <Text
                style={{
                  fontSize: normalize(12),
                  color: COLOR.GRAY,
                  marginLeft: normalize(5),
                }}
              >
                {currentProduct.rating} ({currentProduct.sold} terjual)
              </Text>
            </View>
          </View>

          {/* Stock Info */}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="box" size={normalize(14)} color={COLOR.SUCCESS} solid />
            <Text
              style={{
                fontSize: normalize(12),
                color: COLOR.SUCCESS,
                marginLeft: normalize(5),
              }}
            >
              Stok tersedia ({currentProduct.stock} unit)
            </Text>
          </View>
        </View>

        {/* Product Options */}
        {currentProduct.category === 'Fashion' && (
          <View style={{ marginBottom: normalize(20) }}>
            {/* Size Selection */}
            <Text
              style={{
                fontSize: normalize(16),
                fontWeight: 'bold',
                color: COLOR.PRIMARY,
                marginBottom: normalize(10),
              }}
            >
              Pilih Ukuran:
            </Text>
            <View style={{ flexDirection: 'row', marginBottom: normalize(15) }}>
              {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                <TouchableOpacity
                  key={size}
                  style={{
                    width: normalize(40),
                    height: normalize(40),
                    borderRadius: normalize(20),
                    borderWidth: 2,
                    borderColor: selectedSize === size ? COLOR.PRIMARY : COLOR.GRAY,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: normalize(10),
                    backgroundColor: selectedSize === size ? COLOR.PRIMARY : 'transparent',
                  }}
                  onPress={() => setSelectedSize(size)}
                >
                  <Text
                    style={{
                      fontSize: normalize(14),
                      fontWeight: 'bold',
                      color: selectedSize === size ? COLOR.SECONDARY : COLOR.GRAY,
                    }}
                  >
                    {size}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Color Selection */}
            <Text
              style={{
                fontSize: normalize(16),
                fontWeight: 'bold',
                color: COLOR.PRIMARY,
                marginBottom: normalize(10),
              }}
            >
              Pilih Warna:
            </Text>
            <View style={{ flexDirection: 'row' }}>
              {['#000000', '#FFFFFF', '#FF0000', '#0000FF', '#00FF00'].map((color, index) => (
                <TouchableOpacity
                  key={index}
                  style={{
                    width: normalize(40),
                    height: normalize(40),
                    borderRadius: normalize(20),
                    backgroundColor: color,
                    marginRight: normalize(10),
                    borderWidth: selectedColor === color ? 3 : 2,
                    borderColor: selectedColor === color ? COLOR.PRIMARY : COLOR.GRAY,
                  }}
                  onPress={() => setSelectedColor(color)}
                />
              ))}
            </View>
          </View>
        )}

        {/* Quantity Selector */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: normalize(20),
            padding: normalize(15),
            backgroundColor: COLOR.WHITE,
            borderRadius: normalize(10),
          }}
        >
          <Text
            style={{
              fontSize: normalize(16),
              fontWeight: 'bold',
              color: COLOR.PRIMARY,
            }}
          >
            Jumlah:
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity
              style={{
                width: normalize(35),
                height: normalize(35),
                borderRadius: normalize(17.5),
                backgroundColor: COLOR.PRIMARY,
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onPress={() => setQuantity(Math.max(1, quantity - 1))}
            >
              <Icon name="minus" size={normalize(14)} color={COLOR.SECONDARY} solid />
            </TouchableOpacity>
            <TextInput
              style={{
                width: normalize(50),
                height: normalize(35),
                textAlign: 'center',
                fontSize: normalize(16),
                fontWeight: 'bold',
                color: COLOR.PRIMARY,
                marginHorizontal: normalize(15),
                borderWidth: 1,
                borderColor: COLOR.GRAY,
                borderRadius: normalize(5),
              }}
              value={quantity.toString()}
              onChangeText={(text) => {
                const num = parseInt(text) || 1;
                setQuantity(Math.min(currentProduct.stock || 99, Math.max(1, num)));
              }}
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={{
                width: normalize(35),
                height: normalize(35),
                borderRadius: normalize(17.5),
                backgroundColor: COLOR.PRIMARY,
                justifyContent: 'center',
                alignItems: 'center',
              }}
              onPress={() => setQuantity(Math.min(currentProduct.stock || 99, quantity + 1))}
            >
              <Icon name="plus" size={normalize(14)} color={COLOR.SECONDARY} solid />
            </TouchableOpacity>
          </View>
        </View>

        {/* Action Buttons */}
        <View
          style={{
            flexDirection: 'row',
            marginBottom: normalize(30),
            gap: normalize(10),
          }}
        >
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: COLOR.WHITE,
              borderWidth: 2,
              borderColor: COLOR.PRIMARY,
              borderRadius: normalize(10),
              paddingVertical: normalize(15),
              paddingHorizontal: normalize(10),
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            }}
            onPress={handleAddToCart}
            disabled={!isCartReady}
          >
            <Icon name="shopping-cart" size={normalize(16)} color={COLOR.PRIMARY} solid />
            <Text
              style={{
                fontSize: normalize(14),
                fontWeight: 'bold',
                color: COLOR.PRIMARY,
                marginLeft: normalize(8),
              }}
            >
              Keranjang
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: COLOR.PRIMARY,
              borderRadius: normalize(10),
              paddingVertical: normalize(15),
              paddingHorizontal: normalize(10),
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={handleBuyNow}
          >
            <Text
              style={{
                fontSize: normalize(14),
                fontWeight: 'bold',
                color: COLOR.SECONDARY,
              }}
            >
              Beli Sekarang
            </Text>
          </TouchableOpacity>
        </View>

        {/* Product Description */}
        <View
          style={{
            backgroundColor: COLOR.WHITE,
            borderRadius: normalize(15),
            padding: normalize(20),
            marginBottom: normalize(20),
          }}
        >
          <Text
            style={{
              fontSize: normalize(16),
              fontWeight: 'bold',
              color: COLOR.PRIMARY,
              marginBottom: normalize(10),
            }}
          >
            Deskripsi Produk
          </Text>
          <Text
            style={{
              fontSize: normalize(14),
              color: COLOR.DARK_GRAY,
              lineHeight: normalize(22),
              textAlign: 'justify',
            }}
          >
            {currentProduct.description}
          </Text>
        </View>
      </View>

      {/* Bottom Spacing */}
      <View style={{ height: normalize(50) }} />
    </ScrollView>
  );
}

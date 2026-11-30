import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';

export interface CartItem {
  id: number;
  productId: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
  stock: number;
}

interface CartContextValue {
  cartItems: CartItem[];
  isCartReady: boolean;
  addItem: (item: Pick<CartItem, 'productId' | 'quantity'>) => Promise<void>;
  updateQuantity: (productId: number, quantity: number) => Promise<void>;
  removeItem: (productId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const normalizeCartItems = (items: any[]): CartItem[] =>
  items.map((item) => ({
    id: Number(item.productId ?? item.id),
    productId: Number(item.productId ?? item.id),
    name: String(item.name || 'Produk'),
    price: Number(item.price) || 0,
    image: item.image || 'https://via.placeholder.com/200x200/F3F4F6/999999?text=No+Image',
    quantity: Number(item.quantity) || 1,
    stock: Number(item.stock) || 0,
  }));

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartReady, setIsCartReady] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setCartItems([]);
      setIsCartReady(true);
      return;
    }

    const response = await api.get('/cart');
    setCartItems(normalizeCartItems(response.data?.items || []));
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    let isCurrent = true;
    setIsCartReady(false);

    if (!isAuthenticated || !user?.id) {
      setCartItems([]);
      setIsCartReady(true);
      return () => {
        isCurrent = false;
      };
    }

    api.get('/cart')
      .then((response) => {
        if (isCurrent) setCartItems(normalizeCartItems(response.data?.items || []));
      })
      .catch((error) => {
        console.error('Gagal memuat keranjang:', error);
        if (isCurrent) setCartItems([]);
      })
      .finally(() => {
        if (isCurrent) setIsCartReady(true);
      });

    return () => {
      isCurrent = false;
    };
  }, [isAuthenticated, user?.id]);

  const requireLogin = useCallback(() => {
    if (!isAuthenticated) throw new Error('Silakan login untuk menggunakan keranjang.');
  }, [isAuthenticated]);

  const addItem = useCallback(async ({ productId, quantity }: Pick<CartItem, 'productId' | 'quantity'>) => {
    requireLogin();
    const response = await api.post('/cart', { productId, quantity });
    setCartItems(normalizeCartItems(response.data?.items || []));
  }, [requireLogin]);

  const updateQuantity = useCallback(async (productId: number, quantity: number) => {
    requireLogin();
    const response = await api.patch(`/cart/${productId}`, { quantity });
    setCartItems(normalizeCartItems(response.data?.items || []));
  }, [requireLogin]);

  const removeItem = useCallback(async (productId: number) => {
    requireLogin();
    const response = await api.delete(`/cart/${productId}`);
    setCartItems(normalizeCartItems(response.data?.items || []));
  }, [requireLogin]);

  const clearCart = useCallback(async () => {
    requireLogin();
    await api.delete('/cart');
    setCartItems([]);
  }, [requireLogin]);

  const value = useMemo(
    () => ({ cartItems, isCartReady, addItem, updateQuantity, removeItem, clearCart, refreshCart }),
    [cartItems, isCartReady, addItem, updateQuantity, removeItem, clearCart, refreshCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart harus digunakan di dalam CartProvider');
  return context;
};

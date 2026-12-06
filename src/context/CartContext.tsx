import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartItem, Product, FulfillmentType } from '../types';

export interface DeliveryDetails { recipientName: string; recipientPhone: string; lga: string; fullAddress: string; instructions: string; }
const EMPTY_DELIVERY_DETAILS: DeliveryDetails = { recipientName: '', recipientPhone: '', lga: '', fullAddress: '', instructions: '' };

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number, color?: string, storage?: string) => { success: boolean; message?: string };
  removeFromCart: (productId: string, color?: string, storage?: string) => void;
  updateQuantity: (productId: string, quantity: number, color?: string, storage?: string) => void;
  clearCart: () => void;
  subtotal: number;
  totalItems: number;
  fulfillmentType: FulfillmentType;
  setFulfillmentType: (type: FulfillmentType) => void;
  selectedState: string;
  setSelectedState: (state: string) => void;
  deliveryDetails: DeliveryDetails;
  setDeliveryDetails: (details: DeliveryDetails) => void;
  deliveryFee: number;
  totalPrice: number;
}

const STORAGE_KEY = 'neotech_cart_v1';
const DELIVERY_DETAILS_KEY = 'neotech_delivery_details_v1';

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [selectedState, setSelectedState] = useState<string>('');
  const [deliveryDetails, setDeliveryDetails] = useState<DeliveryDetails>(() => {
    try { const saved = localStorage.getItem(DELIVERY_DETAILS_KEY); return saved ? { ...EMPTY_DELIVERY_DETAILS, ...JSON.parse(saved) } : EMPTY_DELIVERY_DETAILS; }
    catch { return EMPTY_DELIVERY_DETAILS; }
  });

  // Save cart changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save cart:', e);
    }
  }, [items]);

  useEffect(() => {
    try { localStorage.setItem(DELIVERY_DETAILS_KEY, JSON.stringify(deliveryDetails)); } catch (e) { console.error('Failed to save delivery details:', e); }
  }, [deliveryDetails]);

  const addToCart = (product: Product, quantity = 1, color?: string, storage?: string) => {
    const selectedColor = color || product.colors[0] || 'Default';
    const selectedStorage = storage || product.storageOptions[0] || 'Standard';

    // Check stock limit
    const existingIndex = items.findIndex(
      i => i.productId === product.id && i.selectedColor === selectedColor && i.selectedStorage === selectedStorage
    );

    const currentQty = existingIndex >= 0 ? items[existingIndex].quantity : 0;
    const requestedQty = currentQty + quantity;

    if (requestedQty > product.stock) {
      return {
        success: false,
        message: `Only ${product.stock} units in stock. You already have ${currentQty} in cart.`,
      };
    }

    setItems(prev => {
      if (existingIndex >= 0) {
        const copy = [...prev];
        copy[existingIndex] = {
          ...copy[existingIndex],
          quantity: requestedQty,
        };
        return copy;
      }
      return [
        ...prev,
        {
          productId: product.id,
          product,
          quantity,
          selectedColor,
          selectedStorage,
        },
      ];
    });

    return { success: true };
  };

  const removeFromCart = (productId: string, color?: string, storage?: string) => {
    setItems(prev => prev.filter(item => {
      if (item.productId !== productId) return true;
      if (color && item.selectedColor !== color) return true;
      if (storage && item.selectedStorage !== storage) return true;
      return false;
    }));
  };

  const updateQuantity = (productId: string, quantity: number, color?: string, storage?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, color, storage);
      return;
    }

    setItems(prev => prev.map(item => {
      const match = item.productId === productId &&
        (!color || item.selectedColor === color) &&
        (!storage || item.selectedStorage === storage);

      if (match) {
        const safeQty = Math.min(quantity, item.product.stock || 1);
        return { ...item, quantity: safeQty };
      }
      return item;
    }));
  };

  const clearCart = () => setItems([]);

  const subtotal = items.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  // Delivery calculation based on Nigerian states
  const getDeliveryFee = () => {
    if (fulfillmentType === 'pickup' || items.length === 0 || !selectedState) return 0;
    const fees: Record<string, number> = {
      Lagos: 2500,
      'Federal Capital Territory': 4500,
      Ogun: 3500,
      Oyo: 4000,
      Rivers: 5000,
      Delta: 5000,
      Edo: 5000,
      Bayelsa: 5500,
      'Akwa Ibom': 5500,
      'Cross River': 5500,
      Abia: 5500,
      Anambra: 5500,
      Imo: 5500,
      Enugu: 5500,
      Ebonyi: 6000,
      Ondo: 5000,
      Ekiti: 5000,
      Osun: 5000,
      Kwara: 6000,
      Kogi: 6000,
      Benue: 6500,
      Plateau: 6500,
      Nasarawa: 6000,
      Niger: 6500,
      Kaduna: 7000,
      Kano: 7500,
      Katsina: 8000,
      Jigawa: 8000,
      Bauchi: 7500,
      Gombe: 8000,
      Adamawa: 8500,
      Taraba: 8500,
      Borno: 9000,
      Yobe: 9000,
      Sokoto: 8500,
      Kebbi: 8500,
      Zamfara: 8500,
    };
    return fees[selectedState] ?? 7000;
  };

  const deliveryFee = getDeliveryFee();
  const totalPrice = subtotal + deliveryFee;

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        subtotal,
        totalItems,
        fulfillmentType,
        setFulfillmentType,
        selectedState,
        setSelectedState,
        deliveryDetails,
        setDeliveryDetails,
        deliveryFee,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};

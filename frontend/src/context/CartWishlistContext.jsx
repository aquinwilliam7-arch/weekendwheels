
import { createContext, useContext, useEffect, useState } from "react";

const CartWishlistContext = createContext();

function readStoredList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartWishlistProvider({ children }) {
  const [cart, setCart] = useState(() => readStoredList("ww_cart"));
  const [wishlist, setWishlist] = useState(() => readStoredList("ww_wishlist"));

  useEffect(() => {
    try {
      localStorage.setItem("ww_cart", JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem("ww_wishlist", JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  // ADD TO CART
  const addToCart = (bike) => {
    setCart((previousCart) => {
      const alreadyAdded = previousCart.some(
        (item) => item._id === bike._id
      );

      if (alreadyAdded) {
        return previousCart;
      }

      return [...previousCart, bike];
    });
  };

  // REMOVE FROM CART
  const removeFromCart = (bikeId) => {
    setCart((previousCart) =>
      previousCart.filter((item) => item._id !== bikeId)
    );
  };

  // CLEAR CART
  const clearCart = () => {
    setCart([]);
  };

  // ADD OR REMOVE FROM WISHLIST
  const toggleWishlist = (bike) => {
    setWishlist((previousWishlist) => {
      const alreadyAdded = previousWishlist.some(
        (item) => item._id === bike._id
      );

      if (alreadyAdded) {
        return previousWishlist.filter(
          (item) => item._id !== bike._id
        );
      }

      return [...previousWishlist, bike];
    });
  };

  return (
    <CartWishlistContext.Provider
      value={{
        cart,
        wishlist,
        addToCart,
        removeFromCart,
        clearCart,
        toggleWishlist,
      }}
    >
      {children}
    </CartWishlistContext.Provider>
  );
}

export function useCartWishlist() {
  return useContext(CartWishlistContext);
}

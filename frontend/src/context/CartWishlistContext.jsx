
import { createContext, useContext, useState } from "react";

const CartWishlistContext = createContext();

export function CartWishlistProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);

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

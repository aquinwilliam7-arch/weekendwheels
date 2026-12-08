
import Navbar from "../home/navbar";
import VehicleCard from "../home/vehicleCard";
import { useCartWishlist } from "../context/CartWishlistContext";
import "./wishlist.css";

export default function Wishlist() {
  const {
    cart,
    wishlist,
    addToCart,
    toggleWishlist,
  } = useCartWishlist();

  const handleAddToCart = (bike) => {
    const alreadyAdded = cart.some(
      (item) => item._id === bike._id
    );

    if (alreadyAdded) {
      alert("This bike is already in your cart!");
      return;
    }

    addToCart(bike);
    alert(`${bike.name} added to cart!`);
  };

  return (
    <>
      <Navbar />

      <section className="wishlist-page">

        <div className="wishlist-heading">
          <p>✦ YOUR FAVOURITES</p>
          <h1>MY WISHLIST.</h1>
          <span>
            Your favourite rides, all in one place.
          </span>
        </div>

        <div className="wishlist-content">

          <div className="wishlist-title">
            <div>
              <h2>Saved Bikes</h2>
              <p>
                {wishlist.length} bikes saved
              </p>
            </div>
          </div>

          {wishlist.length === 0 ? (
            <div className="wishlist-empty">
              <div className="wishlist-empty-icon">♡</div>
              <h2>Your wishlist is empty!</h2>
              <p>
                Explore our collection and save your
                favourite bikes here.
              </p>

              <a href="/bikes" className="wishlist-explore-btn">
                Explore Bikes
              </a>
            </div>
          ) : (
            <div className="wishlist-grid">
              {wishlist.map((bike) => (
                <div
                  className="wishlist-card-wrapper"
                  key={bike._id}
                >
                  <button
                    className="wishlist-remove-btn"
                    onClick={() => toggleWishlist(bike)}
                    aria-label="Remove from wishlist"
                  >
                    ♥
                  </button>

                  <VehicleCard
                    {...bike}
                    onAddToCart={() =>
                      handleAddToCart(bike)
                    }
                  />
                </div>
              ))}
            </div>
          )}

        </div>
      </section>
    </>
  );
}

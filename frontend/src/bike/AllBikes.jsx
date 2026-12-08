
import { useEffect, useState } from "react";
import VehicleCard from "../home/vehicleCard";
import Navbar from "../home/navbar";
import { useCartWishlist } from "../context/CartWishlistContext";
import "./allBikes.css";

export default function AllBikes() {
  const [bikes, setBikes] = useState([]);
  const [category, setCategory] = useState("All");
  const [minPrice, setMinPrice] = useState(650);
  const [maxPrice, setMaxPrice] = useState(2450);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // SHARED CART AND WISHLIST
  const {
    cart,
    wishlist,
    addToCart,
    toggleWishlist,
  } = useCartWishlist();

  // FETCH ALL BIKES
  useEffect(() => {
    const fetchBikes = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/bikes"
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch bikes"
          );
        }

        setBikes(data.bikes || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchBikes();
  }, []);

  // FILTER BIKES
  const filteredBikes = bikes.filter((bike) => {
    const matchesCategory =
      category === "All" || bike.category === category;

    const matchesPrice =
      bike.price >= minPrice &&
      bike.price <= maxPrice;

    return matchesCategory && matchesPrice;
  });

  // ADD TO CART
  const handleAddToCart = (selectedBike) => {
    const alreadyAdded = cart.some(
      (item) => item._id === selectedBike._id
    );

    if (alreadyAdded) {
      alert("This bike is already in your cart!");
      return;
    }

    addToCart(selectedBike);
    alert(`${selectedBike.name} added to cart!`);
  };

  // ADD OR REMOVE FROM WISHLIST
  const handleWishlist = (selectedBike) => {
    toggleWishlist(selectedBike);
  };

  // CLEAR FILTERS
  const clearFilters = () => {
    setCategory("All");
    setMinPrice(650);
    setMaxPrice(2450);
  };

  return (
    <>
      <Navbar />

      <section className="all-bikes-page">

        {/* PAGE HEADING */}
        <div className="all-bikes-heading">
          <p>✦ EXPLORE OUR COLLECTION</p>

          <h1>FIND YOUR PERFECT RIDE.</h1>

          <span>
            Choose your bike and make your weekend memorable.
          </span>
        </div>

        {/* MAIN CONTENT */}
        <div className="all-bikes-layout">

          {/* FILTER SIDEBAR */}
          <aside className="bike-filters">

            <div className="filter-heading">
              <h2>FILTERS</h2>

              <button onClick={clearFilters}>
                Clear All
              </button>
            </div>

            {/* CATEGORY FILTER */}
            <div className="filter-group">
              <h3>Categories</h3>

              {[
                "All",
                "Scooter",
                "Electric",
                "Adventure",
                "Cruiser",
                "Sports",
              ].map((item) => (
                <button
                  key={item}
                  className={
                    category === item ? "selected" : ""
                  }
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            {/* PRICE FILTER */}
            <div className="filter-group price-filter">
              <h3>Price Range</h3>

              <p className="price-display">
                ₹{minPrice.toLocaleString("en-IN")}
                {" - "}
                ₹{maxPrice.toLocaleString("en-IN")}
                <span> / day</span>
              </p>

              <label>Minimum Price</label>

              <input
                type="range"
                min="650"
                max="2450"
                step="50"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(
                    Math.min(
                      Number(e.target.value),
                      maxPrice
                    )
                  );
                }}
              />

              <label>Maximum Price</label>

              <input
                type="range"
                min="650"
                max="2450"
                step="50"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(
                    Math.max(
                      Number(e.target.value),
                      minPrice
                    )
                  );
                }}
              />

              <div className="price-limits">
                <span>₹650</span>
                <span>₹2,450</span>
              </div>
            </div>
          </aside>

          {/* BIKE RESULTS */}
          <main className="all-bikes-results">

            <div className="results-heading">
              <div>
                <h2>Explore Our Bikes</h2>

                <p>
                  Find the perfect ride for your next adventure.
                </p>
              </div>
            </div>

            {/* LOADING */}
            {loading && (
              <p className="bike-message">
                Loading bikes...
              </p>
            )}

            {/* ERROR */}
            {error && (
              <p className="bike-error">
                {error}
              </p>
            )}

            {/* EMPTY RESULTS */}
            {!loading &&
              !error &&
              filteredBikes.length === 0 && (
                <p className="bike-message">
                  No bikes found. Try changing your filters.
                </p>
              )}

            {/* BIKE GRID */}
            {!loading && !error && (
              <div className="all-bikes-grid">

                {filteredBikes.map((bike) => {
                  const isWishlisted = wishlist.some(
                    (item) => item._id === bike._id
                  );

                  return (
                    <div
                      className="all-bike-card-wrapper"
                      key={bike._id}
                    >

                      {/* WISHLIST BUTTON */}
                      <button
                        className={`bike-wishlist-btn ${
                          isWishlisted ? "wishlisted" : ""
                        }`}
                        onClick={() => handleWishlist(bike)}
                        aria-label={
                          isWishlisted
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                        }
                      >
                        {isWishlisted ? "♥" : "♡"}
                      </button>

                      {/* BIKE CARD */}
                      <VehicleCard
                        {...bike}
                        onAddToCart={() =>
                          handleAddToCart(bike)
                        }
                      />

                    </div>
                  );
                })}

              </div>
            )}
          </main>
        </div>
      </section>
    </>
  );
}

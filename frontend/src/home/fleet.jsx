
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import VehicleCard from "./vehicleCard";
import { useCartWishlist } from "../context/CartWishlistContext";
import "../style/home/fleet.css";

export default function Fleet() {
  const [bikes, setBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { cart, addToCart } = useCartWishlist();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchFeaturedBikes = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/bikes?featured=true"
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

    fetchFeaturedBikes();
  }, []);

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
    <section className="ww-fleet">

      {/* Keep your existing section heading and design */}

      <div className="ww-fleet-grid">
        {loading && <p>Loading bikes...</p>}

        {error && <p>{error}</p>}

        {!loading &&
          !error &&
          bikes.map((bike) => (
            <VehicleCard
              key={bike._id}
              {...bike}
              onAddToCart={() => handleAddToCart(bike)}
            />
          ))}
      </div>

      <button
        className="ww-view-all"
        onClick={() => navigate("/bikes")}
      >
        View all rides ↗
      </button>

    </section>
  );
}


import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import VehicleCard from "./vehicleCard";
import { useCartWishlist } from "../context/CartWishlistContext";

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
    if (bike.isAvailable === false) {
      toast.warning(`${bike.name} is currently unavailable.`);
      return;
    }

    const alreadyAdded = cart.some(
      (item) => item._id === bike._id
    );

    if (alreadyAdded) {
      toast.warning("This bike is already in your cart!");
      return;
    }

    addToCart(bike);
    toast.success(`${bike.name} added to cart!`);
  };

  return (
    <section className="w-full px-[7%] pt-[55px] pb-[45px] max-[750px]:px-[5%] max-[750px]:py-10 bg-[#f7f7f5]">

      {/* Keep your existing section heading and design */}

      <div className="grid grid-cols-3 max-[750px]:grid-cols-1 gap-5">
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
        className="bg-white border border-[#eeeeee] px-[17px] py-3 text-[10px] cursor-pointer mt-5"
        onClick={() => navigate("/bikes")}
      >
        View all rides ↗
      </button>

    </section>
  );
}

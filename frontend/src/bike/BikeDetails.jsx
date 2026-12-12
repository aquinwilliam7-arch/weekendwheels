import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Navbar from "../home/navbar";
import Footer from "../home/footer";
import VehicleCard from "../home/vehicleCard";
import { useCartWishlist } from "../context/CartWishlistContext";
import { API_BASE_URL, parseJsonResponse } from "../admin/adminApi";

const PICKUP_LOCATIONS = ["Ernakulam", "Kakkanad", "Aluva", "Fort Kochi"];

function formatLocalDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function BikeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { cart, wishlist, addToCart, toggleWishlist } = useCartWishlist();

  const [bike, setBike] = useState(null);
  const [relatedBikes, setRelatedBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [pickupLocation, setPickupLocation] = useState("Ernakulam");
  const [pickupDate, setPickupDate] = useState(() => formatLocalDate(0));
  const [returnDate, setReturnDate] = useState(() => formatLocalDate(1));

  useEffect(() => {
    let ignore = false;

    const fetchBikeDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_BASE_URL}/bikes/${id}`);
        const data = await parseJsonResponse(response);

        if (!response.ok || !data.bike) {
          throw new Error(data.message || "Bike not found.");
        }

        if (ignore) return;
        setBike(data.bike);

        // Fetch related bikes in the same category
        const relRes = await fetch(
          `${API_BASE_URL}/bikes?category=${encodeURIComponent(
            data.bike.category
          )}`
        );
        const relData = await parseJsonResponse(relRes);

        if (!ignore && relRes.ok && Array.isArray(relData.bikes)) {
          setRelatedBikes(
            relData.bikes.filter((item) => item._id !== data.bike._id).slice(0, 3)
          );
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Unable to load bike details.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchBikeDetails();
    window.scrollTo({ top: 0, behavior: "smooth" });

    return () => {
      ignore = true;
    };
  }, [id]);

  const today = formatLocalDate(0);
  const start = new Date(`${pickupDate}T00:00:00`);
  const end = new Date(`${returnDate}T00:00:00`);
  const hasValidDates =
    pickupDate &&
    returnDate &&
    !Number.isNaN(start.getTime()) &&
    !Number.isNaN(end.getTime()) &&
    end > start;

  const rentalDays = hasValidDates
    ? Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)))
    : 1;

  const rentalSubtotal = bike ? bike.price * rentalDays : 0;
  const gst = Math.round(rentalSubtotal * 0.18);
  const estimatedTotal = rentalSubtotal + gst;

  const isInCart = bike ? cart.some((item) => item._id === bike._id) : false;
  const isWishlisted = bike
    ? wishlist.some((item) => item._id === bike._id)
    : false;

  const handleAddToCart = (targetBike = bike) => {
    if (!targetBike) return;

    if (targetBike.isAvailable === false) {
      toast.warning(`${targetBike.name} is currently unavailable.`);
      return;
    }

    const alreadyAdded = cart.some((item) => item._id === targetBike._id);
    if (alreadyAdded) {
      toast.warning("This bike is already in your cart!");
      return;
    }

    addToCart(targetBike);
    toast.success(`${targetBike.name} added to cart!`);
  };

  const handleWishlist = () => {
    if (!bike) return;
    toggleWishlist(bike);
    if (isWishlisted) {
      toast.info(`${bike.name} removed from wishlist.`);
    } else {
      toast.success(`${bike.name} added to wishlist!`);
    }
  };

  const handleBookNow = () => {
    if (!bike) return;

    if (bike.isAvailable === false) {
      toast.warning(`${bike.name} is currently unavailable for booking.`);
      return;
    }

    if (!hasValidDates) {
      toast.warning("Please choose a return date after the pickup date.");
      return;
    }

    navigate("/booking", {
      state: {
        cart: [bike],
        pickupDate,
        returnDate,
        pickupLocation,
      },
    });
  };

  const specs = bike?.type
    ? bike.type
        .split("/")
        .map((part) => part.trim())
        .filter(Boolean)
    : [];

  return (
    <>
      <Navbar />

      <section className="min-h-screen px-[5%] py-8 max-[600px]:px-[4%] bg-[#f8f8f8] font-inter text-[#172033]">
        <div className="max-w-[1200px] mx-auto">
          {/* Breadcrumb */}
          <div className="text-[11px] font-semibold text-[#777] mb-6">
            <Link to="/home" className="text-[#777] no-underline hover:text-[#ff571b]">
              HOME
            </Link>{" "}
            /{" "}
            <Link to="/bikes" className="text-[#777] no-underline hover:text-[#ff571b]">
              ALL BIKES
            </Link>{" "}
            /{" "}
            <strong className="text-[#222] uppercase">
              {bike?.name || "BIKE DETAILS"}
            </strong>
          </div>

          {loading ? (
            <div className="bg-white border border-[#eeeeee] rounded-xl p-12 text-center text-sm text-[#777]">
              Loading vehicle details...
            </div>
          ) : error || !bike ? (
            <div className="bg-white border border-[#eeeeee] rounded-xl p-12 text-center">
              <h2 className="text-xl font-black text-[#222] mb-2">
                Vehicle Not Found
              </h2>
              <p className="text-sm text-[#777] mb-6">
                {error || "The requested vehicle could not be found."}
              </p>
              <Link
                to="/bikes"
                className="inline-block px-6 py-3 bg-[#ff571b] text-white text-xs font-extrabold rounded-md no-underline hover:bg-[#e84912]"
              >
                ← BACK TO ALL BIKES
              </Link>
            </div>
          ) : (
            <>
              {/* Main Details Grid */}
              <div className="grid grid-cols-[1.15fr_1fr] max-[900px]:grid-cols-1 gap-8 items-start">
                {/* Left Column: Image & Highlights */}
                <div className="space-y-5">
                  <div className="relative bg-white border border-[#eeeeee] rounded-xl overflow-hidden shadow-[0_4px_18px_rgba(0,0,0,0.04)]">
                    <div className="h-[420px] max-[600px]:h-[280px] bg-[#f4f4f5]">
                      <img
                        src={bike.image}
                        alt={bike.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                      <span className="bg-white/95 text-[#172033] px-3 py-1.5 rounded text-[10px] font-extrabold tracking-[0.8px] uppercase shadow-sm">
                        {bike.category}
                      </span>
                      {bike.featured && (
                        <span className="bg-[#ff571b] text-white px-3 py-1.5 rounded text-[10px] font-extrabold tracking-[0.8px] uppercase shadow-sm">
                          FEATURED RIDE
                        </span>
                      )}
                    </div>

                    <span
                      className={`absolute top-4 right-4 px-3 py-1.5 rounded text-[10px] font-extrabold tracking-[0.6px] shadow-sm ${
                        bike.isAvailable !== false
                          ? "bg-[#e9f8ef] text-[#18864b]"
                          : "bg-[#fdecec] text-[#b42318]"
                      }`}
                    >
                      {bike.isAvailable !== false ? "● AVAILABLE" : "● UNAVAILABLE"}
                    </span>
                  </div>

                  {/* Vehicle Highlights */}
                  <div className="bg-white border border-[#eeeeee] rounded-xl p-6">
                    <h3 className="text-xs font-black tracking-[1px] text-[#222] uppercase mt-0 mb-4">
                      RENTAL ESSENTIALS INCLUDED
                    </h3>
                    <div className="grid grid-cols-2 max-[500px]:grid-cols-1 gap-4 text-xs">
                      <div className="bg-[#f8f9fa] p-3.5 rounded-lg">
                        <strong className="block text-[#172033] mb-1">
                          ✓ Sanitised Helmet
                        </strong>
                        <span className="text-[#666]">
                          Complimentary ISI-certified rider helmet on pickup.
                        </span>
                      </div>
                      <div className="bg-[#f8f9fa] p-3.5 rounded-lg">
                        <strong className="block text-[#172033] mb-1">
                          ✓ 24/7 Roadside Assist
                        </strong>
                        <span className="text-[#666]">
                          Full backup support throughout your weekend trip.
                        </span>
                      </div>
                      <div className="bg-[#f8f9fa] p-3.5 rounded-lg">
                        <strong className="block text-[#172033] mb-1">
                          ✓ Ride-Ready Inspection
                        </strong>
                        <span className="text-[#666]">
                          Brakes, tyres & fluids checked before handover.
                        </span>
                      </div>
                      <div className="bg-[#f8f9fa] p-3.5 rounded-lg">
                        <strong className="block text-[#172033] mb-1">
                          ✓ Transparent Pricing
                        </strong>
                        <span className="text-[#666]">
                          No hidden charges — clear GST & promo breakdown.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Full Specs & Booking Box */}
                <div className="bg-white border border-[#eeeeee] rounded-xl p-7 max-[600px]:p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <p className="text-[#ff571b] text-[10px] font-extrabold tracking-[1.5px] uppercase mt-0 mb-2">
                        ✦ {bike.category} COLLECTION
                      </p>
                      <h1 className="text-[28px] max-[600px]:text-[23px] font-black text-[#171717] leading-tight m-0">
                        {bike.name}
                      </h1>
                    </div>

                    <button
                      type="button"
                      onClick={handleWishlist}
                      aria-label={
                        isWishlisted ? "Remove from wishlist" : "Add to wishlist"
                      }
                      className={`shrink-0 w-10 h-10 rounded-full border border-[#e5e7eb] bg-white text-xl flex items-center justify-center cursor-pointer transition-colors hover:border-[#ff571b] ${
                        isWishlisted ? "text-[#ff571b]" : "text-[#444]"
                      }`}
                    >
                      {isWishlisted ? "♥" : "♡"}
                    </button>
                  </div>

                  <p className="text-xs font-semibold text-[#666] mb-4">
                    {bike.type}
                  </p>

                  {/* Price Banner */}
                  <div className="flex items-baseline gap-2 pb-5 mb-5 border-b border-[#eeeeee]">
                    <strong className="text-3xl font-black text-[#171717]">
                      ₹{(bike.price || 0).toLocaleString("en-IN")}
                    </strong>
                    <span className="text-xs font-semibold text-[#777]">
                      / day (excl. 18% GST)
                    </span>
                  </div>

                  {/* Description */}
                  <div className="mb-5">
                    <h2 className="text-[11px] font-extrabold tracking-[0.8px] text-[#888] uppercase mt-0 mb-2">
                      ABOUT THIS RIDE
                    </h2>
                    <p className="text-sm leading-relaxed text-[#444] m-0">
                      {bike.description ||
                        "Well-maintained two-wheeler inspected and ready for city commutes and weekend highway getaways."}
                    </p>
                  </div>

                  {/* Specifications */}
                  <div className="mb-6">
                    <h2 className="text-[11px] font-extrabold tracking-[0.8px] text-[#888] uppercase mt-0 mb-2.5">
                      SPECIFICATIONS
                    </h2>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="bg-[#f8f9fa] px-3 py-2.5 rounded">
                        <span className="block text-[9px] font-bold text-[#888] uppercase">
                          Category
                        </span>
                        <strong className="text-[#222]">{bike.category}</strong>
                      </div>
                      <div className="bg-[#f8f9fa] px-3 py-2.5 rounded">
                        <span className="block text-[9px] font-bold text-[#888] uppercase">
                          Availability
                        </span>
                        <strong
                          className={
                            bike.isAvailable !== false
                              ? "text-[#18864b]"
                              : "text-[#b42318]"
                          }
                        >
                          {bike.isAvailable !== false
                            ? "Ready to Ride"
                            : "Currently Booked"}
                        </strong>
                      </div>
                      {specs.map((spec, idx) => (
                        <div key={idx} className="bg-[#f8f9fa] px-3 py-2.5 rounded">
                          <span className="block text-[9px] font-bold text-[#888] uppercase">
                            Spec {idx + 1}
                          </span>
                          <strong className="text-[#222]">{spec}</strong>
                        </div>
                      ))}
                      <div className="bg-[#f8f9fa] px-3 py-2.5 rounded col-span-2">
                        <span className="block text-[9px] font-bold text-[#888] uppercase">
                          Vehicle ID
                        </span>
                        <strong className="text-[#555] text-[11px] break-all">
                          {bike._id}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Quick Trip Estimator */}
                  <div className="bg-[#f8f9fa] border border-[#e9ecef] rounded-lg p-4 mb-5">
                    <h3 className="text-[11px] font-extrabold tracking-[0.8px] text-[#222] uppercase mt-0 mb-3">
                      CONFIGURE YOUR TRIP
                    </h3>

                    <div className="grid grid-cols-3 max-[500px]:grid-cols-1 gap-2.5 mb-3.5">
                      <div>
                        <label className="block text-[9px] font-bold text-[#666] mb-1">
                          PICKUP HUB
                        </label>
                        <select
                          value={pickupLocation}
                          onChange={(e) => setPickupLocation(e.target.value)}
                          className="w-full p-2 border border-[#ddd] rounded text-xs bg-white outline-none focus:border-[#ff571b]"
                        >
                          {PICKUP_LOCATIONS.map((hub) => (
                            <option key={hub} value={hub}>
                              {hub}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold text-[#666] mb-1">
                          PICKUP DATE
                        </label>
                        <input
                          type="date"
                          min={today}
                          value={pickupDate}
                          onChange={(e) => {
                            const nextPickup = e.target.value;
                            setPickupDate(nextPickup);
                            if (returnDate <= nextPickup) {
                              const d = new Date(`${nextPickup}T00:00:00`);
                              d.setDate(d.getDate() + 1);
                              setReturnDate(d.toISOString().slice(0, 10));
                            }
                          }}
                          className="w-full p-2 border border-[#ddd] rounded text-xs bg-white outline-none focus:border-[#ff571b]"
                        />
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold text-[#666] mb-1">
                          RETURN DATE
                        </label>
                        <input
                          type="date"
                          min={pickupDate || today}
                          value={returnDate}
                          onChange={(e) => setReturnDate(e.target.value)}
                          className="w-full p-2 border border-[#ddd] rounded text-xs bg-white outline-none focus:border-[#ff571b]"
                        />
                      </div>
                    </div>

                    <div className="border-t border-[#e2e5e9] pt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between text-[#666]">
                        <span>
                          ₹{(bike.price || 0).toLocaleString("en-IN")} × {rentalDays}{" "}
                          day{rentalDays > 1 ? "s" : ""}
                        </span>
                        <strong className="text-[#222]">
                          ₹{rentalSubtotal.toLocaleString("en-IN")}
                        </strong>
                      </div>
                      <div className="flex justify-between text-[#666]">
                        <span>GST (18%)</span>
                        <strong className="text-[#222]">
                          ₹{gst.toLocaleString("en-IN")}
                        </strong>
                      </div>
                      <div className="flex justify-between text-sm font-black text-[#ff571b] pt-1">
                        <span>Estimated Total</span>
                        <span>₹{estimatedTotal.toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  </div>

                  {/* Primary Actions */}
                  <div className="grid grid-cols-2 max-[500px]:grid-cols-1 gap-3">
                    <button
                      type="button"
                      disabled={bike.isAvailable === false}
                      onClick={() => handleAddToCart(bike)}
                      className="h-12 bg-[#111111] text-white border-none rounded-md text-xs font-extrabold tracking-[0.5px] cursor-pointer hover:not-disabled:bg-[#2a2a2a] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isInCart ? "IN CART ✓" : "ADD TO CART +"}
                    </button>

                    <button
                      type="button"
                      disabled={bike.isAvailable === false}
                      onClick={handleBookNow}
                      className="h-12 bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold tracking-[0.5px] cursor-pointer hover:not-disabled:bg-[#e84912] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      BOOK NOW →
                    </button>
                  </div>

                  <Link
                    to="/bikes"
                    className="block text-center mt-4 text-xs font-bold text-[#666] no-underline hover:text-[#ff571b]"
                  >
                    ← Back to All Bikes
                  </Link>
                </div>
              </div>

              {/* Related Vehicles */}
              {relatedBikes.length > 0 && (
                <div className="mt-14">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-[#ff571b] text-[10px] font-extrabold tracking-[1.5px] uppercase m-0 mb-1">
                        ✦ SIMILAR RIDES
                      </p>
                      <h2 className="text-xl font-black text-[#171717] m-0">
                        MORE IN {bike.category.toUpperCase()}
                      </h2>
                    </div>

                    <Link
                      to="/bikes"
                      className="text-xs font-bold text-[#ff571b] no-underline hover:underline"
                    >
                      Explore All ↗
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 max-[900px]:grid-cols-2 max-[600px]:grid-cols-1 gap-5">
                    {relatedBikes.map((item) => (
                      <VehicleCard
                        key={item._id}
                        {...item}
                        onAddToCart={() => handleAddToCart(item)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}

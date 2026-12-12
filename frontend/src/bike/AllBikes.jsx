
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import VehicleCard from "../home/vehicleCard";
import Navbar from "../home/navbar";
import { useCartWishlist } from "../context/CartWishlistContext";
import { useDebounce } from "../hooks/useDebounce";
import { parseJsonResponse } from "../admin/adminApi";

export default function AllBikes() {
  const [bikes, setBikes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 350);

  const [category, setCategory] = useState("All");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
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

  // FETCH BIKES WITH DEBOUNCED SEARCH
  useEffect(() => {
    const controller = new AbortController();

    const fetchBikes = async () => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams();
        if (debouncedSearch.trim()) {
          params.set("search", debouncedSearch.trim());
        }

        const queryString = params.toString();
        const url = `http://localhost:5000/api/bikes${
          queryString ? `?${queryString}` : ""
        }`;

        const response = await fetch(url, { signal: controller.signal });
        const data = await parseJsonResponse(response);

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch bikes"
          );
        }

        setBikes(data.bikes || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchBikes();

    return () => controller.abort();
  }, [debouncedSearch]);

  // FILTER BIKES
  const filteredBikes = bikes.filter((bike) => {
    const matchesCategory =
      category === "All" || bike.category === category;

    const matchesPrice =
      bike.price >= minPrice &&
      bike.price <= maxPrice;

    const bikeIsAvailable = bike.isAvailable !== false;
    const matchesAvailability =
      availabilityFilter === "all" ||
      (availabilityFilter === "available" && bikeIsAvailable) ||
      (availabilityFilter === "unavailable" && !bikeIsAvailable);

    return matchesCategory && matchesPrice && matchesAvailability;
  });

  const availableCount = filteredBikes.filter(
    (bike) => bike.isAvailable !== false
  ).length;

  // ADD TO CART
  const handleAddToCart = (selectedBike) => {
    if (selectedBike.isAvailable === false) {
      toast.warning(`${selectedBike.name} is currently unavailable.`);
      return;
    }

    const alreadyAdded = cart.some(
      (item) => item._id === selectedBike._id
    );

    if (alreadyAdded) {
      toast.warning("This bike is already in your cart!");
      return;
    }

    addToCart(selectedBike);
    toast.success(`${selectedBike.name} added to cart!`);
  };

  // ADD OR REMOVE FROM WISHLIST
  const handleWishlist = (selectedBike) => {
    const isAlreadyWishlisted = wishlist.some(
      (item) => item._id === selectedBike._id
    );
    toggleWishlist(selectedBike);
    if (isAlreadyWishlisted) {
      toast.info(`${selectedBike.name} removed from wishlist.`);
    } else {
      toast.success(`${selectedBike.name} added to wishlist!`);
    }
  };

  // CLEAR FILTERS
  const clearFilters = () => {
    setSearchTerm("");
    setCategory("All");
    setAvailabilityFilter("all");
    setMinPrice(650);
    setMaxPrice(2450);
  };

  return (
    <>
      <Navbar />

      <section className="w-full min-h-screen px-[5%] pt-[35px] pb-[70px] max-[700px]:px-[4%] max-[700px]:pt-[25px] max-[700px]:pb-[50px] bg-[#f8f8f8] box-border font-inter">

        {/* PAGE HEADING */}
        <div className="text-center mb-[45px] max-[700px]:mb-[30px]">
          <p className="text-[#ff571b] text-[11px] font-extrabold tracking-[2px] mb-3">
            ✦ EXPLORE OUR COLLECTION
          </p>

          <h1 className="text-[#171717] text-[38px] max-[1000px]:text-[30px] max-[700px]:text-[25px] font-black tracking-[-1px] mt-0 mb-3">
            FIND YOUR PERFECT RIDE.
          </h1>

          <span className="text-[#777] text-[13px]">
            Choose your bike and make your weekend memorable.
          </span>
        </div>

        {/* MAIN CONTENT */}
        <div className="grid grid-cols-[245px_1fr] max-[1000px]:grid-cols-[210px_1fr] max-[700px]:grid-cols-1 gap-[30px] max-[1000px]:gap-5 items-start">

          {/* FILTER SIDEBAR */}
          <aside className="bg-white px-[22px] py-[25px] border border-[#eeeeee] shadow-[0_4px_18px_rgba(0,0,0,0.04)] max-[700px]:w-full box-border">

            <div className="flex justify-between items-center pb-5 border-b border-[#eeeeee]">
              <h2 className="text-[15px] font-black text-[#222] m-0 tracking-[1px]">FILTERS</h2>

              <button
                onClick={clearFilters}
                className="border-none bg-transparent text-[#ff571b] text-[11px] font-bold cursor-pointer hover:underline"
              >
                Clear All
              </button>
            </div>

            {/* CATEGORY FILTER */}
            <div className="py-[22px] border-b border-[#eeeeee] flex flex-col items-stretch">
              <h3 className="text-[13px] font-extrabold text-[#222] mt-0 mb-4 self-start">Categories</h3>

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
                  className={`w-full px-3 py-[11px] mb-[7px] text-left border text-xs cursor-pointer transition-all duration-200 hover:text-[#ff571b] hover:border-[#ff571b] ${
                    category === item
                      ? "bg-[#fff0ea] border-[#ff571b] text-[#ff571b] font-extrabold"
                      : "border-transparent bg-[#fafafa] text-[#555] font-semibold"
                  }`}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            {/* PRICE FILTER */}
            <div className="py-[22px] border-b border-[#eeeeee]">
              <h3 className="text-[13px] font-extrabold text-[#222] mt-0 mb-4">Price Range</h3>

              <p className="text-[#ff571b] text-[15px] font-extrabold mt-0 mb-5">
                ₹{minPrice.toLocaleString("en-IN")}
                {" - "}
                ₹{maxPrice.toLocaleString("en-IN")}
                <span className="text-[#888] text-[10px] font-medium"> / day</span>
              </p>

              <label className="block text-[#666] text-[11px] font-bold mt-[15px] mb-2">Minimum Price</label>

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
                className="w-full accent-[#ff571b] cursor-pointer"
              />

              <label className="block text-[#666] text-[11px] font-bold mt-[15px] mb-2">Maximum Price</label>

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
                className="w-full accent-[#ff571b] cursor-pointer"
              />

              <div className="flex justify-between mt-2 text-[#888] text-[10px]">
                <span>₹650</span>
                <span>₹2,450</span>
              </div>
            </div>

            {/* AVAILABILITY FILTER */}
            <div className="pt-[22px] flex flex-col items-stretch">
              <h3 className="text-[13px] font-extrabold text-[#222] mt-0 mb-4 self-start">Availability</h3>

              {[
                { key: "all", label: "All Vehicles" },
                { key: "available", label: "Available Only" },
                { key: "unavailable", label: "Unavailable" },
              ].map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setAvailabilityFilter(option.key)}
                  className={`w-full px-3 py-[11px] mb-[7px] text-left border text-xs cursor-pointer transition-all duration-200 hover:text-[#ff571b] hover:border-[#ff571b] ${
                    availabilityFilter === option.key
                      ? "bg-[#fff0ea] border-[#ff571b] text-[#ff571b] font-extrabold"
                      : "border-transparent bg-[#fafafa] text-[#555] font-semibold"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </aside>

          {/* BIKE RESULTS */}
          <main className="min-w-0">

            <div className="flex max-[900px]:flex-col justify-between items-center max-[900px]:items-start gap-[15px] mb-[25px]">
              <div>
                <h2 className="text-[#222] text-[21px] font-black mt-0 mb-[7px]">Explore Our Bikes</h2>

                <p className="text-[#888] text-xs m-0">
                  {loading
                    ? "Searching vehicles..."
                    : `${filteredBikes.length} vehicle${
                        filteredBikes.length === 1 ? "" : "s"
                      } (${availableCount} available)`}
                </p>
              </div>

              {/* DEBOUNCED SEARCH BAR */}
              <div className="relative w-full max-w-[340px] max-[900px]:max-w-full">
                <svg
                  viewBox="0 0 24 24"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 fill-none stroke-[#888] stroke-2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>

                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search bikes by name, type, or category..."
                  aria-label="Search vehicles"
                  className="w-full h-11 pl-10 pr-9 bg-white border border-[#e5e7eb] rounded-lg text-xs text-[#222] outline-none placeholder:text-[#999] focus:border-[#ff571b] focus:shadow-[0_0_0_3px_rgba(255,87,27,0.08)] transition-[border-color,box-shadow] duration-200"
                />

                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full border-none bg-transparent text-xs text-[#777] cursor-pointer hover:bg-[#f4f4f5] hover:text-[#111]"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* LOADING */}
            {loading && (
              <p className="p-[35px] text-center text-[#777] text-[13px] bg-white">
                Loading bikes...
              </p>
            )}

            {/* ERROR */}
            {error && (
              <p className="p-5 text-center text-[#d93025] bg-[#fff0f0] text-[13px]">
                {error}
              </p>
            )}

            {/* EMPTY RESULTS */}
            {!loading &&
              !error &&
              filteredBikes.length === 0 && (
                <p className="p-[35px] text-center text-[#777] text-[13px] bg-white">
                  No bikes found. Try changing your filters.
                </p>
              )}

            {/* BIKE GRID */}
            {!loading && !error && (
              <div className="grid grid-cols-2 max-[1000px]:grid-cols-1 gap-[25px]">

                {filteredBikes.map((bike) => {
                  const isWishlisted = wishlist.some(
                    (item) => item._id === bike._id
                  );

                  return (
                    <div
                      className="relative min-w-0"
                      key={bike._id}
                    >

                      {/* WISHLIST BUTTON */}
                      <button
                        className={`absolute top-[13px] right-[13px] z-[5] w-9 h-9 border-none rounded-full bg-white text-[23px] flex items-center justify-center cursor-pointer shadow-[0_3px_12px_rgba(0,0,0,0.12)] transition-all duration-200 hover:scale-[1.08] hover:text-[#ff571b] ${
                          isWishlisted ? "text-[#ff571b]" : "text-[#333]"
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

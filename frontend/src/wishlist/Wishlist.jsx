
import { toast } from "react-toastify";
import Navbar from "../home/navbar";
import VehicleCard from "../home/vehicleCard";
import { useCartWishlist } from "../context/CartWishlistContext";

export default function Wishlist() {
  const {
    cart,
    wishlist,
    addToCart,
    toggleWishlist,
  } = useCartWishlist();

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
    <>
      <Navbar />

      <section className="min-h-[80vh] px-[5%] py-[45px] max-[600px]:py-[30px] bg-[#f7f7f7]">

        <div className="text-center mb-[45px]">
          <p className="text-[#ff571b] text-xs font-extrabold tracking-[2px]">✦ YOUR FAVOURITES</p>
          <h1 className="text-[38px] max-[600px]:text-[28px] font-black text-[#171717] my-3">MY WISHLIST.</h1>
          <span className="text-[#777] text-sm">
            Your favourite rides, all in one place.
          </span>
        </div>

        <div className="max-w-[1250px] mx-auto">

          <div className="flex justify-between items-center mb-[25px]">
            <div>
              <h2 className="text-[23px] text-[#222] mt-0 mb-1.5 font-bold">Saved Bikes</h2>
              <p className="text-[#888] text-[13px] m-0">
                {wishlist.length} bikes saved
              </p>
            </div>
          </div>

          {wishlist.length === 0 ? (
            <div className="bg-white px-5 py-[75px] text-center rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
              <div className="text-[65px] text-[#ff571b] mb-[15px]">♡</div>
              <h2 className="text-[23px] text-[#222] font-bold">Your wishlist is empty!</h2>
              <p className="text-[#888] text-sm mt-3 mb-[25px]">
                Explore our collection and save your
                favourite bikes here.
              </p>

              <a
                href="/bikes"
                className="inline-block bg-[#ff571b] text-white px-[25px] py-[13px] rounded-md no-underline font-bold text-[13px] hover:bg-[#e84912]"
              >
                Explore Bikes
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-3 max-[900px]:grid-cols-2 max-[600px]:grid-cols-1 gap-[25px]">
              {wishlist.map((bike) => (
                <div
                  className="relative"
                  key={bike._id}
                >
                  <button
                    className="absolute top-3 right-3 z-[5] w-[38px] h-[38px] border-none rounded-full bg-white text-[#ff571b] text-[22px] cursor-pointer shadow-[0_2px_10px_rgba(0,0,0,0.12)] hover:bg-[#ff571b] hover:text-white"
                    onClick={() => {
                      toggleWishlist(bike);
                      toast.info(`${bike.name} removed from wishlist.`);
                    }}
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

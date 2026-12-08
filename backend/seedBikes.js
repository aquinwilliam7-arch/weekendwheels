
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Bike = require("./models/Bike");

dotenv.config();

const bikes = [
  {
    name: "TVS Ntorq 125",
    type: "Petrol / Automatic / 2 Seater",
    category: "Scooter",
    price: 650,
    image:
      "https://res.cloudinary.com/zbypvggg/image/upload/f_auto,q_auto/TVS_Ntorq_125_2",
    description: "A stylish scooter for comfortable city rides.",
    featured: true,
    isAvailable: true,
  },
  {
    name: "Ather 450X Gen 3",
    type: "Electric / Automatic / 2 Seater",
    category: "Electric",
    price: 850,
    image:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39",
    description: "An electric scooter for smooth city rides.",
    featured: false,
    isAvailable: true,
  },
  {
    name: "Royal Enfield Himalayan 450",
    type: "Petrol / Manual / 2 Seater",
    category: "Adventure",
    price: 2299,
    image:
      "https://res.cloudinary.com/zbypvggg/image/upload/f_auto,q_auto/Royal_Enfield_Himalayan",
    description: "An adventure motorcycle for exploring new roads.",
    featured: true,
    isAvailable: true,
  },
  {
    name: "KTM 390 Adventure",
    type: "Petrol / Manual / 2 Seater",
    category: "Adventure",
    price: 2450,
    image:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39",
    description: "A powerful adventure bike for weekend journeys.",
    featured: false,
    isAvailable: true,
  },
  {
    name: "Royal Enfield Classic 350",
    type: "Petrol / Manual / 2 Seater",
    category: "Cruiser",
    price: 1400,
    image:
      "https://res.cloudinary.com/zbypvggg/image/upload/f_auto,q_auto/Royal_Enfield_Classic_350",
    description: "A comfortable classic motorcycle for relaxed rides.",
    featured: true,
    isAvailable: true,
  },
  {
    name: "Honda Hness CB350",
    type: "Petrol / Manual / 2 Seater",
    category: "Cruiser",
    price: 1650,
    image:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39",
    description: "A stylish cruiser for comfortable weekend rides.",
    featured: false,
    isAvailable: true,
  },
];

const seedBikes = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected Successfully");

    // Replace the existing bike records with these six bikes
    await Bike.deleteMany({});
    await Bike.insertMany(bikes);

    console.log("6 Bikes Added Successfully");

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seeding Error:", error.message);

    await mongoose.disconnect();
    process.exit(1);
  }
};

seedBikes();

import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to database");
  } catch (error) {
    console.log("MONGO_URI:", process.env.MONGO_URI);
    console.error("Error connecting to database", error);
    process.exit(1);
  }
};
import mongoose from "mongoose";

export const connectDB = (uri: string) => {
  mongoose.connect(uri).then(_result => { console.log("Database connected successfully") }).catch(error => { console.log("Error connecting to database", error) });
}

export default connectDB;
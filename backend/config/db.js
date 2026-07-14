import mongoose from 'mongoose';

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/expense_tracker';
  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    if (uri !== 'mongodb://localhost:27017/expense_tracker') {
      try {
        console.log('Attempting local MongoDB connection fallback (mongodb://localhost:27017/expense_tracker)...');
        const conn = await mongoose.connect('mongodb://localhost:27017/expense_tracker');
        console.log(`MongoDB Connected (Fallback): ${conn.connection.host}`);
        return conn;
      } catch (fallbackError) {
        console.error(`Local MongoDB fallback connection failed: ${fallbackError.message}`);
      }
    }
    console.log('Server starting in offline/database-detached mode.');
  }
};

export default connectDB;

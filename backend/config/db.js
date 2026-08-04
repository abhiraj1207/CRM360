import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod = null;

const connectDB = async () => {
  try {
    let dbUrl = process.env.MONGODB_URI;

    if (!dbUrl) {
      console.log('No MONGODB_URI environment variable detected.');
      console.log('Initializing local In-Memory MongoDB Server...');
      
      mongod = await MongoMemoryServer.create({
        instance: {
          dbName: 'crm360'
        }
      });
      
      dbUrl = mongod.getUri();
      console.log(`In-Memory MongoDB Server running at: ${dbUrl}`);
    }

    const conn = await mongoose.connect(dbUrl);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database Connection Error: ${error.message}`);
    console.log('Retrying in 5 seconds...');
    setTimeout(connectDB, 5000);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
    console.log('MongoDB Disconnected successfully.');
  } catch (error) {
    console.error(`Database Disconnection Error: ${error.message}`);
  }
};

export { connectDB, disconnectDB };

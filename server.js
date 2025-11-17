import 'dotenv/config';
import express from 'express';
import cors from 'cors';


import connectDB from './src/config/db.js';
import authRoutes from './src/routes/auth.js';
//import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import setupVideoCall from './src/socket/videoCall.js'; // ← wagi il importe la fonction yellan dans videoCall.js

//dotenv.config();


console.log('🔍 MONGODB_URI:', process.env.MONGODB_URI ? '✅ Chargé' : '❌ Non défini');
console.log('🔍 JWT_SECRET:', process.env.JWT_SECRET ? '✅ Chargé' : '❌ Non défini');
const app = express();



// ✅ 1. Autoriser les requêtes CORS AVANT tout
app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
  credentials: true,
}));

// ✅ 2. Activer la lecture du JSON
app.use(express.json());
app.use("/uploads", express.static("uploads"));


// ✅ 3. Tes routes après
app.use('/api/auth', authRoutes);



const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL,
    credentials: true
  }
});

// Middlewares
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

connectDB();

setupVideoCall(io); // ici j'ai appelé la fonction setupVideoCall tinna que j'ai i videoCall.js

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`)); //Ici je doit utiliser httpServer au lieu de app pour avoir les ids, mais je dois utiliser app partout, est-ce que c'est possible de remplacer httpServer par app?


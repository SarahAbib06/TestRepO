import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';

import connectDB from './src/config/db.js';

import setupVideoCall from './src/socket/videoCall.js'; // ← wagi il importe la fonction yellan dans videoCall.js

dotenv.config();

const app = express();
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

// Connect to database
connectDB();



// Routes (à ajouter plus tard)
app.get('/', (req, res) => {
  res.json({ message: 'Owly API is running' });
});

// Socket.io (à configurer plus tard)
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});


setupVideoCall(io); // ici j'ai appelé la fonction setupVideoCall tinna que j'ai i videoCall.js

const PORT = process.env.PORT || 5000; //ici j'ai mis 5000 au lieu de 7000
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
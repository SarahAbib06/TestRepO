let currentSharer = null;
const userSocketMap = new Map(); // Pour mapper userId -> socket.id

export default function setupVideoCall(io) {
  io.on("connection", (socket) => {
    console.log("User connected for video call:", socket.id);

    // S'inscrire avec userId
    socket.on("register-user", (userId) => {
      if (userId) {
        userSocketMap.set(userId, socket.id);
        console.log(`Video call: User ${userId} registered with socket ${socket.id}`);
      }
    });

    // Trouver le socket.id d'un utilisateur
    const getSocketId = (userId) => {
      return userSocketMap.get(userId);
    };

    // Appel → envoyer l'offre à l'autre utilisateur
    socket.on("offer", ({ toUserId, sdp, fromUserId }) => {
      const targetSocketId = getSocketId(toUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("offer", { fromUserId, sdp });
        console.log(`Offer from ${fromUserId} to ${toUserId}`);
      } else {
        socket.emit("call-error", { message: "User not available" });
      }
    });

    // Réponse à l'appel → envoyer la réponse à l'appelant
    socket.on("answer", ({ toUserId, sdp, fromUserId }) => {
      const targetSocketId = getSocketId(toUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("answer", { fromUserId, sdp });
        console.log(`Answer from ${fromUserId} to ${toUserId}`);
      }
    });

    // ICE candidates → relayer les candidats
    socket.on("ice-candidate", ({ toUserId, candidate, fromUserId }) => {
      const targetSocketId = getSocketId(toUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("ice-candidate", { candidate, fromUserId });
      }
    });

    // Hang-up → prévenir l'autre utilisateur
    socket.on("hang-up", ({ toUserId, fromUserId }) => {
      const targetSocketId = getSocketId(toUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("hang-up", { fromUserId });
      }
    });

    // Rejet d'appel
    socket.on("call-rejected", ({ toUserId, fromUserId }) => {
      const targetSocketId = getSocketId(toUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit("call-rejected", { fromUserId });
      }
    });

    // Partage d'écran
    socket.on("start-screen-share", ({ toUserId, fromUserId }) => {
      if (currentSharer === null) {
        currentSharer = fromUserId;
        const targetSocketId = getSocketId(toUserId);
        if (targetSocketId) {
          io.to(targetSocketId).emit("start-screen-share", { fromUserId });
        }
      } else {
        socket.emit("screen-share-denied");
      }
    });

    socket.on("stop-screen-share", ({ toUserId, fromUserId }) => {
      if (currentSharer === fromUserId) {
        currentSharer = null;
        const targetSocketId = getSocketId(toUserId);
        if (targetSocketId) {
          io.to(targetSocketId).emit("stop-screen-share", { fromUserId });
        }
      }
    });

    // Déconnexion
    socket.on("disconnect", () => {
      if (currentSharer) {
        // Trouver l'utilisateur par socket.id
        for (const [userId, socketId] of userSocketMap.entries()) {
          if (socketId === socket.id) {
            currentSharer = null;
            // Notifier tous les autres utilisateurs
            io.emit("stop-screen-share", { fromUserId: userId });
            break;
          }
        }
      }
      
      // Nettoyer la map
      for (const [userId, socketId] of userSocketMap.entries()) {
        if (socketId === socket.id) {
          userSocketMap.delete(userId);
          console.log(`Video call: User ${userId} removed from map`);
          break;
        }
      }
      
      console.log("User disconnected from video call:", socket.id);
    });
  });
}
















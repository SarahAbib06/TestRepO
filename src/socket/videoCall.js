let currentSharer = null;

export default function setupVideoCall(io) {
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Appel → envoyer l'offre à l'autre utilisateur
  socket.on("offer", ({ to, sdp }) => {
    io.to(to).emit("offer", { from: socket.id, sdp });
  });

  // Réponse à l'appel → envoyer la réponse à l'appelant
  socket.on("answer", ({ to, sdp }) => {
   
    io.to(to).emit("answer", { sdp });
   
  });

  // ICE candidates → relayer les candidatsoa
  socket.on("ice-candidate", ({ to, candidate }) => {
    io.to(to).emit("ice-candidate", { candidate });
  });

  // Hang-up → prévenir l'autre utilisateur
  socket.on("hang-up", ({ targetId }) => {
    io.to(targetId).emit("hang-up");
  });

  // Partage d'écran → relayer les événements avec verrouillage
  socket.on("start-screen-share", ({ to }) => {
    if (currentSharer === null) {
      currentSharer = socket.id;
      io.to(to).emit("start-screen-share");
    } else {
      // Si quelqu'un d'autre partage déjà, notifier le demandeur
      socket.emit("screen-share-denied");
    }
  });

  socket.on("stop-screen-share", ({ to }) => {
    if (currentSharer === socket.id) {
      currentSharer = null;
      io.to(to).emit("stop-screen-share");
    }
  });

  // Rejet d'appel
  socket.on("call-rejected", ({ to }) => {
    io.to(to).emit("call-rejected");
    
  });

  socket.on("disconnect", () => {
    if (currentSharer === socket.id) {
      currentSharer = null;
      // Notifier l'autre pair si nécessaire, mais pour simplicité, on laisse
    }
    console.log("User disconnected:", socket.id);
    
    
  });

});
}

















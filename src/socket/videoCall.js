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

  // ICE candidates → relayer les candidats
  socket.on("ice-candidate", ({ to, candidate }) => {
    io.to(to).emit("ice-candidate", { candidate });
  });

  // Hang-up → prévenir l'autre utilisateur
  socket.on("hang-up", ({ targetId }) => {
    io.to(targetId).emit("hang-up");
  });

  // Rejet d'appel
  socket.on("call-rejected", ({ to }) => {
    io.to(to).emit("call-rejected");
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});
}









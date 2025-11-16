import Call from "../models/Call.js"; // adapte le chemin si nécessaire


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


  socket.on("start-call", async ({ conversationId, callerId, receiverId, callType }) => {
  try {
      const call = await Call.create({
        conversationId,
        callerId,
        receiverId,
        callType,
        status: "ongoing"
      });

      // renvoyer l'ID du call à l'appelant pour le futur update
      socket.emit("call-created", { callId: call._id });
      } catch (err) {
        console.error("Erreur création call :", err);
      }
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

  socket.on("reject-call", async ({ callId }) => {
  try {
    await Call.findByIdAndUpdate(callId, { status: "rejected" });
  } catch (err) {
    console.error("Erreur reject call :", err);
  }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });

  socket.on("end-call", async ({ callId }) => {
  try {
    const call = await Call.findById(callId);
    if (!call) return;

    call.endTime = new Date();
    call.duration = (call.endTime - call.startTime) / 1000; // en secondes
    call.status = "completed";

    await call.save();
  } catch (err) {
    console.error("Erreur fin call :", err);
  }
  });

});
}
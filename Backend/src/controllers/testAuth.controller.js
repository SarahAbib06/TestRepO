// src/controllers/testAuth.controller.js
import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Participants from "../models/Participants.js";

export const validateTestAuth = async (req, res) => {
  try {
    const { userId, conversationId } = req.body;

    if (!userId || !conversationId) {
      return res.status(400).json({ ok: false, message: "userId and conversationId required" });
    }

    // 1) Vérifier user
    const user = await User.findById(userId).lean();
    if (!user) return res.status(404).json({ ok: false, message: "User not found" });

    // 2) Vérifier conversation
    const conversation = await Conversation.findById(conversationId).lean();
    if (!conversation) return res.status(404).json({ ok: false, message: "Conversation not found" });

    // 3) Vérifier participant
    const participant = await Participants.findOne({
      Id_User: userId,
      Id_Conversation: conversationId,
    }).lean();

    if (!participant) {
      return res.status(403).json({ ok: false, message: "User is not a participant of this conversation" });
    }

    // OK
    return res.json({
      ok: true,
      message: "Validated",
      userId,
      conversationId,
      user,
      conversation,
    });
  } catch (err) {
    console.error("validateTestAuth error:", err);
    return res.status(500).json({ ok: false, message: "Server error", error: err.message });
  }
};


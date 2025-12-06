// src/routes/testAuth.js
import express from "express";
import { validateTestAuth } from "../controllers/testAuth.controller.js";
import Participants from "../models/Participants.js";

const router = express.Router();

// Valider user + conversation (existence + participant)
router.post("/validate", validateTestAuth);

// Récupérer participants d'une conversation
router.get("/participants/:conversationId", async (req, res) => {
try {
const { conversationId } = req.params;
const participants = await Participants.find({ Id_Conversation: conversationId })
.select("Id_User -_id")
.lean();
const userIds = participants.map(p => p.Id_User.toString());
res.json({ ok: true, participants: userIds });
} catch (err) {
console.error(err);
res.status(500).json({ ok: false, message: "Server error" });
}
});

export default router;
import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Participants from "../models/Participants.js";

const router = express.Router();

// Route pour initier un appel
router.post("/initiate", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({ success: false, error: "Token manquant" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    const { conversationId, callerId, targetId, callType, participants } = req.body;

    // Vérifier que l'appelant est bien l'utilisateur authentifié
    if (callerId !== userId) {
      return res.status(403).json({ success: false, error: "Non autorisé" });
    }

    // Vérifier l'accès à la conversation
    const participant = await Participants.findOne({
      Id_Conversation: conversationId,
      Id_User: userId
    });

    if (!participant) {
      return res.status(403).json({ success: false, error: "Accès refusé à cette conversation" });
    }

    // Enregistrer l'appel (vous pourriez créer un modèle Call si nécessaire)
    const callData = {
      conversationId,
      callerId,
      targetId,
      callType,
      participants,
      initiatedAt: new Date(),
      status: "initiated"
    };

    // Ici, vous pourriez sauvegarder l'appel dans la base de données
    // const call = await Call.create(callData);

    res.json({
      success: true,
      message: "Appel initié avec succès",
      callData,
      timestamp: new Date()
    });

  } catch (error) {
    console.error("❌ Erreur initiation appel:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Route pour récupérer l'historique des appels d'une conversation
router.get("/conversation/:conversationId/history", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({ success: false, error: "Token manquant" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    const { conversationId } = req.params;

    // Vérifier l'accès
    const participant = await Participants.findOne({
      Id_Conversation: conversationId,
      Id_User: userId
    });

    if (!participant) {
      return res.status(403).json({ success: false, error: "Accès refusé" });
    }

    // Récupérer l'historique des appels
    // Remarque : Vous devrez créer un modèle Call pour cette fonctionnalité
    // const calls = await Call.find({ conversationId }).sort({ initiatedAt: -1 });

    res.json({
      success: true,
      calls: [] // Remplacez par vos données réelles
    });

  } catch (error) {
    console.error("❌ Erreur historique appels:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
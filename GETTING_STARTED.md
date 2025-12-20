# 🎬 GETTING STARTED - Démarrage Complet

## ⏱️ Temps Estimé: 15 minutes

## 📋 Checklist Pré-Démarrage

- [ ] Node.js installé (v14+)
- [ ] npm installé
- [ ] MongoDB connecté (pour backend)
- [ ] Deux navigateurs ouverts (ou mode incognito)
- [ ] Deux comptes utilisateurs créés

## 🚀 Étape 1: Démarrer le Serveur Backend (3 min)

```bash
# Ouvrir Terminal 1
cd c:\Users\Naiza_\TestRepO\Backend

# Installer dépendances (si pas fait)
npm install

# Démarrer serveur
npm run dev

# Attendez:
# ✅ "Serveur démarré sur port 5000"
# ✅ "🔹 Socket.io activé"
# ✅ "✅ MongoDB connecté"
```

✅ **Backend prêt quand vous voyez ces messages**

---

## 🎨 Étape 2: Démarrer le Frontend (3 min)

```bash
# Ouvrir Terminal 2 (NOUVEAU)
cd c:\Users\Naiza_\TestRepO\Front

# Installer dépendances (si pas fait)
npm install

# Démarrer l'interface
npm run dev

# Attendez:
# ✅ "VITE ... [env] ready in 300ms"
# ✅ "http://localhost:5173"
```

✅ **Frontend prêt quand vous voyez l'URL**

---

## 🌐 Étape 3: Ouvrir le Navigateur (2 min)

```
1. Ouvrir navigateur 1: http://localhost:5173
2. Créer/Connecter avec compte USER1
3. Ouvrir navigateur 2: http://localhost:5173 (en incognito)
4. Créer/Connecter avec compte USER2
```

✅ **Deux navigateurs avec comptes différents**

---

## 💬 Étape 4: Créer une Conversation

### User1:
```
1. Cliquer "Conversations" ou "Messages"
2. Cliquer "Nouvelle conversation"
3. Chercher "USER2"
4. Cliquer sur USER2
5. Cliquer "Créer"
```

### User2:
```
Accepter la demande de conversation
(ou voir conversation dans la liste)
```

✅ **Les deux voient la même conversation privée**

---

## 📞 Étape 5: Tester l'Appel Vidéo (3 min)

### User1:
```
1. Ouvrir conversation avec User2
2. Cliquer l'icône 🎥 VIDÉO (en haut)
3. Interface "VideoCallNew" s'ouvre
4. Vérifier caméra se démarre
5. Status: "Initialisation..."
```

### User2:
```
1. Vérifier vous recevez notification
   "📞 Appel entrant de USER1"
2. Voir boutons "✅ Accepter" et "❌ Refuser"
3. Cliquer "✅ Accepter"
```

### Pendant l'Appel:
```
✅ Les deux voient vidéo locale (coin)
✅ Les deux voient vidéo distante (grand)
✅ Chronomètre démarre
✅ Audio fonctionne (vérifiez en parlant)
✅ Boutons: Micro, Caméra, Raccrocher
```

### User1 - Terminer:
```
Cliquer "📞 Raccrocher"
```

✅ **Premier appel vidéo réussi!** 🎉

---

## 📱 Étape 6: Tester l'Appel Vocal (2 min)

### User1:
```
1. Ouvrir conversation avec User2
2. Cliquer l'icône ☎️ TÉLÉPHONE (en haut)
3. Interface "AudioCall" s'ouvre
4. Status: "Initialisation appel vocal..."
5. Vérifier son: "Préparation..."
```

### User2:
```
1. Vérifier notification
   "📞 Appel vocal de USER1"
2. Cliquer "Accepter"
```

### Pendant l'Appel:
```
✅ Pas de vidéo (audio seul)
✅ Audio fonctionne
✅ Chronomètre démarre
✅ Bouton Micro + Raccrocher
```

### User1 - Terminer:
```
Cliquer "Raccrocher"
```

✅ **Appel vocal réussi!** 🎙️

---

## 🎯 Test Rapide (Tout en 5 Minutes)

Si vous êtes pressé:

1. **Backend**: `npm run dev` (attend 3s)
2. **Frontend**: `npm run dev` (attend 2s)
3. **Navigateur**: Ouvrir http://localhost:5173
4. **Deux comptes**: User1 et User2
5. **Appel vidéo**: Cliquer 🎥 → Accepter ✅
6. **Succès**: Voyez-vous vidéo distante? ✅

---

## 🐛 Si Ça N'Marche Pas

### "Erreur connexion"
```
→ Vérifier Backend lancé
→ Vérifier "npm run dev" affiche URL correcte
```

### "User2 ne reçoit pas notification"
```
→ Vérifier User2 a navigateur ouvert
→ Vérifier c'est conversation PRIVÉE
→ Vérifier console (F12) pour erreurs
→ Voir TROUBLESHOOTING.md
```

### "Pas de vidéo distante"
```
→ Attendre 5-10 secondes
→ Vérifier caméra User2 activée
→ Vérifier permissions caméra acceptées
→ Voir TROUBLESHOOTING.md
```

### "Pas d'audio"
```
→ Vérifier micro autorisé en Paramètres
→ Vérifier volume pas à 0
→ Tester avec autre app
→ Voir TROUBLESHOOTING.md
```

---

## 📚 Prochaine Étape

Maintenant que ça marche:

1. **Lire**: [SUMMARY.md](SUMMARY.md) (5 min)
2. **Apprendre**: [ARCHITECTURE.md](ARCHITECTURE.md) (20 min)
3. **Tester exhaustif**: [CALL_TEST_CHECKLIST.md](CALL_TEST_CHECKLIST.md) (60 min)

---

## 💡 Tips

```
✓ Utiliser deux navigateurs différents
  (pas deux onglets du même navigateur)

✓ Utiliser en mode incognito pour User2
  (évite les caches)

✓ Tester avec appel vocal d'abord
  (moins exigeant que vidéo)

✓ Ouvrir DevTools (F12)
  (voir si erreurs)

✓ Vérifier Network → WS
  (vérifier WebSocket connectée)

✓ Tester sur bonne connexion Internet
  (WiFi ou Ethernet)

✓ Utiliser casque avec micro
  (évite échos)

✓ Fermer autres apps (Chrome, Teams, etc)
  (réduisent interférence caméra/micro)
```

---

## ✅ Succès!

Si vous êtes arrivé ici, c'est que:

✅ Backend fonctionne
✅ Frontend fonctionne
✅ Appels vidéo marchent
✅ Appels vocaux marchent
✅ Vous avez une compréhension basique

---

## 📞 Prochaines Questions

**"Comment ça marche?"**
→ Lire [ARCHITECTURE.md](ARCHITECTURE.md)

**"J'ai un problème!"**
→ Voir [TROUBLESHOOTING.md](TROUBLESHOOTING.md)

**"Je veux tester complètement"**
→ Suivre [CALL_TEST_CHECKLIST.md](CALL_TEST_CHECKLIST.md)

**"Quels fichiers modifier?"**
→ Voir [QUICK_START.js](QUICK_START.js)

---

## 🎉 Vous êtes Prêt!

Commencez à tester et à explorer le système d'appels! 🚀

---

**Temps Total**: 15 minutes
**Difficulté**: Facile
**Support**: Voir documentation pour problèmes

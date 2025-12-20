# 🆘 GUIDE DÉPANNAGE RAPIDE

## 🚨 Problèmes Courants et Solutions

### ❌ User2 ne reçoit pas l'appel

**Symptômes:**
- User1 appuie sur appel
- User1 voit "Appel en cours"
- User2 voit rien

**Solutions (dans cet ordre):**

1. **Vérifier que User2 est connecté**
   ```
   ✓ User2 doit avoir le navigateur ouvert
   ✓ User2 doit être dans une conversation privée
   ✓ Vérifier que c'est une conversation 1-to-1 (pas groupe)
   ```

2. **Vérifier la console serveur** (Terminal Backend)
   ```
   Chercher: "Socket vidéo connecté: [socket.id] - User: [userId]"
   Si absent: User2 n'a pas d'appel Socket établi
   ```

3. **Vérifier la console frontend User2** (F12)
   ```
   Chercher: "incoming-call" dans les logs
   Si absent: Event n'a pas été reçu du serveur
   ```

4. **Redémarrer les deux navigateurs**
   ```
   1. Fermer tous les onglets
   2. Rouvrir http://localhost:5173
   3. Reconnecter les deux comptes
   4. Essayer l'appel
   ```

5. **Vérifier les erreurs réseau** (DevTools → Network → WS)
   ```
   Les WebSockets doivent être connectées et actives
   Status: 101 Switching Protocols
   ```

---

### ❌ Pas de vidéo distante

**Symptômes:**
- Appel établi
- Audio fonctionne
- Écran noir pour vidéo distante
- Texte "En attente du flux vidéo..."

**Solutions:**

1. **Attendre 5-10 secondes**
   ```
   La connexion WebRTC prend du temps
   Les ICE candidates doivent être échangés
   ```

2. **Vérifier permissions caméra de User2**
   ```
   ✓ Navigateur demande permission
   ✓ Cliquer "Permettre"
   ✓ Si refusé: Paramètres → Réinitialiser
   ```

3. **Vérifier DevTools Console User2** (F12)
   ```
   Chercher: "📥 Track reçu: video"
   Si absent: Stream video non reçu
   ```

4. **Vérifier caméra physique**
   ```
   ✓ Caméra branchée?
   ✓ Caméra pas utilisée par autre app?
   ✓ Tester avec autre app (FaceTime, Teams)
   ```

5. **Redémarrer l'appel**
   ```
   1. User1: Cliquer "Raccrocher"
   2. User2: Cliquer "Raccrocher"
   3. Attendre 3 secondes
   4. User1: Relancer appel
   5. User2: Accepter
   ```

---

### ❌ Pas d'audio

**Symptômes:**
- Pas de son du tout
- Ou son très faible
- Ou écho/distorsion

**Solutions:**

1. **Vérifier permissions microphone**
   ```
   1. Paramètres → Confidentialité → Microphone
   2. Vérifier navigateur autorisé
   3. Si non: Ajouter navigateur
   4. Redémarrer navigateur
   ```

2. **Vérifier microphone physique**
   ```
   ✓ Microphone branché?
   ✓ Microphone pas en sourdine?
   ✓ Volume pas à 0?
   ✓ Tester avec autre app
   ```

3. **Vérifier haut-parleurs/écouteurs**
   ```
   ✓ Haut-parleurs/écouteurs branchés?
   ✓ Volume assez haut?
   ✓ Pas utilisés par autre app?
   ```

4. **Pour l'écho:**
   ```
   ✓ Utiliser un casque (au lieu haut-parleurs)
   ✓ Baisser volume haut-parleurs
   ✓ Vérifier autre personne n'a pas 2 appareils
   ```

5. **Redémarrer l'appel**
   ```
   Raccrocher et relancer
   ```

---

### ⚠️ Appel saccadé/gelé

**Symptômes:**
- Vidéo figée
- Son coupé/crachoté
- Performances mauvaises

**Solutions (par ordre de rapidité):**

1. **Réduire bande passante utilisée**
   ```
   ✓ Fermer streaming (YouTube, Netflix)
   ✓ Fermer autres appels/vidéos
   ✓ Arrêter téléchargements
   ```

2. **Améliorer connexion Internet**
   ```
   ✓ Rapprocher du routeur WiFi
   ✓ Utiliser câble Ethernet au lieu WiFi
   ✓ Redémarrer routeur
   ✓ Vérifier débit (speedtest.net)
   ```

3. **Passer en appel vocal**
   ```
   ✓ Raccrocher vidéo
   ✓ Clicker sur icône Téléphone
   ✓ Audio seul utilise 10x moins de bande passante
   ```

4. **Réduire qualité vidéo**
   ```
   ✓ Appel vidéo vise 720p
   ✓ Si mauvaise connexion: auto-réduit
   ✓ Éteindre caméra 3 secondes puis réactiver
   ```

5. **Redémarrer**
   ```
   Raccrocher et relancer appel
   ```

---

### ❌ Erreur de connexion

**Symptômes:**
- Message: "Erreur connexion"
- Message: "Impossible de se connecter"
- Status rouge

**Solutions:**

1. **Vérifier serveur backend est lancé**
   ```
   Terminal Backend devrait afficher:
   ✓ "Serveur démarré sur port 5000"
   ✓ "MongoDB connecté"
   ✓ "Socket.io prêt"
   ```

2. **Vérifier URL correcte**
   ```
   ✓ http://localhost:5173 pour frontend
   ✓ http://localhost:5000 pour backend
   ✓ Pas de typo?
   ```

3. **Vérifier ports disponibles**
   ```bash
   # Terminal
   netstat -ano | findstr :5000    # Voir si 5000 utilisé
   netstat -ano | findstr :5173    # Voir si 5173 utilisé
   
   # Si utilisé:
   # Arrêter process ou utiliser autre port
   ```

4. **Vérifier CORS**
   ```
   Console (F12) → Erreurs CORS?
   Backend doit avoir:
   app.use(cors({
     origin: "http://localhost:5173"
   }))
   ```

5. **Redémarrer tout**
   ```
   1. Fermer Terminal Backend
   2. Fermer Terminal Frontend
   3. Fermer Navigateur
   4. Relancer Backend: cd Backend && npm run dev
   5. Relancer Frontend: cd Front && npm run dev
   6. Rouvrir Navigateur
   ```

---

## 🔍 Debugging Advanced

### Vérifier Logs Socket

**Console Serveur (Terminal Backend):**
```
✅ "Socket vidéo connecté: [socket.id]"
✅ "User authentifié pour vidéo: [userId]"
✅ "📞 Initiation d'appel: {...}"
✅ "📤 Offer envoyé à: [userId]"
❌ "❌ Erreur: [message]"
```

**Console Frontend (F12):**
```
✅ "✅ Socket vidéo connecté: [id]"
✅ "✅ Authentifié: [userId]"
✅ "📥 Offer reçu de: [userId]"
❌ "❌ Erreur: [message]"
```

### Vérifier WebSocket

**DevTools → Network → Filter: WS**
```
✓ Une connexion WebSocket active
✓ Status 101 (Upgrade)
✓ Messages incoming: offer, answer, ice-candidate
```

### Vérifier Permissions Conversation

Console Backend pendant initiate-call:
```
✓ Conversation trouvée
✓ Utilisateur est participant
✓ Autre participant trouvé
✓ Autre participant connecté
```

---

## 📋 Checklist Avant d'Appeler Support

Avant de demander de l'aide, vérifier:

- [ ] Deux navigateurs ouverts
- [ ] Deux comptes différents
- [ ] Une conversation privée créée
- [ ] Backend lancé (`npm run dev` dans Backend)
- [ ] Frontend lancé (`npm run dev` dans Front)
- [ ] Permissions caméra/micro acceptées
- [ ] Pas d'erreur DevTools Console (F12)
- [ ] Connexion Internet stable
- [ ] Pas d'autre app utilisant caméra/micro
- [ ] Port 5000 et 5173 disponibles

---

## 💬 Messages d'Erreur Courants

### "Non authentifié"
```
Solution: Token manquant ou expiré
- Rafraîchir page
- Se reconnecter
- Vérifier localStorage (DevTools → Application)
```

### "Conversation non trouvée"
```
Solution: ID conversation invalide
- Vérifier conversation créée
- Vérifier c'est une conversation privée
- Vérifier les deux comptes sont participants
```

### "L'utilisateur n'est pas connecté"
```
Solution: Other user pas en ligne
- Vérifier autre user connecté
- Vérifier Socket établie
- Voir logs serveur
```

### "Participant non trouvé"
```
Solution: Conversation mal formée
- Supprimer conversation
- Créer nouvelle conversation
- Ajouter les deux users
```

### "Les appels de groupe ne sont pas supportés"
```
Solution: Essayer conversation privée
- Fermer appel
- Créer conversation privée avec une personne
- Relancer appel
```

---

## 🚀 Quick Fix Checklist

Si rien ne marche:

```
1. Rafraîchir la page (Ctrl+R)
2. Redémarrer le navigateur
3. Redémarrer Backend + Frontend
4. Vérifier débit Internet (speedtest.net)
5. Utiliser connexion filaire (Ethernet)
6. Essayer appel vocal au lieu vidéo
7. Contacter support avec logs
```

---

## 📞 Contacter Support

Si le problème persiste:

1. **Ouvrir DevTools** (F12)
2. **Copier Console logs** (tout)
3. **Copier Network logs** (WebSocket)
4. **Noter le problème exact**
5. **Noter étapes pour reproduire**
6. **Contacter support** avec ces infos

Voir aussi:
- [GUIDE_APPELS.md](GUIDE_APPELS.md) - Section FAQ
- [ARCHITECTURE.md](ARCHITECTURE.md) - Section Debugging
- [CALL_TEST_CHECKLIST.md](CALL_TEST_CHECKLIST.md) - Tests

---

**Dernière mise à jour**: Décembre 2025

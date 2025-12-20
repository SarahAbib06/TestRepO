# 🔍 DEBUGGING WebRTC

## Checklist pour tester

### 1️⃣ Vérifier que les sockets se connectent
- [ ] Ouvrir DevTools console (F12)
- [ ] Chercher "✅ Socket d'appel global connecté"
- [ ] Si tu vois ça, les sockets sont connectées ✅

### 2️⃣ Vérifier que l'appel entrant arrive
- [ ] User A appelle User B
- [ ] Regarder console de User B
- [ ] Chercher "📞 Appel entrant reçu"
- [ ] Si tu le vois, le backend relaye bien l'appel ✅

### 3️⃣ Vérifier que VideoCall se monte
- [ ] User B accepte l'appel
- [ ] Regarder console
- [ ] Chercher "🚀 Initialisation de l'appel..."
- [ ] Chercher "✅ Stream local obtenu"
- [ ] Si tu le vois, le composant s'initialise bien ✅

### 4️⃣ Vérifier l'échange SDP
- [ ] User A (initiateur) cherche:
  - "📦 OFFER créée"
  - "📤 Envoi OFFER à:"
  
- [ ] User B (récepteur) cherche:
  - "📨 OFFER reçue de:"
  - "📤 Envoi de ANSWER à:"

- [ ] User A cherche:
  - "📥 ANSWER reçue"
  - "✅ Connexion WebRTC établie"

### 5️⃣ Vérifier la vidéo
- [ ] Chercher "✅ RemoteDescription définie"
- [ ] Chercher "🎬 Track distant reçue:"
- [ ] Chercher "🔄 ICE state: connected"
- [ ] Chercher "✅ PeerConnection établie"

## 🚨 Si ça bloque à une étape

**Bloque à étape 1**: Socket n'est pas connectée
→ Vérifier le token JWT
→ Vérifier que le backend tourne

**Bloque à étape 2**: Appel entrant n'arrive pas
→ Vérifier que l'autre user est connecté
→ Vérifier le backend socket

**Bloque à étape 3**: VideoCall ne se monte pas
→ Vérifier les permissions caméra/micro
→ Vérifier la console d'erreur

**Bloque à étape 4**: OFFER/ANSWER ne passent pas
→ Vérifier que toUserId/fromUserId sont corrects
→ Vérifier le backend qui relaye

**Bloque à étape 5**: Vidéo ne s'affiche pas
→ Problème WebRTC/ICE
→ Possible problème de STUN servers

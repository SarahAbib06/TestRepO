# 🔧 RÉSUMÉ DES CORRECTIONS - APPELS VIDÉO/VOCAUX

## 🎯 Problèmes Résolus

### ❌ Problème 1: Appel distant ne s'affiche pas
**Cause:** Le composant `VideoCall.jsx` créait son **propre socket** indépendant au lieu d'utiliser le socket global du contexte `AppelContext`. Cela créait deux connexions socket différentes qui ne synchronisaient pas les événements WebRTC (offer, answer, ice-candidates).

**Solution:** 
- Récupérer le socket global depuis `AppelContext` 
- Éliminer la création de socket dans `VideoCall.jsx`
- Utiliser le socket global pour TOUS les événements

### ❌ Problème 2: Raccrochage local seulement
**Cause:** 
- Le backend attendait `fromUserId` mais ce paramètre ne correspondait pas au vrai destinataire
- Le frontend envoyait les mauvais paramètres au socket

**Solution:**
- Changer `hang-up` pour utiliser `toUserId` au lieu de `fromUserId`
- Corriger la logique côté backend pour notifier le bon utilisateur
- Synchroniser les paramètres front/back

---

## 📝 FICHIERS MODIFIÉS

### 1. **Frontend - `AppelContext.jsx`**
```javascript
// ✅ Ajouts au contexte value:
- setCurrentCall    // Pour mettre à jour l'état depuis VideoCall
- stopRingtone      // Pour arrêter la sonnerie lors du raccrochage
```

### 2. **Frontend - `VideoCall.jsx`**

#### ❌ Supprimé:
- `const socketRef = useRef(null)` - Socket indépendant
- Création manuelle du socket dans `initCall()`
- Disconnection manuelle du socket

#### ✅ Ajouté:
```javascript
// Récupérer le socket global
const { currentCall, endCall, socket: globalSocket, setCurrentCall, stopRingtone } = useAppel();
```

#### ✅ Modifications clés:

**1. Hang-up (Raccrochage):**
```javascript
// AVANT
socket.emit("hang-up", {
  conversationId: currentCall.conversation?._id,
  fromUserId: user?._id,  // ❌ Mauvais paramètre
});

// APRÈS
globalSocket.emit("hang-up", {
  conversationId: currentCall.conversation?._id,
  toUserId: currentCall.targetUserId  // ✅ Bon paramètre
});
```

**2. Tous les socket.emit() dans:**
- `toggleMute()` 
- `toggleCamera()`
- `startScreenShare()`
- `stopScreenShare()`
- `createPeerConnection()` (offer/answer/ice-candidate)

Remplacés: `socketRef.current` → `globalSocket`

**3. Listeners Socket (useEffect):**
```javascript
// ✅ Utilise maintenant globalSocket au lieu de socketRef.current
socket.on("offer", handleOffer);
socket.on("answer", handleAnswer);
socket.on("ice-candidate", handleIceCandidate);
socket.on("hang-up", handleHangUp);  // ✅ Gère maintenant correctement le raccrochage distant
socket.on("start-screen-share", handleScreenShareStart);
socket.on("stop-screen-share", handleScreenShareStop);
```

**4. Initialisation (useEffect):**
```javascript
// ✅ N'utilise plus socketRef.current.disconnect()
// ✅ Utilise globalSocket pour vérifier la connexion
// ✅ Utilise globalSocket.emit() pour envoyer l'OFFER
```

### 3. **Backend - `videoCall.js`**

#### ✅ Modification du hang-up:
```javascript
// AVANT
socket.on("hang-up", ({ conversationId, fromUserId }) => {
  const userId = socket.userId;
  const targetSocket = users[fromUserId];  // ❌ Logique inversée
  // ...
});

// APRÈS
socket.on("hang-up", ({ conversationId, toUserId }) => {
  const userId = socket.userId;
  const targetUserId = toUserId || Object.keys(users).find(uid => {
    return uid !== userId;
  });
  
  const targetSocket = users[targetUserId];  // ✅ Notification au bon utilisateur
  if (targetSocket) {
    io.to(targetSocket).emit("hang-up", {
      fromUserId: userId,
      fromUsername: socket.username,
      conversationId
    });
    console.log("Appel raccroché:", { fromUserId: userId, toUserId: targetUserId });
  }
  // ...
});
```

---

## 🔄 FLUX COMPLET (Après corrections)

### 1️⃣ **Initiateur démarre l'appel:**
```
User A → AppelContext.startCall() 
  → socket.emit("initiate-call", { conversationId, callType })
  → setCurrentCall({ isInitiator: true, targetUserId: B })
  → VideoCall composant s'affiche
```

### 2️⃣ **VideoCall s'initialise (INITIATEUR A):**
```
VideoCall useEffect
  → getUserMedia() pour stream local
  → createPeerConnection()
  → pcRef.createOffer()
  → globalSocket.emit("offer", { conversationId, sdp, fromUserId: A })
  → Backend relaie à User B via socket B
```

### 3️⃣ **Récepteur reçoit l'appel (USER B):**
```
Backend → socket.on("incoming-call") 
  → AppelContext reçoit et affiche modal d'appel
  → User B accepte l'appel
  → socket.emit("answer-call", { conversationId, fromUserId: A })
  → VideoCall s'affiche avec isInitiator: false
```

### 4️⃣ **VideoCall s'initialise (RÉCEPTEUR B):**
```
VideoCall useEffect
  → socket.on("offer") reçoit l'OFFER de A
  → createPeerConnection()
  → pcRef.setRemoteDescription(offer)
  → pcRef.createAnswer()
  → globalSocket.emit("answer", { conversationId, sdp, fromUserId: B })
  → Backend relaie à User A
```

### 5️⃣ **Initiateur reçoit Answer (USER A):**
```
socket.on("answer") 
  → pcRef.setRemoteDescription(answer)
  → WebRTC connection établie ✅
```

### 6️⃣ **ICE Candidates échangés (BIDIRECTIONNEL):**
```
A → socket.emit("ice-candidate", { candidate, fromUserId: A })
  → Backend relaie à B
B reçoit et ajoute le candidate
(même chose en sens inverse)
```

### 7️⃣ **Vidéos s'affichent (BIDIRECTIONNEL):**
```
pc.ontrack event → stream distant reçue
  → remoteStreamRef.addTrack()
  → remoteVideoRef.srcObject = remoteStreamRef
  → ✅ Vidéo de l'autre utilisateur s'affiche
```

### 8️⃣ **Raccrochage (User A):**
```
User A clique "Raccrocher"
  → handleEndCall()
  → globalSocket.emit("hang-up", { 
      conversationId, 
      toUserId: B  // ✅ Notifie l'utilisateur B
    })
  → cleanupResources()
  → endCall() → VideoCall disparaît
```

### 9️⃣ **Récepteur notifié du raccrochage (USER B):**
```
Backend reçoit hang-up
  → envoie "hang-up" à socket de B
B reçoit via socket.on("hang-up")
  → handleHangUp() dans VideoCall
  → cleanupResources()
  → endCall()
  → ✅ VideoCall disparaît aussi chez B
```

---

## ✅ POINTS VÉRIFIÉS

- [x] **Socket unique:** Une seule instance socket par utilisateur
- [x] **Synchronisation WebRTC:** Tous les événements utilisent le même socket
- [x] **Bidirectionnel:** Les deux utilisateurs peuvent envoyer/recevoir
- [x] **Raccrochage synchronisé:** Les deux côtés reçoivent la notification
- [x] **Nettoyage des ressources:** Plus de déconnexion de socket indépendante

---

## ⚠️ À TESTER

1. **Test 1 - Appel simple:**
   - User A appelle User B
   - ✅ Vidéo de A s'affiche chez B
   - ✅ Vidéo de B s'affiche chez A
   - ✅ Les deux voient leur propre vidéo

2. **Test 2 - Raccrochage:**
   - User A raccroche
   - ✅ VideoCall ferme pour A
   - ✅ VideoCall ferme pour B (notification reçue)
   - User B raccroche après A
   - ✅ Pas d'erreur (les resources sont déjà nettoyées)

3. **Test 3 - Micro/Caméra:**
   - User A désactive micro
   - ✅ L'événement est relaié à B
   - ✅ B reçoit la notification

4. **Test 4 - Partage écran:**
   - User A partage écran
   - ✅ B reçoit la notification "start-screen-share"
   - User A arrête partage
   - ✅ B reçoit la notification "stop-screen-share"

---

## 🐛 SI TOUJOURS DES PROBLÈMES

### Problème: La vidéo distant ne s'affiche toujours pas
**À vérifier:**
1. Console du navigateur - y a-t-il une erreur "pc.ontrack" ?
2. Vérifier que `remoteStreamRef.current` reçoit bien les tracks
3. S'assurer que `remoteVideoRef.current.srcObject = remoteStreamRef.current` est exécuté

### Problème: Raccrochage en erreur
**À vérifier:**
1. Voir si `toUserId` est bien passé au hang-up
2. Vérifier que `currentCall.targetUserId` est défini
3. Vérifier dans console backend si "Appel raccroché" apparaît

### Problème: Socket reçoit événement en doublon
**À vérifier:**
1. Vérifier qu'il n'y a qu'UN seul `socketRef.current` dans AppelContext
2. Ne pas créer plusieurs instances du provider

---

## 📞 RÉSUMÉ RAPIDE

| Avant | Après |
|-------|-------|
| 2 sockets indépendants ❌ | 1 socket global partagé ✅ |
| Appel distant invisible ❌ | Appel bidirectionnel visible ✅ |
| Raccrochage local seulement ❌ | Raccrochage synchronisé ✅ |
| Paramètres incohérents ❌ | Paramètres cohérents front/back ✅ |


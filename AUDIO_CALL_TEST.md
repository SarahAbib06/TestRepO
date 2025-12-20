# 🎯 GUIDE DE TEST - APPEL VOCAL

## ✅ QU'EST-CE QUI A ÉTÉ CORRIGÉ

Le problème était simple: **L'icône Phone (appel vocal) n'avait pas de handler onClick**

### Avant:
```jsx
<Phone
  size={16}
  className="text-gray-600 dark:text-gray-300 cursor-pointer hover:text-blue-500 transition-colors"
/>
// ❌ Pas de onClick!
```

### Après:
```jsx
<Phone
  size={16}
  className="text-gray-600 dark:text-gray-300 cursor-pointer hover:text-blue-500 transition-colors"
  onClick={handleAudioCall}
/>
// ✅ Connecté à handleAudioCall
```

---

## 📍 OÙ SE TROUVENT LES CHANGEMENTS

### 1. **ChatWindow.jsx** - 2 modifications
- ✅ Ligne ~340: Ajout fonction `handleAudioCall()`
- ✅ Ligne ~700: Ajout `onClick={handleAudioCall}` au bouton Phone

### 2. **AppelContext.jsx** - Déjà correct
- ✅ Fonction `startCall(conversation, type = 'video')`
- ✅ Support paramètre `type` ('video' | 'audio')
- ✅ Expose `callType` et `setCallType`

### 3. **App.jsx** - Déjà correct
- ✅ Import `AudioCall` component
- ✅ Affiche `<AudioCall />` si `callType === 'audio'`

### 4. **AudioCall.jsx** - Fichier créé
- ✅ Composant complet pour appels vocaux
- ✅ Interface spécialisée (pas de vidéo)

---

## 🧪 COMMENT TESTER MAINTENANT

### Étape 1: Démarrer le serveur
```bash
cd Backend
npm run dev
```

### Étape 2: Démarrer le frontend
```bash
cd Frontend
npm run dev
```

### Étape 3: Ouvrir 2 navigateurs
```
Navigateur 1: User A
Navigateur 2: User B
```

### Étape 4: Créer une conversation privée
- User A envoie un message à User B
- Une conversation privée s'ouvre

### Étape 5: Tester l'appel vocal
```
En haut à droite de la conversation:
┌─────────────────────┐
│ 🎤 (Phone icon) 📹  │  ← Cliquer sur le microphone!
└─────────────────────┘
```

---

## 🔍 ÉTAPES DE DEBUG SI ÇA NE MARCHE PAS

### Test 1: Vérifier le clic
```javascript
// Console du navigateur (F12):
// Cliquer sur l'icône Phone
// Vous devriez voir dans la console:
// "📞 Démarrage appel audio vers: [userId]"
```

### Test 2: Vérifier AppelContext
```javascript
// Dans la console du navigateur:
console.log('currentCall:', currentCall);
console.log('callType:', callType);
// Devrait afficher:
// currentCall: { conversation, isInitiator, targetUserId, callType: 'audio' }
// callType: "audio"
```

### Test 3: Vérifier l'affichage d'AudioCall
```javascript
// Après clic sur l'appel vocal:
// Vous devriez voir:
// 1. L'écran entier devient rouge/orange (gradient)
// 2. Le texte "En appel avec [username]"
// 3. Un microphone 🎤 au centre
// 4. Deux boutons: Raccrocher + Couper micro
```

### Test 4: Vérifier les logs serveur
```
Terminal Backend:
📞 Démarrage appel audio vers: [userId]
✅ Appel accepté: [data]
```

---

## 📊 FLUX COMPLET

```
1. USER A CLIQUE SUR 🎤
   ↓
2. handleAudioCall() appelé
   ↓
3. startCall(selectedChat, 'audio')
   ↓
4. AppelContext.emit('initiate-call', { callType: 'audio' })
   ↓
5. Backend reçoit et envoie 'incoming-call' avec callType: 'audio'
   ↓
6. USER B reçoit l'appel dans le modal
   ↓
7. USER B accepte
   ↓
8. App affiche <AudioCall /> (pas <VideoCall />!)
   ↓
9. AudioCall établit la connexion WebRTC (audio seulement)
   ↓
10. getUserMedia({ audio: {...} }) - Microphone activé
    ↓
11. PeerConnection créée → Échange OFFER/ANSWER/ICE
    ↓
12. L'audio coule des deux côtés 🎙️
```

---

## 💡 POINTS À VÉRIFIER

- [ ] L'icône Phone s'affiche bien à côté de l'icône Video
- [ ] L'icône Phone change de couleur au survol
- [ ] Un clic sur Phone déclenche l'appel vocal
- [ ] Une modal d'appel entrant s'affiche chez l'autre user
- [ ] La modal affiche "Appel vocal entrant"
- [ ] L'interface AudioCall s'affiche (rouge/orange)
- [ ] Pas d'interface VideoCall (pas de caméras)
- [ ] Microphone fonctionne (OK dans la permission)
- [ ] L'autre personne entend bien

---

## 🐛 TROUBLESHOOTING

### Symptôme: Rien ne se passe quand je clique sur 🎤

**Solution 1:** Vérifier la console
```
F12 → Console → Vérifier les logs
```

**Solution 2:** Vérifier que la conversation est sélectionnée
```javascript
// Dans ChatWindow:
if (!selectedChat) {
  alert('Aucune conversation sélectionnée');
  return;
}
// Assurer que selectedChat existe
```

**Solution 3:** Vérifier le socket
```javascript
console.log('Socket connecté:', socketRef.current?.connected);
// Doit être: true
```

### Symptôme: AudioCall s'affiche mais pas d'audio

**Solution 1:** Vérifier les permissions microphone
```
Browser → Settings → Permissions → Microphone → Allow
```

**Solution 2:** Vérifier que l'autre user a aussi accepté l'appel
```javascript
// Chez l'autre user, le modal doit être cliqué "Accepter"
// pour que l'appel établisse
```

**Solution 3:** Vérifier les logs
```
Console Frontend → voir les logs WebRTC
"✅ PeerConnection audio créée"
"✅ RemoteDescription définie"
```

---

## ✨ RÉSUMÉ

**Avant:** 
- Clic sur 🎤 → Rien

**Après:**
- Clic sur 🎤 → handleAudioCall()
- handleAudioCall() → startCall(chat, 'audio')
- startCall() → Envoie l'appel au backend
- Backend → Modal chez l'autre user
- Acceptation → AudioCall s'affiche
- WebRTC → Audio fonctionne

**Tout est connecté et prêt!** 🎉


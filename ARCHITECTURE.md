# 🏗️ ARCHITECTURE DES APPELS - Guide Technique

## Vue d'Ensemble

```
┌─────────────────────────────────────────────────────────────────┐
│                         WebRTC P2P                              │
│  ┌──────────────┐              Connexion              ┌────────┐│
│  │  User1       │  ─────────────────────────────     │ User2  ││
│  │  VideoCallNew│  Vidéo/Audio Bidirectional        │ Video/ ││
│  │   ou         │                                    │ Audio  ││
│  │  AudioCall   │                                    │Call    ││
│  └──────────────┘                                    └────────┘│
│        │                                                   │    │
│        │            ┌──────────────────┐                  │    │
│        └───────────→│  Signaling Server │←─────────────────┘    │
│                     │  (Socket.io)      │                       │
│                     │                   │                       │
│                     │  Routes Events:   │                       │
│                     │  - offer/answer   │                       │
│                     │  - ice-candidate  │                       │
│                     │  - call-initiated │                       │
│                     │  - incoming-call  │                       │
│                     └──────────────────┘                        │
└─────────────────────────────────────────────────────────────────┘
```

## Flux d'Appel Vidéo

### 1. User1 Initie l'Appel

```
User1 clique "Appel Vidéo"
       ↓
VideoCallNew.jsx s'ouvre
       ↓
Émet: "initiate-call" {
  conversationId: "xxx",
  callType: "video"
}
       ↓
Serveur valide et envoie à User2
```

### 2. User2 Reçoit la Notification

```
Serveur reçoit "initiate-call"
       ↓
1. Récupère conversation ID
2. Vérifie permissions
3. Trouve otherParticipantId
4. Vérifie User2 est connecté
       ↓
Envoie "incoming-call" à User2:
{
  fromUserId: "user1Id",
  fromUsername: "User1",
  conversationId: "xxx",
  callType: "video"
}
       ↓
User2 reçoit notification
(AudioCall l'ignore, VideoCallNew l'affiche)
```

### 3. User2 Accepte

```
User2 clique "Accepter"
       ↓
VideoCallNew commence initialisation:
1. Demande accès caméra/micro
2. Émet: "answer-call" {
     conversationId: "xxx",
     toUserId: "user1Id"  ← IMPORTANT!
   }
3. Crée PeerConnection
4. Attend offer de User1
       ↓
Serveur envoie "call-answered" à User1
```

### 4. Échange WebRTC: OFFER

```
User1 VideoCallNew crée PeerConnection
       ↓
1. Ajoute ses tracks (vidéo/audio)
2. Crée offer
3. Définit comme localDescription
4. Émet: "offer" {
     conversationId: "xxx",
     sdp: offer,
     toUserId: "user2Id"  ← DESTINATION!
   }
       ↓
Serveur reçoit event "offer"
  - Récupère toUserId
  - Cherche socket de User2
  - Envoie offer à User2
       ↓
User2 reçoit "offer"
  - Récupère sdp (remote description)
  - Crée answer
  - Émet: "answer" {
      conversationId: "xxx",
      sdp: answer,
      toUserId: "user1Id"
    }
```

### 5. Échange WebRTC: ANSWER

```
User2 envoie answer (voir étape 4)
       ↓
Serveur route answer vers User1
       ↓
User1 reçoit "answer"
  - Définit answer comme remoteDescription
       ↓
USER1 ET USER2 ÉCHANGENT ICE CANDIDATES
(processus continu pendant la connexion)
```

### 6. ICE Candidates

```
Pendant que User1 et User2 négocient la connexion:
  
User1 découvre ses addresses locales/publiques:
  ↓
  Émet: "ice-candidate" {
    conversationId: "xxx",
    candidate: iceCandidate,
    toUserId: "user2Id"
  }
  ↓
Serveur route vers User2
  ↓
User2 ajoute candidate à sa PeerConnection

(Répétition bidirectionnelle)
```

### 7. Connexion P2P Établie

```
Une fois que offer/answer/candidates sont échangés:

RTCPeerConnection établit tunnels:
  ├─ Audio stream bidirectionnel
  ├─ Vidéo stream bidirectionnel
  └─ Chiffrement automatique DTLS-SRTP

Les utilisateurs se voient/s'entendent
directement P2P (pas par serveur)
```

## Flux d'Appel Vocal

Identique au flux vidéo mais:
- `callType: "audio"` au lieu de `"video"`
- `getUserMedia` sans `video: true`
- Interface simplifiée (AudioCall.jsx)

## Points Clés de l'Architecture

### 1. Signaling vs Media
```
SIGNALING (par serveur Socket.io):
  - Établir l'appel (initiate-call)
  - Faire les présentations (offer/answer)
  - Échange adresses réseau (ICE candidates)

MEDIA (Direct P2P):
  - Vidéo/Audio
  - Chiffré end-to-end
  - Pas passé par serveur
```

### 2. Routing Correct (LA FIX!)

**AVANT** (Bug):
```javascript
socket.on("offer", ({ fromUserId }) => {
  const targetSocket = users[fromUserId];
  // ❌ Cherche socket de l'APPELANT
  // ❌ Envoie offer à soi-même!
});
```

**APRÈS** (Fixé):
```javascript
socket.on("offer", ({ toUserId }) => {
  const targetSocket = users[toUserId];
  // ✅ Cherche socket du DESTINATAIRE
  // ✅ Envoie offer au bon endroit!
});
```

### 3. Filtrage par Type d'Appel

**AudioCall.jsx:**
```javascript
socket.on("incoming-call", ({ callType }) => {
  if (callType !== "audio") return;
  // Ignore appels vidéo
});
```

**VideoCallNew.jsx:**
```javascript
socket.on("incoming-call", ({ callType }) => {
  if (callType !== "video") return;
  // Ignore appels vocaux
});
```

## Sécurité WebRTC

### DTLS-SRTP (par défaut)
- DTLS (Datagram TLS) = chiffrage du handshake
- SRTP (Secure RTP) = chiffrage des streams
- Automatique, pas besoin de config

### ICE (Connectivity)
- STUN = trouver adresse publique
- TURN = relayer si NAT bloqué
- Utilisé: serveurs STUN Google (gratuit)

### Permission Navigateur
- Demande explicite pour caméra/micro
- User peut refuser
- Per-domaine, per-protocole HTTPS

## Gestion d'Erreurs

### Erreurs Signaling
```
socket.on("call-error", ({ message }) => {
  // Utilisateur non connecté
  // Pas de permission conversation
  // etc.
});
```

### Erreurs WebRTC
```
pc.oniceconnectionstatechange = () => {
  if (pc.iceConnectionState === 'failed') {
    // Pas de route P2P trouvée
    // Utiliser TURN ou raccrocher
  }
};
```

### Récupération
```
- Timeout après 30s d'appel non répondu
- Auto-disconnect si socket fermée
- Nettoyage tracks/streams
```

## Performance

### Codecs
- Vidéo: VP8 ou VP9 (WebRTC par défaut)
- Audio: Opus (moderne, bon)
- Auto-négocié par navigateurs

### Résolution
- Cible: 1280x720 @ 30fps
- Adaptatif si bande passante faible
- Minimum: 360p viable

### Bande Passante
- Appel vidéo: 1-3 Mbps
- Appel audio: 50-200 kbps
- Basé sur qualité + connexion

## Déploiement

### Requis
- Node.js + Express (pour signaling)
- Socket.io (pour événements temps-réel)
- HTTPS (navigateurs modernes requièrent)
- Port WebSocket ouvert (par défaut 5000)

### Optionnel
- TURN server (pour NAT strictes)
- Compression video (codec H264 vs VP8)
- Jitter buffer (audio quality)

## Limitations Actuelles

### Pas Implémenté
1. **Appels de groupe** : Necessite N peer connections
2. **Partage d'écran** : Nécessite swap vidéo/écran
3. **Enregistrement** : Compliance + permissions difficiles
4. **Stats détaillées** : getStats() RTCPeerConnection

### Pas Supporté
- Appels > 2 personnes
- Chiffrage E2E au-delà de DTLS-SRTP
- Changement réseau pendant appel

## Debugging

### Logs Serveur
```bash
# Démarrer avec logs
DEBUG=* npm run dev

# Vérifier socket connections
socket.on("connect", () => console.log("✅ User connected"));
```

### Logs Client
```javascript
// Console Browser (F12)
// VideoCallNew/AudioCall emettent les états

// WebRTC stats
pc.getStats().then(report => {
  report.forEach(stats => {
    console.log(stats.type, stats);
  });
});
```

### Outils Chrome
```
DevTools → Network → WS (WebSocket)
  ↓
Voir tous les messages socket.io
  ↓
Vérifier payload des offer/answer
```

## Ressources Utiles

- [MDN WebRTC](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [Socket.io Docs](https://socket.io/docs/)
- [WebRTC Stats API](https://www.w3.org/TR/webrtc-stats/)
- [STUN/TURN Expliqué](https://www.html5rocks.com/en/tutorials/webrtc/infrastructure/)

---

**Dernière mise à jour** : Décembre 2025
**Version** : 2.0.0

// src/components/__tests__/CallsIntegration.test.md
# 📞 TEST D'INTÉGRATION DES APPELS

## ✅ Checklist de test avant déploiement

### Prérequis
- [ ] Deux instances du navigateur ouvertes (ou deux onglets avec comptes différents)
- [ ] Serveur backend en cours d'exécution sur le port 5000
- [ ] Frontend en cours d'exécution sur le port 5173
- [ ] Deux utilisateurs créés et authentifiés
- [ ] Une conversation privée créée entre les deux utilisateurs
- [ ] Permissions microphone/caméra acceptées par le navigateur

### Test 1: Appel Vidéo Basic
**Objectif** : Vérifier que user1 peut appeler user2 en vidéo et que user2 reçoit l'appel

**Étapes** :
1. User1 : Ouvrir conversation avec User2
2. User1 : Cliquer sur l'icône vidéo (Video)
3. **✓ Attendu** : Écran VideoCallNew s'ouvre
4. **✓ Attendu** : Status affiche "Initialisation..."
5. **✓ Attendu** : Caméra locale s'active (vidéo locale visible)
6. User2 : Vérifier qu'il reçoit notification "Appel entrant"
7. **✓ Attendu** : Notification avec boutons "Accepter" et "Refuser"
8. User2 : Cliquer "Accepter"
9. **✓ Attendu** : Caméra User2 s'active
10. **✓ Attendu** : Vidéo User1 s'affiche chez User2 (feed distant)
11. **✓ Attendu** : Vidéo User2 s'affiche chez User1
12. **✓ Attendu** : Chronomètre démarre chez les deux
13. **✓ Attendu** : Audio bidirectionnel fonctionne
14. User1 : Cliquer "Raccrocher"
15. **✓ Attendu** : Appel se termine chez les deux
16. **✓ Attendu** : Écrans se ferment

### Test 2: Appel Vidéo - Refus
**Objectif** : Vérifier que user2 peut refuser l'appel

**Étapes** :
1. User1 : Cliquer l'icône vidéo
2. User2 : Cliquer "Refuser" dans la notification
3. **✓ Attendu** : User1 reçoit "Appel refusé ❌"
4. **✓ Attendu** : Écrans se ferment
5. **✓ Attendu** : Caméras s'arrêtent

### Test 3: Appel Vocal Basic
**Objectif** : Vérifier que l'appel vocal fonctionne (audio uniquement)

**Étapes** :
1. User1 : Ouvrir conversation avec User2
2. User1 : Cliquer sur l'icône téléphone (Phone)
3. **✓ Attendu** : Écran AudioCall s'ouvre
4. **✓ Attendu** : Caméra NE s'active PAS (audio seulement)
5. **✓ Attendu** : Microphone s'active
6. User2 : Reçoit notification "Appel vocal de User1"
7. User2 : Cliquer "Accepter"
8. **✓ Attendu** : Audio bidirectionnel
9. **✓ Attendu** : Chronomètre démarre
10. User1 : Tester sourdine (Micro devrait montrer "Micro coupé")
11. User1 : Cliquer "Raccrocher"
12. **✓ Attendu** : Appel se termine

### Test 4: Appel Vidéo - Acceptation avant initialisation
**Objectif** : Vérifier la robustesse si User2 accepte très rapidement

**Étapes** :
1. User1 : Cliquer vidéo
2. User2 : Cliquer "Accepter" avant même que la notification complète s'affiche
3. **✓ Attendu** : Les deux vidéos s'affichent correctement quand même
4. **✓ Attendu** : Pas d'erreur dans la console

### Test 5: Contrôles Audio/Vidéo
**Objectif** : Vérifier que les contrôles pendant l'appel fonctionnent

**Étapes pendant un appel vidéo** :
1. User1 : Cliquer "Couper micro"
2. **✓ Attendu** : Bouton devient rouge, label change
3. **✓ Attendu** : User2 n'entend plus User1
4. User1 : Cliquer à nouveau
5. **✓ Attendu** : Audio réactivé
6. User1 : Cliquer "Couper caméra"
7. **✓ Attendu** : Caméra s'éteint (écran noir)
8. User1 : Cliquer à nouveau
9. **✓ Attendu** : Caméra se réactive

### Test 6: Changement d'orientation (Mobile)
**Objectif** : Vérifier responsivité sur mobile

**Étapes** :
1. Ouvrir sur téléphone en portrait
2. Lancer appel vidéo
3. Tourner en paysage
4. **✓ Attendu** : Interface s'ajuste correctement
5. **✓ Attendu** : Vidéos restent visibles

### Test 7: Gestion de la déconnexion
**Objectif** : Vérifier que l'app gère les déconnexions réseau

**Étapes** :
1. Lancer appel vidéo
2. Pendant l'appel : Désactiver le WiFi/Internet
3. **✓ Attendu** : Status change à "Connexion instable..."
4. **✓ Attendu** : Pas de crash
5. Réactiver le réseau
6. **✓ Attendu** : Appel continue (ou erreur claire)

### Test 8: Appel entre conversations différentes
**Objectif** : Vérifier que les appels sont correctement attachés à leurs conversations

**Étapes** :
1. Créer 2 conversations privées
2. User1 : Ouvrir conversation 1, lancer appel avec User2
3. User1 : Pendant l'appel, changer vers conversation 2
4. **✓ Attendu** : Appel continue normalement (n'est pas lié à la UI)
5. User1 : Raccrocher
6. **✓ Attendu** : Appel terminé proprement

## 🐛 Comportements à observer pour les bugs

### Signaux d'alerte
- ❌ User2 ne reçoit PAS la notification d'appel entrant
- ❌ Notification reçue mais pas de boutons "Accepter/Refuser"
- ❌ Vidéo User2 ne s'affiche jamais chez User1
- ❌ Audio cassé ou bruyant (écho, distorsion)
- ❌ Chronomètre ne démarre pas
- ❌ Boutons "Micro"/"Caméra" ne changent pas d'état
- ❌ Erreurs dans console DevTools (F12)
- ❌ Appel ne se termine pas au raccrocher
- ❌ Appel se termine chez User1 mais User2 reste bloqué

### Logs à vérifier en console (F12 → Console)
```
✅ Console Backend devrait afficher:
✅ Socket vidéo connecté: [socket.id]
✅ User authentifié pour vidéo: [userId]
✅ Appel initié vers: [targetUserId]
✅ Offer envoyé à: [targetUserId]
✅ Answer envoyé à: [targetUserId]
✅ Appel accepté: {fromUserId, toUserId}

❌ Si vous voyez:
❌ Token manquant dans handshake.auth
❌ Utilisateur non trouvé
❌ Participant non trouvé
❌ L'utilisateur n'est pas connecté
```

## 📊 Performance à mesurer

- Temps avant réception de notification : < 500ms
- Temps établissement WebRTC : < 3-5 secondes
- Latence audio : < 150ms (perceptible si > 200ms)
- Fluidité vidéo : 30 fps (acceptable 15+ fps)
- Utilisation RAM : < 200MB pour un appel
- Utilisation bande passante : ~1-3 Mbps pour vidéo HD

## 🔐 Sécurité à tester

- [ ] User3 (non autorisé) ne peut pas accéder aux appels des autres
- [ ] Les tokens expirent correctement
- [ ] Les WebSockets fermés gracieusement à la déconnexion

## 📝 Rapport de test

Après avoir complété les tests, noter:
- Navigateur et version
- Système d'exploitation
- Connexion réseau (WiFi/4G/Fibre)
- Qualité vidéo observée
- Latence observée
- Tout bug ou comportement inattendu

#!/usr/bin/env node
/**
 * QUICK START GUIDE - Système d'Appels
 * 
 * Ce fichier documente les fichiers à modifier pour chaque tâche courante
 */

console.log(`
╔════════════════════════════════════════════════════════════════╗
║         APPELS VIDÉO/VOCAUX - QUICK START GUIDE              ║
╚════════════════════════════════════════════════════════════════╝
`);

const tasks = {
  "démarrer": {
    description: "Démarrer le système",
    steps: [
      "Terminal 1: cd Backend && npm run dev",
      "Terminal 2: cd Front && npm run dev",
      "Navigateur: http://localhost:5173"
    ]
  },
  
  "tester-appels": {
    description: "Tester les appels",
    files: ["CALL_TEST_CHECKLIST.md"],
    steps: [
      "Ouvrir deux navigateurs (ou deux onglets privée)",
      "Connecter avec deux comptes différents",
      "Ouvrir conversation privée",
      "Cliquer l'icône Vidéo ou Téléphone",
      "Accepter l'appel de l'autre côté"
    ]
  },
  
  "déboguer": {
    description: "Déboguer un problème",
    files: [
      "GUIDE_APPELS.md (section Dépannage)",
      "ARCHITECTURE.md (section Debugging)"
    ],
    steps: [
      "1. Ouvrir DevTools (F12)",
      "2. Vérifier Console pour erreurs",
      "3. Vérifier Network → WS (WebSocket)",
      "4. Consulter documentation"
    ]
  },
  
  "ajouter-feature": {
    description: "Ajouter une nouvelle fonctionnalité",
    files: {
      backend: "src/socket/videoCall.js",
      frontend_video: "src/components/VideoCallNew.jsx",
      frontend_audio: "src/components/AudioCall.jsx",
      integration: "src/components/ChatWindow.jsx"
    },
    steps: [
      "1. Décider frontend ou backend",
      "2. Modifier le fichier approprié",
      "3. Émettre/recevoir socket events si besoin",
      "4. Tester avec CALL_TEST_CHECKLIST.md",
      "5. Documenter dans le code"
    ]
  },
  
  "fixer-bug": {
    description: "Fixer un bug",
    files: [
      "APPEL_FIXES.md (comprendre bugs précédents)",
      "ARCHITECTURE.md (comprendre le flux)"
    ],
    steps: [
      "1. Reproduire le bug",
      "2. Localiser où ça échoue (backend/frontend)",
      "3. Comprendre le flux (voir ARCHITECTURE.md)",
      "4. Implémenter la correction",
      "5. Tester exhaustivement",
      "6. Documenter le changement"
    ]
  },
  
  "comprendre-code": {
    description: "Comprendre le code existant",
    files: [
      "ARCHITECTURE.md - Pour l'architecture",
      "VideoCallNew.jsx - Pour frontend video",
      "AudioCall.jsx - Pour frontend audio",
      "videoCall.js - Pour backend"
    ],
    steps: [
      "1. Lire ARCHITECTURE.md (10 min)",
      "2. Trace le flux (15 min)",
      "3. Lire le code correspondant (20 min)",
      "4. Faire un appel test (5 min)",
      "5. Observer les logs (5 min)"
    ]
  },
  
  "déployer": {
    description: "Déployer en production",
    files: ["CHANGELOG.md", "README_APPELS.md"],
    steps: [
      "1. Vérifier CHANGELOG.md pour breaking changes",
      "2. Vérifier all tests passent",
      "3. Mettre à jour serveur backend",
      "4. Mettre à jour frontend",
      "5. Tester en production",
      "6. Documenter pour team"
    ]
  },
  
  "former-team": {
    description: "Former l'équipe sur ce système",
    files: [
      "SUMMARY.md (5 min - overview)",
      "GUIDE_APPELS.md (10 min - utilisation)",
      "ARCHITECTURE.md (20 min - deep dive)"
    ],
    steps: [
      "1. Lire SUMMARY.md ensemble",
      "2. Faire un appel test",
      "3. Lire ARCHITECTURE.md",
      "4. Questions et discussion",
      "5. Assigner maintainer"
    ]
  }
};

// Afficher les tâches
Object.entries(tasks).forEach(([task, details]) => {
  console.log(`\n${'━'.repeat(60)}`);
  console.log(`📌 ${task.toUpperCase()}`);
  console.log(`   ${details.description}`);
  
  if (details.files) {
    console.log(`\n   📁 Fichiers:`);
    if (Array.isArray(details.files)) {
      details.files.forEach(f => console.log(`      • ${f}`));
    } else {
      Object.entries(details.files).forEach(([k, v]) => {
        console.log(`      ${k}: ${v}`);
      });
    }
  }
  
  if (details.steps) {
    console.log(`\n   ✅ Étapes:`);
    details.steps.forEach((step, i) => {
      console.log(`      ${i+1}. ${step}`);
    });
  }
});

console.log(`\n${'━'.repeat(60)}\n`);
console.log(`📚 DOCUMENTATION COMPLÈTE:`);
console.log(`
   1. INDEX.md              - Navigation dans la doc
   2. SUMMARY.md            - Résumé global
   3. README_APPELS.md      - Overview du système
   4. GUIDE_APPELS.md       - Guide utilisateur
   5. ARCHITECTURE.md       - Architecture technique
   6. APPEL_FIXES.md        - Bugs et fixes
   7. CHANGELOG.md          - Historique complet
   8. CALL_TEST_CHECKLIST.md - Tests exhaustifs
\n`);

console.log(`🚀 DÉMARRAGE RAPIDE:`);
console.log(`
   npm run dev              # Backend + Frontend
   # Ouvrir: http://localhost:5173
   # Suivre: CALL_TEST_CHECKLIST.md
\n`);

console.log(`💡 TIPS:`);
console.log(`
   • Toujours lire ARCHITECTURE.md avant de modifier
   • Tester avec CALL_TEST_CHECKLIST.md
   • Documenter dans le code et le commit
   • Vérifier DevTools Console pendant test (F12)
   • Socket.io logs: voir Network → WS tab
\n`);

console.log(`📞 SOUTIEN:`);
console.log(`
   Problème?                → GUIDE_APPELS.md (Dépannage)
   Comprendre le système?   → ARCHITECTURE.md
   Vérifier changements?    → CHANGELOG.md
   Tester?                  → CALL_TEST_CHECKLIST.md
\n`);

console.log(`✨ Prêt à commencer? Lisez SUMMARY.md!\n`);

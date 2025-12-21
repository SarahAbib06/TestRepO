// src/components/VideoCall.jsx
import { useEffect, useRef, useState } from "react";
import { useAppel } from "../context/AppelContext";
import { useAuth } from "../hooks/useAuth";

export default function VideoCall() {
  const { user } = useAuth();
  const { currentCall, endCall, socket: globalSocket, callType, stopRingtone, callAccepted, setCallAccepted } = useAppel();
  
  const [status, setStatus] = useState("Initialisation...");
  const [isMuted, setIsMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [isPeerConnected, setIsPeerConnected] = useState(false);

  const pcRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(new MediaStream());
  const pendingIceCandidatesRef = useRef([]);
  const isInitializedRef = useRef(false);

  if (!currentCall || callType !== 'video') {
    return null;
  }

  const cleanupResources = () => {
    console.log("🔴 Cleanup ressources");
    
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }

    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;

    pendingIceCandidatesRef.current = [];
    isInitializedRef.current = false;
  };

  const handleEndCall = () => {
    console.log("📞 Fin appel");
    if (globalSocket?.connected && currentCall?.targetUserId) {
      globalSocket.emit("hang-up", {
        conversationId: currentCall.conversation?._id,
        toUserId: currentCall.targetUserId
      });
    }
    cleanupResources();
    stopRingtone();
    endCall();
  };

  const createPeerConnection = () => {
    console.log("🔗 Création PeerConnection");
    
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
        { urls: "stun:stun3.l.google.com:19302" },
        { urls: "stun:stun4.l.google.com:19302" }
      ]
    });
    
    // Ajouter les tracks locaux
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
        console.log("✅ Track local ajouté:", track.kind, "- ID:", track.id);
      });
    }

    // Écouter les tracks distantes
    pc.ontrack = (event) => {
      console.log("🎬 *** TRACK DISTANT REÇU ***", event.track.kind);
      if (event.streams && event.streams[0]) {
        remoteStreamRef.current.getTracks().forEach(t => remoteStreamRef.current.removeTrack(t));
        event.streams[0].getTracks().forEach(t => {
          console.log("➕ Ajout track distant:", t.kind);
          remoteStreamRef.current.addTrack(t);
        });
      }
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current;
      }
      setIsPeerConnected(true);
      setStatus(`✅ Connecté avec ${currentCall.targetUsername}`);
      console.log("🎉 PeerConnection ÉTABLIE - vidéo distante REÇUE");
    };

    // ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        console.log("🧊 ICE candidate généré:", event.candidate.candidate.split(" ")[0]);
        if (globalSocket?.connected && currentCall?.targetUserId) {
          globalSocket.emit("ice-candidate", {
            conversationId: currentCall.conversation?._id,
            candidate: event.candidate,
            toUserId: currentCall.targetUserId,
            callId: currentCall.callId
          });
        }
      } else {
        console.log("✅ Fin de la collecte ICE");
      }
    };

    // Signaling state change
    pc.onsignalingstatechange = () => {
      console.log("🔵 Signaling state:", pc.signalingState);
    };

    // Connection state change
    pc.onconnectionstatechange = () => {
      console.log("🟢 Connection state:", pc.connectionState);
      if (pc.connectionState === "failed") {
        console.error("❌ Connection FAILED - Essai de reconnexion...");
      }
    };

    // ICE state change - C'EST LE PLUS IMPORTANT
    pc.oniceconnectionstatechange = () => {
      const iceState = pc.iceConnectionState;
      console.log("🟡 *** ICE CONNECTION STATE ***:", iceState);
      
      if (iceState === "connected" || iceState === "completed") {
        console.log("✅✅✅ ICE CONNECTED - VIDEO DOIT MARCHER MAINTENANT");
        setIsPeerConnected(true);
      } else if (iceState === "checking") {
        console.log("⏳ En train de vérifier les candidats...");
        setStatus("Établissement connexion...");
      } else if (iceState === "disconnected") {
        console.log("⚠️ ICE disconnected");
        setStatus("Connexion perdue...");
      } else if (iceState === "failed") {
        console.error("❌❌❌ ICE CONNECTION FAILED");
        setStatus("Échec connexion - Vérifiez STUN servers");
      } else if (iceState === "closed") {
        console.log("❌ ICE closed");
      }
    };

    // Gatherer state pour debug
    pc.onicegatheringstatechange = () => {
      console.log("🔹 ICE gathering state:", pc.iceGatheringState);
    };

    pcRef.current = pc;
    console.log("🔗 PeerConnection créée et configurée");
    return pc;
  };

  // Setup socket listeners
  useEffect(() => {
    if (!globalSocket) return;

    const handleOffer = async ({ sdp, fromUserId, callId }) => {
      console.log("📨 OFFER reçu de:", fromUserId, "callId:", callId);
      if (callId && currentCall.callId && callId !== currentCall.callId) {
        console.log('⚠️ OFFER pour un autre callId, ignore');
        return;
      }
      
      if (!pcRef.current) {
        console.log("🔗 Création PeerConnection car pas encore créée");
        createPeerConnection();
      }

      try {
        console.log("📥 Définition remoteDescription (OFFER)");
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
        console.log("✅ RemoteDescription définie - SDP type:", sdp.type);
        
        // Traiter TOUS les ICE candidates en attente
        console.log(`🧊 Traitement de ${pendingIceCandidatesRef.current.length} ICE candidates en attente`);
        let addedCount = 0;
        for (const candidate of pendingIceCandidatesRef.current) {
          try {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
            addedCount++;
          } catch (e) {
            console.warn("⚠️ Erreur ajout ICE en attente:", e.message);
          }
        }
        console.log(`✅ ${addedCount}/${pendingIceCandidatesRef.current.length} ICE candidates ajoutés`);
        pendingIceCandidatesRef.current = [];
        
        console.log("📤 Création ANSWER");
        const answer = await pcRef.current.createAnswer();
        await pcRef.current.setLocalDescription(answer);
        
        console.log("📤 Envoi ANSWER");
        globalSocket.emit("answer", {
          conversationId: currentCall.conversation?._id,
          sdp: answer,
          toUserId: fromUserId,
          callId: currentCall.callId
        });
        
        setStatus("Connexion établie - En attente de la vidéo...");
      } catch (error) {
        console.error("❌ Erreur OFFER:", error.message);
        setStatus(`Erreur: ${error.message}`);
      }
    };

    const handleAnswer = async ({ sdp, fromUserId, callId }) => {
      console.log("📥 ANSWER reçu de:", fromUserId, "callId:", callId);
      if (callId && currentCall.callId && callId !== currentCall.callId) {
        console.log('⚠️ ANSWER pour un autre callId, ignore');
        return;
      }
      if (!pcRef.current) {
        console.error("❌ PC pas initialisée pour ANSWER");
        return;
      }

      try {
        console.log("📥 Signaling state AVANT answer:", pcRef.current.signalingState);
        
        if (pcRef.current.signalingState === "have-local-offer") {
          console.log("📥 Définition remoteDescription (ANSWER)");
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
          console.log("✅ RemoteDescription définie - SDP type:", sdp.type);
          
          // Traiter TOUS les ICE candidates en attente
          console.log(`🧊 Traitement de ${pendingIceCandidatesRef.current.length} ICE candidates en attente`);
          let addedCount = 0;
          for (const candidate of pendingIceCandidatesRef.current) {
            try {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
              addedCount++;
            } catch (e) {
              console.warn("⚠️ Erreur ajout ICE en attente:", e.message);
            }
          }
          console.log(`✅ ${addedCount}/${pendingIceCandidatesRef.current.length} ICE candidates ajoutés`);
          pendingIceCandidatesRef.current = [];
          
          console.log("✅✅✅ Connexion WebRTC complètement établie");
        } else {
          console.warn("⚠️ Mauvais signaling state pour ANSWER:", pcRef.current.signalingState);
        }
      } catch (error) {
        console.error("❌ Erreur ANSWER:", error.message);
      }
    };

    const handleIceCandidate = async ({ candidate, fromUserId }) => {
      if (!pcRef.current) {
        console.log("❌ PC pas initialisée pour ICE");
        return;
      }

      try {
        if (pcRef.current.remoteDescription) {
          console.log("✅ Ajout ICE candidate immédiat");
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
          console.log("✅ ICE candidate ajouté avec succès");
        } else {
          console.log("⏳ ICE candidate mis en attente (pas de remoteDescription)");
          pendingIceCandidatesRef.current.push(candidate);
          console.log(`📝 Total candidates en attente: ${pendingIceCandidatesRef.current.length}`);
        }
      } catch (error) {
        console.error("❌ Erreur ajout ICE:", error.message);
      }
    };

    const handleHangUp = () => {
      console.log("📞 Appel raccroché");
      cleanupResources();
      stopRingtone();
      endCall();
    };

    globalSocket.on("offer", handleOffer);
    globalSocket.on("answer", handleAnswer);
    globalSocket.on("ice-candidate", handleIceCandidate);
    globalSocket.on("hang-up", handleHangUp);

    return () => {
      globalSocket.off("offer", handleOffer);
      globalSocket.off("answer", handleAnswer);
      globalSocket.off("ice-candidate", handleIceCandidate);
      globalSocket.off("hang-up", handleHangUp);
    };
  }, [globalSocket, currentCall, stopRingtone, endCall]);

  // Initialisation
  useEffect(() => {
    if (!globalSocket || !currentCall) return;

    // Utiliser conversationId + isInitiator comme clé unique
    const callKey = currentCall.conversation?._id + "-" + currentCall.isInitiator;
    
    if (isInitializedRef.current === callKey) {
      console.log("⚠️ Déjà initialisé pour cet appel vidéo");
      return;
    }

    const init = async () => {
      // Si on est initiateur, attendre l'acceptation distante avant d'envoyer l'OFFER
      if (currentCall.isInitiator && !callAccepted) {
        console.log("⏳ Initiateur - en attente d'acceptation distante...");
        setStatus("En attente d'acceptation...");
        return;
      }

      isInitializedRef.current = callKey;
      
      try {
        // Attendre connexion socket
        if (!globalSocket.connected) {
          await new Promise(resolve => globalSocket.once("connect", resolve));
        }

        // Obtenir le stream
        console.log("🎥 Demande média");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
          audio: { echoCancellation: true }
        });
        
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        console.log("✅ Stream local obtenu");

        // Créer PC
        createPeerConnection();

        // Si on est callee (isInitiator === false) : notifier le serveur qu'on est prêt
        if (!currentCall.isInitiator) {
          try {
            if (globalSocket?.connected) {
              console.log('📨 Callee prêt - envoi answer-call au serveur (video)');
              globalSocket.emit('answer-call', {
                conversationId: currentCall.conversation?._id,
                fromUserId: currentCall.targetUserId,
                callId: currentCall.callId
              });
              setCallAccepted(true);
            }
          } catch (e) {
            console.warn('Erreur émission answer-call depuis callee (video):', e);
          }
        }

        // Si initiateur, envoyer OFFER (seul cas où l'appel a été accepté)
        if (currentCall.isInitiator) {
          console.log("📤 Création OFFER");
          console.log("🔍 Vérification targetUserId:", currentCall.targetUserId);
          
          if (!currentCall.targetUserId) {
            console.error("❌ ERREUR CRITIQUE: targetUserId est undefined dans VideoCall!");
            setStatus("Erreur: ID cible manquant");
            return;
          }
          
          setStatus(`Appel en cours avec ${currentCall.targetUsername}...`);
          
          const offer = await pcRef.current.createOffer({
            offerToReceiveAudio: 1,
            offerToReceiveVideo: 1
          });
          
          await pcRef.current.setLocalDescription(offer);
          
          console.log("📤 Envoi OFFER à:", currentCall.targetUserId);
          globalSocket.emit("offer", {
            conversationId: currentCall.conversation?._id,
            sdp: offer,
            toUserId: currentCall.targetUserId,
            callId: currentCall.callId
          });
        } else {
          console.log("📥 En attente d'OFFER");
          setStatus("En attente de l'appel...");
        }
      } catch (error) {
        console.error("❌ Erreur init:", error);
        setStatus(`Erreur: ${error.message}`);
        isInitializedRef.current = false;
      }
    };

    init();

    return () => cleanupResources();
  }, [currentCall, globalSocket, callAccepted]);

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      background: "#333",
      color: "white",
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column'
    }}>
      <div style={{ padding: "20px", background: "#222", textAlign: "center" }}>
        <h1>Appel Vidéo</h1>
        <p>{status}</p>
      </div>

      <div style={{ display: "flex", gap: "20px", padding: "20px", flex: 1 }}>
        <div style={{ flex: 1, background: "#111", borderRadius: "10px", overflow: "hidden" }}>
          <video ref={localVideoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <div style={{ position: "absolute", bottom: "10px", left: "10px", background: "rgba(0,0,0,0.7)", padding: "10px", borderRadius: "5px" }}>
            Vous
          </div>
        </div>

        <div style={{ flex: 1, background: "#111", borderRadius: "10px", overflow: "hidden" }}>
          {isPeerConnected ? (
            <video ref={remoteVideoRef} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              En attente...
            </div>
          )}
        </div>
      </div>

      <div style={{ padding: "20px", background: "#222", textAlign: "center", display: "flex", gap: "10px", justifyContent: "center" }}>
        <button onClick={handleEndCall} style={{ padding: "10px 20px", background: "#f44336", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}>
          Raccrocher
        </button>
        <button onClick={() => {
          if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks()[0].enabled = !isMuted;
            setIsMuted(!isMuted);
          }
        }} style={{ padding: "10px 20px", background: isMuted ? "#666" : "#2196F3", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" }}>
          {isMuted ? "Micro coupé" : "Micro actif"}
        </button>
      </div>
    </div>
  );
}

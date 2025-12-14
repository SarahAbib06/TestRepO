// src/components/AudioCall.jsx - FINAL CLEAN VERSION
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import socketService from "../services/socketService";
import { Phone, PhoneOff, Mic, MicOff, X } from "lucide-react";

export default function AudioCall({ selectedChat, onClose, incomingCallData }) {
  const { user } = useAuth();
  const [status, setStatus] = useState("✅ Connecté");
  const [incomingCall, setIncomingCall] = useState(null);
  const [inCall, setInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isInitiating, setIsInitiating] = useState(false);

  const socketRef = useRef();
  const pcRef = useRef();
  const localStreamRef = useRef(null);
  const durationIntervalRef = useRef(null);
  const isInitiatorRef = useRef(false);
  const targetUserIdRef = useRef(null);
  const conversationIdRef = useRef(null);

  // ==================== SETUP SOCKET ====================
  useEffect(() => {
    if (!socketService?.socket?.connected) {
      setStatus("❌ Socket non connectée");
      return;
    }

    socketRef.current = socketService.socket;
    console.log("📞 AudioCall monté - Socket:", socketRef.current.id);
    setStatus("✅ Prêt");
    conversationIdRef.current = selectedChat?._id;
    
    // Si c'est un appel entrant, initialiser le state
    if (incomingCallData) {
      console.log("📞 Appel entrant détecté:", incomingCallData);
      setIncomingCall(incomingCallData);
      targetUserIdRef.current = incomingCallData.fromUserId;
    }

    return () => {
      console.log("📞 AudioCall démonté");
    };
  }, [selectedChat?._id, incomingCallData]);

  // ==================== LISTENERS SOCKET ====================
  useEffect(() => {
    if (!socketRef.current) return;

    // Appel initié (confirmé par serveur)
    const onCallInitiated = ({ targetUserId, callType }) => {
      console.log("📞 Appel initié vers:", targetUserId, callType);
      if (callType !== "audio") return;
      targetUserIdRef.current = targetUserId;
      setStatus("📱 En attente de réponse...");
      isInitiatorRef.current = true;
      setupPeerConnectionAsInitiator(targetUserId);
    };

    // Appel entrant reçu
    const onIncomingCall = ({ fromUserId, fromUsername, callType }) => {
      console.log("📞 Appel entrant:", fromUserId, callType);
      if (callType !== "audio") return;
      targetUserIdRef.current = fromUserId;
      setIncomingCall({ fromUserId, fromUsername, callType });
      setStatus(`📞 Appel de ${fromUsername}...`);
    };

    // Appel accepté
    const onCallAnswered = () => {
      console.log("✅ Appel accepté par l'autre");
      setStatus("✅ Appel accepté");
      setInCall(true);
      startDurationTimer();
      if (isInitiatorRef.current && pcRef.current) {
        createAndSendOffer();
      }
    };

    // Recevoir OFFER
    const onOffer = async ({ fromUserId, sdp }) => {
      console.log("📥 OFFER reçu");
      if (isInitiatorRef.current) return;
      targetUserIdRef.current = fromUserId;
      try {
        await setupPeerConnectionAsResponder(fromUserId);
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pcRef.current.createAnswer();
        await pcRef.current.setLocalDescription(answer);
        socketRef.current.emit("answer", {
          conversationId: conversationIdRef.current,
          sdp: answer,
          toUserId: fromUserId
        });
        console.log("📤 ANSWER envoyée");
        setStatus("✅ Appel établi");
        setInCall(true);
        startDurationTimer();
      } catch (err) {
        console.error("❌ Erreur OFFER:", err);
        setStatus("❌ Erreur appel");
      }
    };

    // Recevoir ANSWER
    const onAnswer = async ({ sdp }) => {
      console.log("📥 ANSWER reçu");
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch (err) {
        console.error("❌ Erreur ANSWER:", err);
      }
    };

    // ICE Candidates
    const onIceCandidate = async ({ candidate }) => {
      if (candidate && pcRef.current?.remoteDescription) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error("❌ Erreur ICE:", err);
        }
      }
    };

    // Appel refusé
    const onCallRejected = () => {
      console.log("❌ Appel refusé");
      setStatus("❌ Appel refusé");
      cleanup();
    };

    // Appel raccroché
    const onHangUp = () => {
      console.log("📞 Appel raccroché");
      setStatus("📞 Appel terminé");
      cleanup();
    };

    // Erreur
    const onError = ({ message }) => {
      console.error("❌ Erreur:", message);
      setStatus(`❌ ${message}`);
      cleanup();
    };

    socketRef.current.on("call-initiated", onCallInitiated);
    socketRef.current.on("incoming-call", onIncomingCall);
    socketRef.current.on("call-answered", onCallAnswered);
    socketRef.current.on("offer", onOffer);
    socketRef.current.on("answer", onAnswer);
    socketRef.current.on("ice-candidate", onIceCandidate);
    socketRef.current.on("call-rejected", onCallRejected);
    socketRef.current.on("hang-up", onHangUp);
    socketRef.current.on("call-error", onError);

    return () => {
      socketRef.current?.off("call-initiated", onCallInitiated);
      socketRef.current?.off("incoming-call", onIncomingCall);
      socketRef.current?.off("call-answered", onCallAnswered);
      socketRef.current?.off("offer", onOffer);
      socketRef.current?.off("answer", onAnswer);
      socketRef.current?.off("ice-candidate", onIceCandidate);
      socketRef.current?.off("call-rejected", onCallRejected);
      socketRef.current?.off("hang-up", onHangUp);
      socketRef.current?.off("call-error", onError);
    };
  }, []);

  // ==================== PEER CONNECTION ====================

  const setupPeerConnectionAsInitiator = async (otherUserId) => {
    try {
      console.log("🔧 Setup PC initiateur");
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" }
        ]
      });
      pcRef.current = pc;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      });
      localStreamRef.current = stream;

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        console.log("📥 Track reçu");
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current.emit("ice-candidate", {
            conversationId: conversationIdRef.current,
            candidate: event.candidate,
            toUserId: otherUserId
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        console.log("🔗 ICE:", pc.iceConnectionState);
        if (pc.iceConnectionState === "disconnected" || pc.iceConnectionState === "failed") {
          endCall();
        }
      };

      console.log("✅ PC créée (initiateur)");
    } catch (err) {
      console.error("❌ Erreur setup initiateur:", err);
      setStatus(`❌ Erreur micro: ${err.message}`);
      throw err;
    }
  };

  const setupPeerConnectionAsResponder = async (otherUserId) => {
    try {
      console.log("🔧 Setup PC répondant");
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" }
        ]
      });
      pcRef.current = pc;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      });
      localStreamRef.current = stream;

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        console.log("📥 Track reçu");
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current.emit("ice-candidate", {
            conversationId: conversationIdRef.current,
            candidate: event.candidate,
            toUserId: otherUserId
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        console.log("🔗 ICE:", pc.iceConnectionState);
        if (pc.iceConnectionState === "disconnected" || pc.iceConnectionState === "failed") {
          endCall();
        }
      };

      console.log("✅ PC créée (répondant)");
    } catch (err) {
      console.error("❌ Erreur setup répondant:", err);
      setStatus(`❌ Erreur micro: ${err.message}`);
      throw err;
    }
  };

  const createAndSendOffer = async () => {
    try {
      const offer = await pcRef.current.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false
      });
      await pcRef.current.setLocalDescription(offer);
      socketRef.current.emit("offer", {
        conversationId: conversationIdRef.current,
        sdp: offer,
        toUserId: targetUserIdRef.current
      });
      console.log("📤 OFFER envoyée");
    } catch (err) {
      console.error("❌ Erreur OFFER:", err);
    }
  };

  // ==================== ACTIONS UTILISATEUR ====================

  const startCall = async () => {
    if (!selectedChat?._id || isInitiating) return;
    try {
      setIsInitiating(true);
      setStatus("📱 Appel en cours...");
      socketRef.current.emit("initiate-call", {
        conversationId: selectedChat._id,
        callType: "audio"
      });
      console.log("📞 initiate-call émis");
    } catch (err) {
      console.error("❌ Erreur start:", err);
      setStatus(`❌ ${err.message}`);
      setIsInitiating(false);
    }
  };

  const acceptCall = () => {
    if (!incomingCall) return;
    targetUserIdRef.current = incomingCall.fromUserId;
    isInitiatorRef.current = false;
    socketRef.current.emit("answer-call", {
      conversationId: conversationIdRef.current,
      toUserId: incomingCall.fromUserId
    });
    setIncomingCall(null);
    console.log("✅ Appel accepté");
  };

  const rejectCall = () => {
    if (!incomingCall) return;
    socketRef.current.emit("reject-call", {
      conversationId: conversationIdRef.current,
      toUserId: incomingCall.fromUserId
    });
    setIncomingCall(null);
    setStatus("❌ Appel refusé");
    onClose();
  };

  const toggleMute = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach(t => {
      t.enabled = !t.enabled;
    });
    setIsMuted(!isMuted);
  };

  const endCall = () => {
    cleanup();
    onClose();
  };

  const cleanup = () => {
    if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (targetUserIdRef.current && conversationIdRef.current) {
      socketRef.current.emit("hang-up", {
        conversationId: conversationIdRef.current,
        toUserId: targetUserIdRef.current
      });
    }
    setInCall(false);
    setIncomingCall(null);
    setCallDuration(0);
  };

  const startDurationTimer = () => {
    if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
    durationIntervalRef.current = setInterval(() => {
      setCallDuration(p => p + 1);
    }, 1000);
  };

  const formatDuration = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // ==================== RENDER ====================

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center z-50">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 px-6">
          <h1 className="text-3xl font-bold text-white">🎙️ Appel</h1>
          <button onClick={onClose} className="text-white hover:bg-white/20 p-2 rounded-full">
            <X size={24} />
          </button>
        </div>

        {/* Status */}
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 mb-8 text-white text-center">
          <p className="text-lg mb-2">{status}</p>
          {selectedChat && <p className="text-sm opacity-80">{selectedChat.name || selectedChat.groupName}</p>}
          {inCall && <p className="text-3xl font-bold mt-4">⏱️ {formatDuration(callDuration)}</p>}
        </div>

        {/* Incoming Call */}
        {incomingCall && !inCall && (
          <div className="bg-white/20 backdrop-blur-md rounded-3xl p-8 mb-8 text-white text-center animate-pulse">
            <p className="text-2xl mb-4">📞 Appel entrant</p>
            <p className="text-lg mb-8 opacity-90">{incomingCall.fromUsername} vous appelle</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={acceptCall}
                className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-8 rounded-full transition transform hover:scale-105 flex items-center gap-2"
              >
                <Phone size={20} /> Accepter
              </button>
              <button
                onClick={rejectCall}
                className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-full transition transform hover:scale-105 flex items-center gap-2"
              >
                <PhoneOff size={20} /> Refuser
              </button>
            </div>
          </div>
        )}

        {/* Controls During Call */}
        {inCall ? (
          <div className="flex gap-4 justify-center px-6">
            <button
              onClick={toggleMute}
              className={`${isMuted ? "bg-red-500" : "bg-blue-500"} hover:opacity-90 text-white font-bold py-3 px-6 rounded-full transition transform hover:scale-105 flex items-center gap-2`}
            >
              {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
              {isMuted ? "Muet" : "Son"}
            </button>
            <button
              onClick={endCall}
              className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-full transition transform hover:scale-105 flex items-center gap-2"
            >
              <PhoneOff size={20} /> Raccrocher
            </button>
          </div>
        ) : !incomingCall ? (
          // Start Call Button
          <button
            onClick={startCall}
            disabled={!selectedChat || isInitiating}
            className="w-full mx-6 bg-green-500 hover:bg-green-600 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-full transition transform hover:scale-105 flex items-center justify-center gap-2"
          >
            <Phone size={24} />
            {isInitiating ? "Appel en cours..." : "Démarrer appel"}
          </button>
        ) : null}
      </div>
    </div>
  );
}

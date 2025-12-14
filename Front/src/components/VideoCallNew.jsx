import { useEffect, useRef, useState } from "react";
import socketService from "../services/socketService";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, X } from "lucide-react";

export default function VideoCallNew({ selectedChat, onClose, incomingCallData }) {
  const [status, setStatus] = useState("✅ Connecté");
  const [incomingCall, setIncomingCall] = useState(null);
  const [inCall, setInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isInitiating, setIsInitiating] = useState(false);

  const socketRef = useRef();
  const pcRef = useRef();
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const durationIntervalRef = useRef(null);
  const isInitiatorRef = useRef(false);
  const targetUserIdRef = useRef(null);
  const conversationIdRef = useRef(null);

  useEffect(() => {
    if (!socketService?.socket?.connected) {
      setStatus("❌ Socket non connectée");
      return;
    }
    socketRef.current = socketService.socket;
    console.log("📹 VideoCallNew monté");
    conversationIdRef.current = selectedChat?._id;
    
    // Si c'est un appel entrant, initialiser le state
    if (incomingCallData) {
      console.log("📹 Appel entrant vidéo détecté:", incomingCallData);
      setIncomingCall(incomingCallData);
      targetUserIdRef.current = incomingCallData.fromUserId;
    }
    
    return () => console.log("📹 VideoCallNew démonté");
  }, [selectedChat?._id, incomingCallData]);

  useEffect(() => {
    if (!socketRef.current) return;

    const onCallInitiated = ({ targetUserId, callType }) => {
      if (callType !== "video") return;
      console.log("📹 call-initiated");
      targetUserIdRef.current = targetUserId;
      isInitiatorRef.current = true;
      setStatus("📱 En attente de réponse...");
      setupPeerConnectionAsInitiator(targetUserId);
    };

    const onIncomingCall = ({ fromUserId, fromUsername, callType }) => {
      if (callType !== "video") return;
      console.log("📹 incoming-call de", fromUserId);
      targetUserIdRef.current = fromUserId;
      setIncomingCall({ fromUserId, fromUsername, callType });
      setStatus(`📞 Appel de ${fromUsername}...`);
    };

    const onCallAnswered = () => {
      console.log("✅ call-answered");
      setStatus("✅ Appel accepté");
      setInCall(true);
      startDurationTimer();
      if (isInitiatorRef.current) {
        createAndSendOffer();
      }
    };

    const onOffer = async ({ fromUserId, sdp }) => {
      console.log("📥 offer");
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
        console.log("📤 answer");
        setStatus("✅ Appel établi");
        setInCall(true);
        startDurationTimer();
      } catch (err) {
        console.error("❌ offer error:", err);
        setStatus("❌ Erreur appel");
      }
    };

    const onAnswer = async ({ sdp }) => {
      console.log("📥 answer");
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch (err) {
        console.error("❌ answer error:", err);
      }
    };

    const onIceCandidate = async ({ candidate }) => {
      if (candidate && pcRef.current?.remoteDescription) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error("❌ ICE error:", err);
        }
      }
    };

    const onCallRejected = () => {
      console.log("❌ call-rejected");
      setStatus("❌ Appel refusé");
      cleanup();
    };

    const onHangUp = () => {
      console.log("📹 hang-up");
      setStatus("📹 Appel terminé");
      cleanup();
    };

    const onError = ({ message }) => {
      console.error("❌ Error:", message);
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
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        console.log("📥 Track");
        if (remoteVideoRef.current && event.streams[0]) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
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

      console.log("✅ PC (initiateur)");
    } catch (err) {
      console.error("❌ Setup init:", err);
      setStatus(`❌ Caméra: ${err.message}`);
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
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        console.log("📥 Track");
        if (remoteVideoRef.current && event.streams[0]) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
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

      console.log("✅ PC (répondant)");
    } catch (err) {
      console.error("❌ Setup resp:", err);
      setStatus(`❌ Caméra: ${err.message}`);
      throw err;
    }
  };

  const createAndSendOffer = async () => {
    try {
      const offer = await pcRef.current.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true
      });
      await pcRef.current.setLocalDescription(offer);
      socketRef.current.emit("offer", {
        conversationId: conversationIdRef.current,
        sdp: offer,
        toUserId: targetUserIdRef.current
      });
      console.log("📤 offer");
    } catch (err) {
      console.error("❌ offer:", err);
    }
  };

  const startCall = async () => {
    if (!selectedChat?._id || isInitiating) return;
    try {
      setIsInitiating(true);
      setStatus("📱 Appel en cours...");
      socketRef.current.emit("initiate-call", {
        conversationId: selectedChat._id,
        callType: "video"
      });
      console.log("📹 initiate-call");
    } catch (err) {
      console.error("❌ start:", err);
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
    console.log("✅ Accepté");
  };

  const rejectCall = () => {
    if (!incomingCall) return;
    socketRef.current.emit("reject-call", {
      conversationId: conversationIdRef.current,
      toUserId: incomingCall.fromUserId
    });
    setIncomingCall(null);
    setStatus("❌ Refusé");
    onClose();
  };

  const toggleMute = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach(t => {
      t.enabled = !t.enabled;
    });
    setIsMuted(!isMuted);
  };

  const toggleCamera = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getVideoTracks().forEach(t => {
      t.enabled = !t.enabled;
    });
    setCameraOff(!cameraOff);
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

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col z-50">
      {/* Header */}
      <div className="flex justify-between items-center p-6 bg-black/30 backdrop-blur-md border-b border-white/10">
        <div>
          <h1 className="text-2xl font-bold text-white">🎥 Appel vidéo</h1>
          <p className="text-sm text-gray-300 mt-1">{status}</p>
        </div>
        <button onClick={onClose} className="text-gray-300 hover:text-white hover:bg-white/10 p-2 rounded-full">
          <X size={24} />
        </button>
      </div>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        {/* Incoming Call */}
        {incomingCall && !inCall && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-8 text-center text-white animate-pulse">
              <p className="text-4xl mb-4">📹</p>
              <p className="text-2xl font-bold mb-2">Appel vidéo</p>
              <p className="text-lg opacity-90 mb-8">{incomingCall.fromUsername} vous appelle</p>
              <div className="flex gap-3 justify-center">
                <button onClick={acceptCall} className="bg-green-500 hover:bg-green-600 font-bold py-3 px-6 rounded-full transition transform hover:scale-105">
                  Accepter
                </button>
                <button onClick={rejectCall} className="bg-red-500 hover:bg-red-600 font-bold py-3 px-6 rounded-full transition transform hover:scale-105">
                  Refuser
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Videos */}
        {inCall || isInitiating ? (
          <div className="w-full h-full flex gap-3 p-3">
            {/* Remote */}
            <div className="flex-1 relative bg-black rounded-lg overflow-hidden">
              <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
              {inCall && (
                <div className="absolute top-4 right-4 bg-black/70 text-white px-3 py-1 rounded-lg text-sm font-semibold">
                  ⏱️ {formatDuration(callDuration)}
                </div>
              )}
            </div>

            {/* Local PiP */}
            <div className="absolute bottom-6 right-6 w-32 h-32 bg-black rounded-lg overflow-hidden border-2 border-white/20">
              <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            </div>
          </div>
        ) : (
          <button
            onClick={startCall}
            disabled={!selectedChat || isInitiating}
            className="bg-green-500 hover:bg-green-600 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-4 px-8 rounded-full transition transform hover:scale-105 flex items-center gap-2 text-lg"
          >
            <Phone size={28} />
            {isInitiating ? "Appel en cours..." : "Démarrer appel"}
          </button>
        )}
      </div>

      {/* Controls */}
      {inCall && (
        <div className="flex gap-4 justify-center p-6 bg-black/30 backdrop-blur-md border-t border-white/10">
          <button
            onClick={toggleMute}
            className={`${isMuted ? "bg-red-500" : "bg-blue-500"} hover:opacity-90 text-white font-bold py-3 px-6 rounded-full transition transform hover:scale-105 flex items-center gap-2`}
          >
            {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
          <button
            onClick={toggleCamera}
            className={`${cameraOff ? "bg-red-500" : "bg-blue-500"} hover:opacity-90 text-white font-bold py-3 px-6 rounded-full transition transform hover:scale-105 flex items-center gap-2`}
          >
            {cameraOff ? <VideoOff size={20} /> : <Video size={20} />}
          </button>
          <button
            onClick={endCall}
            className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-full transition transform hover:scale-105 flex items-center gap-2"
          >
            <PhoneOff size={20} /> Raccrocher
          </button>
        </div>
      )}
    </div>
  );
}

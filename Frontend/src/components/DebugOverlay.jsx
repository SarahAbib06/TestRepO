// src/components/DebugOverlay.jsx
import React, { useEffect, useState } from 'react';

export default function DebugOverlay({ pc, localStream, remoteStream }) {
  const [stats, setStats] = useState({});
  const [connectionState, setConnectionState] = useState('N/A');
  const [iceState, setIceState] = useState('N/A');
  
  useEffect(() => {
    if (!pc) return;
    
    const updateStates = () => {
      setConnectionState(pc.connectionState);
      setIceState(pc.iceConnectionState);
    };
    
    pc.addEventListener('connectionstatechange', updateStates);
    pc.addEventListener('iceconnectionstatechange', updateStates);
    
    updateStates();
    
    const interval = setInterval(async () => {
      try {
        const statsReport = await pc.getStats();
        const statsObj = {};
        
        statsReport.forEach(report => {
          if (report.type === 'inbound-rtp' || report.type === 'outbound-rtp') {
            statsObj[report.id] = {
              type: report.type,
              kind: report.kind,
              packetsReceived: report.packetsReceived,
              packetsSent: report.packetsSent,
              bytesReceived: report.bytesReceived,
              bytesSent: report.bytesSent,
              framesDecoded: report.framesDecoded,
              framesEncoded: report.framesEncoded
            };
          } else if (report.type === 'candidate-pair' && report.state === 'succeeded') {
            statsObj['candidate-pair'] = {
              state: report.state,
              bytesSent: report.bytesSent,
              bytesReceived: report.bytesReceived
            };
          }
        });
        
        setStats(statsObj);
      } catch (error) {
        console.error('Erreur getStats:', error);
      }
    }, 2000);
    
    return () => {
      clearInterval(interval);
      pc.removeEventListener('connectionstatechange', updateStates);
      pc.removeEventListener('iceconnectionstatechange', updateStates);
    };
  }, [pc]);
  
  if (process.env.NODE_ENV !== 'development') return null;
  
  return (
    <div style={{
      position: 'fixed',
      bottom: 10,
      right: 10,
      background: 'rgba(0,0,0,0.85)',
      color: '#0f0',
      padding: '10px',
      borderRadius: '5px',
      fontSize: '12px',
      fontFamily: 'monospace',
      zIndex: 100000,
      maxWidth: '400px',
      maxHeight: '300px',
      overflow: 'auto',
      border: '1px solid #0f0'
    }}>
      <h4 style={{ margin: '0 0 5px 0', color: '#0f0' }}>🔧 WebRTC Debug</h4>
      
      <div style={{ marginBottom: '5px' }}>
        <strong>Connection:</strong> {connectionState}
      </div>
      <div style={{ marginBottom: '5px' }}>
        <strong>ICE State:</strong> {iceState}
      </div>
      
      <hr style={{ borderColor: '#444', margin: '5px 0' }} />
      
      <div style={{ marginBottom: '5px' }}>
        <strong>Local Tracks:</strong> {localStream?.getTracks().length || 0}
      </div>
      <div style={{ marginBottom: '5px' }}>
        <strong>Remote Tracks:</strong> {remoteStream?.getTracks().length || 0}
      </div>
      
      {Object.keys(stats).length > 0 && (
        <>
          <hr style={{ borderColor: '#444', margin: '5px 0' }} />
          <div style={{ fontSize: '11px' }}>
            <strong>Stats:</strong>
            {Object.entries(stats).map(([key, stat]) => (
              <div key={key} style={{ marginTop: '3px', paddingLeft: '10px' }}>
                <div>{stat.type} ({stat.kind})</div>
                {stat.bytesReceived && (
                  <div>← {Math.round(stat.bytesReceived / 1024)} KB</div>
                )}
                {stat.bytesSent && (
                  <div>→ {Math.round(stat.bytesSent / 1024)} KB</div>
                )}
                {stat.framesDecoded && (
                  <div>Frames decoded: {stat.framesDecoded}</div>
                )}
                {stat.framesEncoded && (
                  <div>Frames encoded: {stat.framesEncoded}</div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
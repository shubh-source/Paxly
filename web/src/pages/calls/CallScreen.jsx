import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { wsService } from '../../services/websocket';
import { getSpace } from '../../services/api';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ]
};

export default function CallScreen() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const initType = params.get('type') || 'video'; // video | voice

  const [callState, setCallState] = useState('idle'); // idle | calling | incoming | connected
  const [callType, setCallType] = useState(initType);
  const [partner, setPartner] = useState(null);
  const [incomingOffer, setIncomingOffer] = useState(null);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [duration, setDuration] = useState(0);

  const localRef = useRef(null);
  const remoteRef = useRef(null);
  const pc = useRef(null);
  const localStream = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    getSpace().then(d => setPartner(d.partner));

    const offs = [
      wsService.on('webrtc_offer', async d => {
        setIncomingOffer(d);
        setCallType(d.call_type);
        setCallState('incoming');
      }),
      wsService.on('webrtc_answer', async d => {
        if (pc.current) {
          await pc.current.setRemoteDescription({ type: d.sdp.type || 'answer', sdp: d.sdp });
        }
      }),
      wsService.on('webrtc_ice', async d => {
        if (pc.current && d.candidate) {
          try {
            await pc.current.addIceCandidate({ candidate: d.candidate, sdpMLineIndex: d.sdpMLineIndex, sdpMid: d.sdpMid });
          } catch {}
        }
      }),
      wsService.on('webrtc_end', () => endCall(false)),
      wsService.on('webrtc_reject', () => { endCall(false); alert('Call rejected.'); }),
    ];
    return () => { offs.forEach(off => off()); cleanup(); };
  }, []);

  const createPC = () => {
    const p = new RTCPeerConnection(ICE_SERVERS);
    p.onicecandidate = e => {
      if (e.candidate) wsService.sendIceCandidate(e.candidate.candidate, e.candidate.sdpMLineIndex, e.candidate.sdpMid);
    };
    p.ontrack = e => {
      if (remoteRef.current) remoteRef.current.srcObject = e.streams[0];
    };
    p.onconnectionstatechange = () => {
      if (p.connectionState === 'connected') {
        setCallState('connected');
        timer.current = setInterval(() => setDuration(d => d + 1), 1000);
      }
    };
    return p;
  };

  const getStream = async (type) => {
    const constraints = type === 'voice'
      ? { audio: true, video: false }
      : { audio: true, video: { facingMode: 'user' } };
    return navigator.mediaDevices.getUserMedia(constraints);
  };

  const startCall = async (type) => {
    setCallType(type);
    setCallState('calling');
    try {
      localStream.current = await getStream(type);
      if (localRef.current) localRef.current.srcObject = localStream.current;
      pc.current = createPC();
      localStream.current.getTracks().forEach(t => pc.current.addTrack(t, localStream.current));
      const offer = await pc.current.createOffer();
      await pc.current.setLocalDescription(offer);
      wsService.sendOffer(offer, type);
    } catch (e) {
      setCallState('idle');
      alert('Could not access camera/microphone.');
    }
  };

  const answerCall = async () => {
    if (!incomingOffer) return;
    setCallState('connecting');
    try {
      localStream.current = await getStream(incomingOffer.call_type);
      if (localRef.current) localRef.current.srcObject = localStream.current;
      pc.current = createPC();
      localStream.current.getTracks().forEach(t => pc.current.addTrack(t, localStream.current));
      await pc.current.setRemoteDescription({ type: 'offer', sdp: incomingOffer.sdp });
      const answer = await pc.current.createAnswer();
      await pc.current.setLocalDescription(answer);
      wsService.sendAnswer(answer);
    } catch {
      endCall(true);
    }
  };

  const endCall = (sendSignal = true) => {
    if (sendSignal) wsService.endCall();
    cleanup();
    setCallState('idle');
    clearInterval(timer.current);
    setDuration(0);
  };

  const cleanup = () => {
    localStream.current?.getTracks().forEach(t => t.stop());
    pc.current?.close();
    pc.current = null;
    localStream.current = null;
  };

  const toggleMute = () => {
    localStream.current?.getAudioTracks().forEach(t => { t.enabled = muted; });
    setMuted(m => !m);
  };

  const toggleCam = () => {
    localStream.current?.getVideoTracks().forEach(t => { t.enabled = camOff; });
    setCamOff(c => !c);
  };

  const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  return (
    <div style={{ height:'100vh', background:'#000', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', position:'relative' }}>
      {/* Remote video */}
      <video ref={remoteRef} autoPlay playsInline style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover', background:'#111' }} />

      {/* Local video (PiP) */}
      {callType === 'video' && (
        <video ref={localRef} autoPlay playsInline muted style={{ position:'absolute', top:20, right:20, width:120, height:160, objectFit:'cover', borderRadius:12, border:'2px solid rgba(255,255,255,0.2)', zIndex:10 }} />
      )}

      {/* Overlay content */}
      <div style={{ position:'relative', zIndex:20, textAlign:'center', color:'#fff' }}>

        {/* IDLE — pick call type */}
        {callState === 'idle' && (
          <div style={{ background:'rgba(0,0,0,0.7)', padding:40, borderRadius:24, backdropFilter:'blur(20px)' }}>
            <div className="avatar" style={{ width:72, height:72, fontSize:'1.6rem', margin:'0 auto 16px' }}>{partner?.name?.[0]?.toUpperCase()}</div>
            <h2 style={{ color:'#fff', marginBottom:6 }}>{partner?.name || 'Partner'}</h2>
            <p style={{ color:'rgba(255,255,255,0.6)', marginBottom:28 }}>Start a call</p>
            <div style={{ display:'flex', gap:16, justifyContent:'center' }}>
              <button onClick={() => startCall('video')} style={{ background:'var(--accent)', border:'none', borderRadius:99, padding:'14px 28px', color:'#0D0D0F', fontWeight:600, cursor:'pointer', fontSize:'0.95rem' }}>📹 Video Call</button>
              <button onClick={() => startCall('voice')} style={{ background:'var(--success)', border:'none', borderRadius:99, padding:'14px 28px', color:'#0D0D0F', fontWeight:600, cursor:'pointer', fontSize:'0.95rem' }}>🎙️ Voice Call</button>
            </div>
            <button onClick={() => nav('/dashboard')} style={{ marginTop:20, background:'none', border:'none', color:'rgba(255,255,255,0.5)', cursor:'pointer', fontSize:'0.9rem' }}>← Back</button>
          </div>
        )}

        {/* CALLING */}
        {callState === 'calling' && (
          <div style={{ background:'rgba(0,0,0,0.7)', padding:40, borderRadius:24, backdropFilter:'blur(20px)' }}>
            <div className="avatar" style={{ width:72, height:72, fontSize:'1.6rem', margin:'0 auto 16px' }}>{partner?.name?.[0]?.toUpperCase()}</div>
            <h2 style={{ color:'#fff', marginBottom:6 }}>{partner?.name}</h2>
            <p style={{ color:'rgba(255,255,255,0.6)', marginBottom:24 }}>Calling...</p>
            <button onClick={() => endCall()} style={{ background:'var(--danger)', border:'none', borderRadius:99, width:60, height:60, fontSize:'1.4rem', cursor:'pointer' }}>📵</button>
          </div>
        )}

        {/* INCOMING */}
        {callState === 'incoming' && (
          <div style={{ background:'rgba(0,0,0,0.8)', padding:40, borderRadius:24, backdropFilter:'blur(20px)' }}>
            <div className="avatar" style={{ width:72, height:72, fontSize:'1.6rem', margin:'0 auto 16px' }}>{incomingOffer?.from_name?.[0]?.toUpperCase()}</div>
            <h2 style={{ color:'#fff', marginBottom:6 }}>{incomingOffer?.from_name}</h2>
            <p style={{ color:'rgba(255,255,255,0.6)', marginBottom:28 }}>{callType === 'video' ? '📹 Incoming video call' : '🎙️ Incoming voice call'}</p>
            <div style={{ display:'flex', gap:24, justifyContent:'center' }}>
              <button onClick={() => { wsService.rejectCall(); setCallState('idle'); }} style={{ background:'var(--danger)', border:'none', borderRadius:99, width:64, height:64, fontSize:'1.5rem', cursor:'pointer' }}>📵</button>
              <button onClick={answerCall} style={{ background:'var(--success)', border:'none', borderRadius:99, width:64, height:64, fontSize:'1.5rem', cursor:'pointer' }}>📞</button>
            </div>
          </div>
        )}

        {/* CONNECTED — controls */}
        {callState === 'connected' && (
          <div style={{ position:'fixed', bottom:32, left:'50%', transform:'translateX(-50%)', display:'flex', gap:16, background:'rgba(0,0,0,0.6)', padding:'16px 24px', borderRadius:99, backdropFilter:'blur(20px)' }}>
            <span style={{ color:'rgba(255,255,255,0.7)', fontSize:'0.85rem', alignSelf:'center' }}>{fmt(duration)}</span>
            <button onClick={toggleMute} style={{ background: muted ? 'var(--danger)' : 'rgba(255,255,255,0.15)', border:'none', borderRadius:99, width:50, height:50, fontSize:'1.2rem', cursor:'pointer' }}>{muted ? '🔇' : '🎙️'}</button>
            {callType === 'video' && <button onClick={toggleCam} style={{ background: camOff ? 'var(--danger)' : 'rgba(255,255,255,0.15)', border:'none', borderRadius:99, width:50, height:50, fontSize:'1.2rem', cursor:'pointer' }}>{camOff ? '📵' : '📹'}</button>}
            <button onClick={() => endCall()} style={{ background:'var(--danger)', border:'none', borderRadius:99, width:50, height:50, fontSize:'1.2rem', cursor:'pointer' }}>📵</button>
          </div>
        )}
      </div>
    </div>
  );
}

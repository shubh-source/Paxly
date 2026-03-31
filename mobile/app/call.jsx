import { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, mediaDevices, RTCView } from 'react-native-webrtc';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '../src/context/AuthContext';
import { getSpace } from '../src/services/api';
import { WS_BASE } from '../src/services/api';
import { C } from '../src/utils/theme';

const ICE = { iceServers: [{ urls:'stun:stun.l.google.com:19302' }, { urls:'stun:stun1.l.google.com:19302' }] };

export default function CallScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [state, setState] = useState('idle'); // idle|calling|incoming|connected
  const [callType, setCallType] = useState('video');
  const [partner, setPartner] = useState(null);
  const [incoming, setIncoming] = useState(null);
  const [localStream, setLocal] = useState(null);
  const [remoteStream, setRemote] = useState(null);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [duration, setDuration] = useState(0);
  const pc = useRef(null);
  const ws = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    getSpace().then(d => setPartner(d.partner));
    connectWS();
    return () => { ws.current?.close(); cleanup(); clearInterval(timer.current); };
  }, []);

  const connectWS = async () => {
    const token = await SecureStore.getItemAsync('ros_token');
    const w = new WebSocket(`${WS_BASE}/ws?token=${token}`);
    w.onmessage = async e => {
      const d = JSON.parse(e.data);
      if (d.type === 'webrtc_offer')   { setIncoming(d); setCallType(d.call_type); setState('incoming'); }
      if (d.type === 'webrtc_answer')  { await pc.current?.setRemoteDescription(new RTCSessionDescription(d.sdp)); }
      if (d.type === 'webrtc_ice')     { try { await pc.current?.addIceCandidate(new RTCIceCandidate({ candidate:d.candidate, sdpMLineIndex:d.sdpMLineIndex, sdpMid:d.sdpMid })); } catch {} }
      if (d.type === 'webrtc_end')     endCall(false);
      if (d.type === 'webrtc_reject')  { endCall(false); Alert.alert('Call rejected'); }
    };
    ws.current = w;
  };

  const wsSend = (data) => { if (ws.current?.readyState===1) ws.current.send(JSON.stringify(data)); };

  const getStream = async (type) => {
    return mediaDevices.getUserMedia({ audio:true, video: type==='voice' ? false : { facingMode:'user' } });
  };

  const createPC = () => {
    const p = new RTCPeerConnection(ICE);
    p.onicecandidate = e => { if (e.candidate) wsSend({ type:'webrtc_ice', candidate:e.candidate.candidate, sdpMLineIndex:e.candidate.sdpMLineIndex, sdpMid:e.candidate.sdpMid }); };
    p.ontrack = e => setRemote(e.streams[0]);
    p.onconnectionstatechange = () => {
      if (p.connectionState === 'connected') {
        setState('connected');
        timer.current = setInterval(() => setDuration(d=>d+1), 1000);
      }
    };
    return p;
  };

  const startCall = async (type) => {
    setCallType(type); setState('calling');
    try {
      const stream = await getStream(type);
      setLocal(stream);
      pc.current = createPC();
      stream.getTracks().forEach(t => pc.current.addTrack(t, stream));
      const offer = await pc.current.createOffer();
      await pc.current.setLocalDescription(offer);
      wsSend({ type:'webrtc_offer', sdp:offer, call_type:type });
    } catch { setState('idle'); Alert.alert('Error','Cannot access camera/microphone.'); }
  };

  const answerCall = async () => {
    setState('connecting');
    try {
      const stream = await getStream(incoming.call_type);
      setLocal(stream);
      pc.current = createPC();
      stream.getTracks().forEach(t => pc.current.addTrack(t, stream));
      await pc.current.setRemoteDescription(new RTCSessionDescription(incoming.sdp));
      const answer = await pc.current.createAnswer();
      await pc.current.setLocalDescription(answer);
      wsSend({ type:'webrtc_answer', sdp:answer });
    } catch { endCall(true); }
  };

  const endCall = (send=true) => {
    if (send) wsSend({ type:'webrtc_end' });
    cleanup(); setState('idle'); clearInterval(timer.current); setDuration(0);
  };

  const cleanup = () => {
    localStream?.getTracks().forEach(t=>t.stop());
    pc.current?.close(); pc.current=null; setLocal(null); setRemote(null);
  };

  const fmt = d => `${String(Math.floor(d/60)).padStart(2,'0')}:${String(d%60).padStart(2,'0')}`;

  return (
    <SafeAreaView style={s.container}>
      {remoteStream && <RTCView streamURL={remoteStream.toURL()} style={s.remoteVideo} objectFit="cover" />}
      {localStream && callType==='video' && <RTCView streamURL={localStream.toURL()} style={s.localVideo} objectFit="cover" mirror />}

      <View style={s.overlay}>
        {state === 'idle' && (
          <View style={s.callBox}>
            <View style={s.avatar}><Text style={{ color:C.bg, fontSize:'1.5rem' }}>{partner?.name?.[0]}</Text></View>
            <Text style={s.name}>{partner?.name || 'Partner'}</Text>
            <Text style={s.sub}>Start a call</Text>
            <View style={{ flexDirection:'row', gap:14, marginTop:20 }}>
              <TouchableOpacity style={[s.callBtn, { backgroundColor:C.accent }]} onPress={() => startCall('video')}><Text style={s.callBtnTxt}>📹 Video</Text></TouchableOpacity>
              <TouchableOpacity style={[s.callBtn, { backgroundColor:C.success }]} onPress={() => startCall('voice')}><Text style={s.callBtnTxt}>🎙️ Voice</Text></TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => router.back()} style={{ marginTop:18 }}><Text style={{ color:'rgba(255,255,255,0.5)', fontSize:14 }}>← Back</Text></TouchableOpacity>
          </View>
        )}

        {state === 'calling' && (
          <View style={s.callBox}>
            <View style={s.avatar}><Text style={{ color:C.bg, fontSize:24 }}>{partner?.name?.[0]}</Text></View>
            <Text style={s.name}>{partner?.name}</Text>
            <Text style={s.sub}>Calling...</Text>
            <TouchableOpacity style={s.endBtn} onPress={() => endCall()}><Text style={{ fontSize:22 }}>📵</Text></TouchableOpacity>
          </View>
        )}

        {state === 'incoming' && (
          <View style={s.callBox}>
            <View style={s.avatar}><Text style={{ color:C.bg, fontSize:24 }}>{incoming?.from_name?.[0]}</Text></View>
            <Text style={s.name}>{incoming?.from_name}</Text>
            <Text style={s.sub}>{callType==='video' ? '📹 Video call' : '🎙️ Voice call'}</Text>
            <View style={{ flexDirection:'row', gap:24, marginTop:20 }}>
              <TouchableOpacity style={[s.endBtn, { backgroundColor:C.danger }]} onPress={() => { wsSend({type:'webrtc_reject'}); setState('idle'); }}><Text style={{ fontSize:22 }}>📵</Text></TouchableOpacity>
              <TouchableOpacity style={[s.endBtn, { backgroundColor:C.success }]} onPress={answerCall}><Text style={{ fontSize:22 }}>📞</Text></TouchableOpacity>
            </View>
          </View>
        )}

        {state === 'connected' && (
          <View style={s.controls}>
            <Text style={{ color:'rgba(255,255,255,0.7)', fontSize:14, marginRight:8 }}>{fmt(duration)}</Text>
            <TouchableOpacity style={[s.ctrlBtn, muted&&{backgroundColor:C.danger}]} onPress={() => { localStream?.getAudioTracks().forEach(t=>{t.enabled=muted;}); setMuted(m=>!m); }}><Text style={{ fontSize:20 }}>{muted?'🔇':'🎙️'}</Text></TouchableOpacity>
            {callType==='video' && <TouchableOpacity style={[s.ctrlBtn, camOff&&{backgroundColor:C.danger}]} onPress={() => { localStream?.getVideoTracks().forEach(t=>{t.enabled=camOff;}); setCamOff(c=>!c); }}><Text style={{ fontSize:20 }}>📹</Text></TouchableOpacity>}
            <TouchableOpacity style={[s.ctrlBtn, {backgroundColor:C.danger}]} onPress={() => endCall()}><Text style={{ fontSize:20 }}>📵</Text></TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:   { flex:1, backgroundColor:'#111' },
  remoteVideo: { position:'absolute', top:0, left:0, right:0, bottom:0 },
  localVideo:  { position:'absolute', top:20, right:20, width:110, height:150, borderRadius:10, borderWidth:2, borderColor:'rgba(255,255,255,0.2)', zIndex:10 },
  overlay:     { flex:1, alignItems:'center', justifyContent:'center', zIndex:20 },
  callBox:     { backgroundColor:'rgba(0,0,0,0.75)', padding:36, borderRadius:24, alignItems:'center', backdropFilter:'blur(20px)' },
  avatar:      { width:68, height:68, borderRadius:34, backgroundColor:C.accent, alignItems:'center', justifyContent:'center', marginBottom:14 },
  name:        { color:'#fff', fontSize:22, fontWeight:'300', marginBottom:4 },
  sub:         { color:'rgba(255,255,255,0.6)', fontSize:15 },
  callBtn:     { borderRadius:99, paddingHorizontal:22, paddingVertical:13, flexDirection:'row', gap:6 },
  callBtnTxt:  { color:'#0D0D0F', fontWeight:'600', fontSize:15 },
  endBtn:      { backgroundColor:'rgba(255,255,255,0.15)', borderRadius:99, width:58, height:58, alignItems:'center', justifyContent:'center' },
  controls:    { position:'absolute', bottom:36, flexDirection:'row', gap:14, backgroundColor:'rgba(0,0,0,0.6)', padding:16, borderRadius:99, alignItems:'center' },
  ctrlBtn:     { backgroundColor:'rgba(255,255,255,0.15)', borderRadius:99, width:48, height:48, alignItems:'center', justifyContent:'center' },
});

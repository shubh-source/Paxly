import { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '../../src/context/AuthContext';
import { getMessages, getSpace, uploadMedia } from '../../src/services/api';
import { API_BASE, WS_BASE } from '../../src/services/api';
import { format } from 'date-fns';
import { C, R, S } from '../../src/utils/theme';

const EMOJIS = ['❤️','😂','😮','😢','🔥','👏'];

export default function ChatTab() {
  const { user } = useAuth();
  const router = useRouter();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [partner, setPartner] = useState(null);
  const [typing, setTyping] = useState(false);
  const [reactTo, setReactTo] = useState(null);
  const wsRef = useRef(null);
  const listRef = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    getSpace().then(d => setPartner(d.partner));
    getMessages().then(setMsgs);
    connectWS();
    return () => wsRef.current?.close();
  }, []);

  const connectWS = async () => {
    const token = await SecureStore.getItemAsync('ros_token');
    const ws = new WebSocket(`${WS_BASE}/ws?token=${token}`);
    ws.onmessage = e => {
      const d = JSON.parse(e.data);
      if (d.type === 'chat_message') setMsgs(p => [...p, d]);
      if (d.type === 'typing' && d.user_id !== user?.id) { setTyping(d.is_typing); }
      if (d.type === 'reaction') setMsgs(p => p.map(m => m.id===d.message_id ? {...m, reactions:{...m.reactions,[d.user_id]:d.emoji}} : m));
    };
    ws.onclose = () => setTimeout(connectWS, 3000);
    wsRef.current = ws;
  };

  const wsSend = (data) => { if (wsRef.current?.readyState === 1) wsRef.current.send(JSON.stringify(data)); };

  const send = () => {
    if (!text.trim()) return;
    wsSend({ type:'chat_message', text:text.trim(), message_type:'text' });
    setText('');
  };

  const sendImg = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes:ImagePicker.MediaTypeOptions.Images, quality:0.7 });
    if (r.canceled) return;
    const asset = r.assets[0];
    const form = new FormData();
    form.append('file', { uri:asset.uri, type:'image/jpeg', name:'photo.jpg' });
    try {
      const { media_url } = await uploadMedia(form);
      wsSend({ type:'chat_message', text:'', message_type:'image', media_url });
    } catch { Alert.alert('Error','Could not upload image.'); }
  };

  const isMe = m => m.sender_id === user?.id;
  const ts   = m => m.timestamp ? format(new Date(m.timestamp), 'h:mm a') : '';

  const renderMsg = ({ item:m }) => (
    <View style={{ alignItems: isMe(m)?'flex-end':'flex-start', marginBottom:10, paddingHorizontal:14 }}>
      <TouchableOpacity onPress={() => setReactTo(reactTo===m.id?null:m.id)}
        style={[s.bubble, isMe(m)?s.bubbleMe:s.bubbleThem]} activeOpacity={0.8}>
        {m.message_type==='image' ? <Image source={{ uri:m.media_url }} style={{ width:200, height:150, borderRadius:8 }} />
        : <Text style={[s.bubbleTxt, isMe(m)&&{color:C.bg}]}>{m.text}</Text>}
        {Object.keys(m.reactions||{}).length>0 && (
          <View style={{ flexDirection:'row', gap:3, marginTop:5 }}>
            {Object.values(m.reactions).map((e,i) => <Text key={i} style={{ fontSize:13 }}>{e}</Text>)}
          </View>
        )}
      </TouchableOpacity>
      {reactTo===m.id && (
        <View style={s.reactionBar}>
          {EMOJIS.map(e => <TouchableOpacity key={e} onPress={() => { wsSend({type:'reaction',message_id:m.id,emoji:e}); setReactTo(null); }}><Text style={{ fontSize:19 }}>{e}</Text></TouchableOpacity>)}
        </View>
      )}
      <Text style={s.ts}>{ts(m)}</Text>
    </View>
  );

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <View style={s.avatar}><Text style={s.avatarTxt}>{partner?.name?.[0]?.toUpperCase()}</Text></View>
        <Text style={s.partnerName}>{partner?.name||'Partner'}</Text>
        <TouchableOpacity onPress={() => router.push('/call')}><Text style={{ fontSize:22 }}>📹</Text></TouchableOpacity>
      </View>
      <KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={80}>
        <FlatList ref={listRef} data={msgs} renderItem={renderMsg} keyExtractor={m=>m.id||String(Math.random())}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated:true })}
          contentContainerStyle={{ paddingTop:12 }}
          ListFooterComponent={typing ? <View style={{ flexDirection:'row', gap:4, padding:12, paddingLeft:20 }}>{[0,1,2].map(i=><View key={i} style={{ width:7,height:7,borderRadius:3.5,backgroundColor:C.muted }} />)}</View> : null}
        />
        <View style={s.inputRow}>
          <TouchableOpacity style={{ padding:8 }} onPress={sendImg}><Text style={{ fontSize:20 }}>📷</Text></TouchableOpacity>
          <TextInput style={s.inp} placeholder="Message..." placeholderTextColor={C.muted} value={text} onChangeText={t=>{setText(t); wsSend({type:'typing',is_typing:true}); clearTimeout(typingTimer.current); typingTimer.current=setTimeout(()=>wsSend({type:'typing',is_typing:false}),1500);}} onSubmitEditing={send} returnKeyType="send" multiline />
          <TouchableOpacity style={[s.sendBtn, !text.trim()&&{opacity:0.4}]} onPress={send} disabled={!text.trim()}><Text style={s.sendTxt}>→</Text></TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:   { flex:1, backgroundColor:C.bg },
  header:      { flexDirection:'row', alignItems:'center', gap:10, padding:14, borderBottomWidth:1, borderBottomColor:C.border, backgroundColor:C.s1 },
  avatar:      { width:34, height:34, borderRadius:17, backgroundColor:C.accent, alignItems:'center', justifyContent:'center' },
  avatarTxt:   { color:C.bg, fontWeight:'600', fontSize:13 },
  partnerName: { color:C.text, fontSize:16, fontWeight:'500', flex:1 },
  bubble:      { maxWidth:'75%', padding:11, borderRadius:14 },
  bubbleMe:    { backgroundColor:C.accent, borderBottomRightRadius:4 },
  bubbleThem:  { backgroundColor:C.s1, borderWidth:1, borderColor:C.border, borderBottomLeftRadius:4 },
  bubbleTxt:   { color:C.text, fontSize:15, lineHeight:22 },
  reactionBar: { flexDirection:'row', gap:7, padding:8, backgroundColor:C.s1, borderRadius:99, borderWidth:1, borderColor:C.border, marginTop:4 },
  ts:          { fontSize:11, color:C.muted, marginTop:2 },
  inputRow:    { flexDirection:'row', alignItems:'flex-end', gap:8, padding:10, borderTopWidth:1, borderTopColor:C.border, backgroundColor:C.s1 },
  inp:         { flex:1, backgroundColor:C.s2, borderWidth:1, borderColor:C.border, borderRadius:20, color:C.text, paddingHorizontal:14, paddingVertical:9, fontSize:15, maxHeight:100 },
  sendBtn:     { backgroundColor:C.accent, borderRadius:20, width:40, height:40, alignItems:'center', justifyContent:'center' },
  sendTxt:     { color:C.bg, fontSize:17, fontWeight:'600' },
});

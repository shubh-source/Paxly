import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, FlatList, TextInput, StyleSheet, SafeAreaView, ScrollView, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { submitMood, getTodayMoods, getMoodHistory, getMemories, deleteMemory, getPlaces, getCategories, askAI } from '../../src/services/api';
import { format, parseISO } from 'date-fns';
import { C, R, S } from '../../src/utils/theme';

const MOODS = [
  { key:'happy',   emoji:'😊', label:'Happy',        color:'#F59E0B' },
  { key:'calm',    emoji:'😌', label:'Calm',         color:'#6EE7B7' },
  { key:'neutral', emoji:'😐', label:'Neutral',      color:'#94A3B8' },
  { key:'low',     emoji:'😔', label:'Low',          color:'#818CF8' },
  { key:'support', emoji:'🤗', label:'Need Support', color:'#F87171' },
];
const getM = k => MOODS.find(m=>m.key===k);

// ── Mood ─────────────────────────────────────────────────────
export function MoodTab() {
  const { user } = useAuth();
  const router = useRouter();
  const [todayMoods, setToday] = useState([]);
  const [sel, setSel] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { getTodayMoods().then(setToday); }, []);

  const myMood      = todayMoods.find(m=>m.user_id===user?.id);
  const partnerMood = todayMoods.find(m=>m.user_id!==user?.id);

  const submit = async () => {
    setLoading(true);
    try { const m = await submitMood(sel, note); setToday(p=>[...p.filter(x=>x.user_id!==user?.id), m]); }
    catch(ex){ Alert.alert('Error',ex.message); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Mood Sync</Text>
        <TouchableOpacity onPress={() => router.push('/mood-history')}><Text style={{ color:C.accent, fontSize:13 }}>History</Text></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding:S.lg }}>
        {partnerMood && (
          <View style={[s.card, { alignItems:'center', marginBottom:18, borderColor:'rgba(201,169,110,0.2)' }]}>
            <Text style={s.cardLabel}>{partnerMood.user_name} is feeling</Text>
            <Text style={{ fontSize:38, marginVertical:8 }}>{getM(partnerMood.mood_type)?.emoji}</Text>
            <Text style={{ color:getM(partnerMood.mood_type)?.color, fontWeight:'600', fontSize:16 }}>{getM(partnerMood.mood_type)?.label}</Text>
            {partnerMood.note ? <Text style={{ color:C.muted, fontStyle:'italic', fontSize:13, marginTop:8 }}>"{partnerMood.note}"</Text> : null}
          </View>
        )}
        {myMood ? (
          <View style={[s.card, { alignItems:'center' }]}>
            <Text style={s.cardLabel}>You shared today</Text>
            <Text style={{ fontSize:38, marginVertical:8 }}>{getM(myMood.mood_type)?.emoji}</Text>
            <Text style={{ color:getM(myMood.mood_type)?.color, fontWeight:'600', fontSize:16 }}>{getM(myMood.mood_type)?.label}</Text>
            {myMood.note ? <Text style={{ color:C.muted, fontStyle:'italic', fontSize:13, marginTop:8 }}>"{myMood.note}"</Text> : null}
          </View>
        ) : (
          <>
            <Text style={{ color:C.text, fontSize:20, fontWeight:'300', marginBottom:16 }}>How are you feeling?</Text>
            <View style={{ flexDirection:'row', flexWrap:'wrap', gap:10, marginBottom:18 }}>
              {MOODS.map(m => (
                <TouchableOpacity key={m.key} onPress={() => setSel(m.key)} style={{ width:'18%', aspectRatio:1, backgroundColor:C.s1, borderWidth:2, borderColor: sel===m.key?m.color:C.border, borderRadius:12, alignItems:'center', justifyContent:'center' }}>
                  <Text style={{ fontSize:26 }}>{m.emoji}</Text>
                  <Text style={{ fontSize:9, color: sel===m.key?m.color:C.muted, marginTop:3, fontWeight:'600', textAlign:'center' }}>{m.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={s.label}>Note (optional)</Text>
            <TextInput style={s.inp} placeholder="e.g. Busy day..." placeholderTextColor={C.muted} value={note} onChangeText={setNote} />
            <TouchableOpacity style={[s.btnP, s.full, !sel&&{opacity:0.4}]} onPress={submit} disabled={!sel||loading}><Text style={s.btnPTxt}>{loading?'Sharing...':'Share Mood'}</Text></TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Memories ─────────────────────────────────────────────────
export function MemoriesTab() {
  const router = useRouter();
  const [memories, setMems] = useState([]);
  useEffect(() => { getMemories().then(setMems); }, []);

  const del = (id) => Alert.alert('Delete?','Remove this memory?',[{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:async()=>{ await deleteMemory(id); setMems(m=>m.filter(x=>x.id!==id)); }}]);

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Memory Vault</Text>
        <TouchableOpacity onPress={() => router.push('/add-memory')} style={{ backgroundColor:C.accent, borderRadius:8, paddingHorizontal:12, paddingVertical:6 }}><Text style={{ color:C.bg, fontSize:13, fontWeight:'600' }}>+ Add</Text></TouchableOpacity>
      </View>
      <FlatList data={memories} keyExtractor={m=>m.id} contentContainerStyle={{ padding:S.lg, gap:14 }}
        renderItem={({ item:m }) => (
          <View style={s.card}>
            {m.image_url && <Image source={{ uri:m.image_url }} style={{ width:'100%', height:180, borderRadius:8, marginBottom:12 }} />}
            <View style={{ flexDirection:'row', justifyContent:'space-between' }}>
              <View style={{ flex:1 }}>
                <Text style={{ color:C.text, fontSize:16, fontWeight:'500', marginBottom:3 }}>{m.title}</Text>
                <Text style={{ color:C.accent, fontSize:12 }}>{m.date ? format(parseISO(m.date),'MMMM d, yyyy') : ''}</Text>
              </View>
              <TouchableOpacity onPress={() => del(m.id)} style={{ padding:4 }}><Text style={{ color:C.muted, fontSize:18 }}>×</Text></TouchableOpacity>
            </View>
            {m.description ? <Text style={{ color:C.muted, fontSize:13, marginTop:8, lineHeight:20 }}>{m.description}</Text> : null}
          </View>
        )}
        ListEmptyComponent={<View style={{ alignItems:'center', marginTop:80 }}><Text style={{ fontSize:40, marginBottom:14 }}>📸</Text><Text style={{ color:C.text, fontSize:18, fontWeight:'300', marginBottom:8 }}>Your first memory awaits</Text><TouchableOpacity style={[s.btnP,{paddingHorizontal:24}]} onPress={() => router.push('/add-memory')}><Text style={s.btnPTxt}>Add Memory</Text></TouchableOpacity></View>}
      />
    </SafeAreaView>
  );
}

// ── Explore ───────────────────────────────────────────────────
export function ExploreTab() {
  const [places, setPlaces] = useState([]);
  const [cats, setCats] = useState([]);
  const [cat, setCat] = useState('cafe');
  const [loading, setLoading] = useState(false);

  useEffect(() => { getCategories().then(setCats); }, []);
  useEffect(() => { setLoading(true); getPlaces(cat).then(setPlaces).finally(() => setLoading(false)); }, [cat]);

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}><Text style={s.headerTitle}>Explore Date Spots</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow:0, paddingVertical:12 }} contentContainerStyle={{ gap:8, paddingHorizontal:14 }}>
        {cats.map(c => (
          <TouchableOpacity key={c.key} onPress={() => setCat(c.key)} style={{ paddingHorizontal:14, paddingVertical:7, borderRadius:99, borderWidth:1, borderColor: cat===c.key?C.accent:C.border, backgroundColor: cat===c.key?'rgba(201,169,110,0.1)':C.s1 }}>
            <Text style={{ color: cat===c.key?C.accent:C.muted, fontSize:13 }}>{c.icon} {c.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <FlatList data={places} keyExtractor={p=>p.id} contentContainerStyle={{ padding:S.lg, gap:14 }} refreshing={loading} onRefresh={() => { setLoading(true); getPlaces(cat).then(setPlaces).finally(()=>setLoading(false)); }}
        renderItem={({ item:p }) => (
          <View style={s.card}>
            {p.image_url && <Image source={{ uri:p.image_url }} style={{ width:'100%', height:160, borderRadius:8, marginBottom:12 }} />}
            <Text style={{ color:C.text, fontSize:16, fontWeight:'500', marginBottom:4 }}>{p.name}</Text>
            <Text style={{ color:C.muted, fontSize:13, marginBottom:6 }}>{p.address}</Text>
            {p.rating && <Text style={{ color:C.muted, fontSize:13, marginBottom:10 }}>⭐ {p.rating}</Text>}
            {p.description && <Text style={{ color:C.muted, fontSize:13, marginBottom:10, lineHeight:19 }}>{p.description}</Text>}
            {p.latitude && <TouchableOpacity style={s.btnP} onPress={() => { const { Linking } = require('react-native'); Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`); }}><Text style={s.btnPTxt}>Open in Maps</Text></TouchableOpacity>}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

// ── AI ────────────────────────────────────────────────────────
export function AITab() {
  const [msgs, setMsgs] = useState([]);
  const [inp, setInp] = useState('');
  const [loading, setLoading] = useState(false);
  const QUICK = ['How can we communicate better?','We had an argument. Any advice?','Show appreciation ideas?','Fun date ideas at home?'];

  const send = async (text) => {
    if (!text.trim() || loading) return;
    const updated = [...msgs, { role:'user', content:text }];
    setMsgs(updated); setInp(''); setLoading(true);
    try { const { reply } = await askAI(updated.map(m=>({role:m.role,content:m.content}))); setMsgs([...updated, { role:'assistant', content:reply }]); }
    catch { setMsgs([...updated, { role:'assistant', content:'Sorry, could not respond.' }]); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={[s.header, { flexDirection:'column', gap:2 }]}><Text style={s.headerTitle}>AI Assistant</Text><Text style={{ color:C.muted, fontSize:11 }}>Private & confidential</Text></View>
      <FlatList data={msgs} keyExtractor={(_,i)=>String(i)} contentContainerStyle={{ padding:14 }}
        ListHeaderComponent={msgs.length===0 ? (
          <View style={{ alignItems:'center', marginTop:32 }}>
            <Text style={{ fontSize:36, marginBottom:10 }}>✨</Text>
            <Text style={{ color:C.text, fontSize:20, fontWeight:'300', marginBottom:6 }}>Relationship Assistant</Text>
            <Text style={{ color:C.muted, fontSize:14, textAlign:'center', marginBottom:22, lineHeight:22 }}>Ask anything about connection and communication.</Text>
            {QUICK.map(q => <TouchableOpacity key={q} style={[s.card, { marginBottom:8, width:'100%' }]} onPress={() => send(q)}><Text style={{ color:C.muted, fontSize:14 }}>{q}</Text></TouchableOpacity>)}
          </View>
        ) : null}
        renderItem={({ item:m }) => (
          <View style={{ alignItems: m.role==='user'?'flex-end':'flex-start', marginBottom:12 }}>
            <View style={{ maxWidth:'82%', padding:11, borderRadius:14, borderBottomRightRadius: m.role==='user'?4:14, borderBottomLeftRadius: m.role==='user'?14:4, backgroundColor: m.role==='user'?C.accent:C.s1, borderWidth: m.role==='user'?0:1, borderColor:C.border }}>
              <Text style={{ color: m.role==='user'?C.bg:C.text, fontSize:15, lineHeight:22 }}>{m.content}</Text>
            </View>
          </View>
        )}
        ListFooterComponent={loading ? <View style={{ flexDirection:'row', gap:5, padding:10 }}>{[0,1,2].map(i=><View key={i} style={{ width:7,height:7,borderRadius:3.5,backgroundColor:C.muted }} />)}</View> : null}
      />
      <View style={s.inputRow}>
        <TextInput style={s.inp} placeholder="Ask anything..." placeholderTextColor={C.muted} value={inp} onChangeText={setInp} onSubmitEditing={() => send(inp)} returnKeyType="send" multiline />
        <TouchableOpacity style={[s.sendBtn, !inp.trim()&&{opacity:0.4}]} onPress={() => send(inp)} disabled={!inp.trim()||loading}><Text style={s.sendTxt}>→</Text></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:   { flex:1, backgroundColor:C.bg },
  header:      { flexDirection:'row', justifyContent:'space-between', alignItems:'center', padding:14, borderBottomWidth:1, borderBottomColor:C.border, backgroundColor:C.s1 },
  headerTitle: { color:C.text, fontSize:17, fontWeight:'500' },
  card:        { backgroundColor:C.s1, borderRadius:R.md, padding:16, borderWidth:1, borderColor:C.border },
  cardLabel:   { color:C.muted, fontSize:12, marginBottom:4 },
  label:       { color:C.muted, fontSize:12, fontWeight:'500', marginBottom:6, marginTop:4 },
  inp:         { flex:1, backgroundColor:C.s2, borderWidth:1, borderColor:C.border, borderRadius:20, color:C.text, paddingHorizontal:14, paddingVertical:9, fontSize:15, maxHeight:100 },
  btnP:        { backgroundColor:C.accent, borderRadius:R.sm, padding:13, alignItems:'center' },
  btnPTxt:     { color:C.bg, fontSize:15, fontWeight:'600' },
  full:        { width:'100%' },
  inputRow:    { flexDirection:'row', alignItems:'flex-end', gap:8, padding:10, borderTopWidth:1, borderTopColor:C.border, backgroundColor:C.s1 },
  sendBtn:     { backgroundColor:C.accent, borderRadius:20, width:40, height:40, alignItems:'center', justifyContent:'center' },
  sendTxt:     { color:C.bg, fontSize:17, fontWeight:'600' },
});

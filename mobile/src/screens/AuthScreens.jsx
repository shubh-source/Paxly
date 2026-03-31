import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, TextInput, ScrollView, KeyboardAvoidingView, Platform, Alert, Share } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '../src/context/AuthContext';
import { register, login, generateInvite, acceptInvite } from '../src/services/api';
import { C, R, S } from '../src/utils/theme';

// ── Welcome ──────────────────────────────────────────────────
export function Welcome() {
  const r = useRouter();
  return (
    <SafeAreaView style={[st.container, { justifyContent:'center', alignItems:'center', padding:S.lg }]}>
      <View style={{ width:64, height:64, borderRadius:32, borderWidth:1, borderColor:'rgba(201,169,110,0.3)', alignItems:'center', justifyContent:'center', marginBottom:S.xl }}><Text style={{ fontSize:26 }}>🔒</Text></View>
      <Text style={st.bigTitle}>Relationship OS</Text>
      <Text style={st.subtitle}>Your private space for two.{'\n'}No distractions. No feeds.{'\n'}Just you and your person.</Text>
      <TouchableOpacity style={[st.btnP, st.full, { marginBottom:10 }]} onPress={() => r.push('/signup')}><Text style={st.btnPTxt}>Get Started</Text></TouchableOpacity>
      <TouchableOpacity style={[st.btnS, st.full]} onPress={() => r.push('/login')}><Text style={st.btnSTxt}>Log In</Text></TouchableOpacity>
      <Text style={{ color:C.muted, fontSize:11, marginTop:32, opacity:0.6 }}>Private · Encrypted · No ads inside</Text>
    </SafeAreaView>
  );
}

// ── Signup ────────────────────────────────────────────────────
export function Signup() {
  const r = useRouter(); const { loginUser } = useAuth();
  const [f, setF] = useState({ name:'', email:'', password:'' });
  const [loading, setLoading] = useState(false);
  const set = k => v => setF(x => ({...x,[k]:v}));
  const submit = async () => {
    setLoading(true);
    try { const d = await register(f.name, f.email, f.password); await loginUser(d.access_token, d.user); r.replace('/connect'); }
    catch(ex) { Alert.alert('Error', ex.response?.data?.detail || 'Something went wrong.'); }
    finally { setLoading(false); }
  };
  return (
    <SafeAreaView style={st.container}>
      <KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS==='ios'?'padding':'height'}>
        <ScrollView contentContainerStyle={{ padding:S.lg, paddingTop:S.xl }}>
          <TouchableOpacity onPress={() => r.back()}><Text style={{ color:C.muted, fontSize:14, marginBottom:S.xl }}>← Back</Text></TouchableOpacity>
          <Text style={st.title}>Create Account</Text>
          <Text style={st.sub}>Start your private space.</Text>
          <Text style={st.label}>Your Name</Text>
          <TextInput style={st.inp} placeholder="Alex" placeholderTextColor={C.muted} value={f.name} onChangeText={set('name')} />
          <Text style={st.label}>Email</Text>
          <TextInput style={st.inp} placeholder="you@email.com" placeholderTextColor={C.muted} value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
          <Text style={st.label}>Password</Text>
          <TextInput style={st.inp} placeholder="Min. 6 characters" placeholderTextColor={C.muted} value={f.password} onChangeText={set('password')} secureTextEntry />
          <TouchableOpacity style={[st.btnP, st.full, { marginTop:16 }]} onPress={submit} disabled={loading}><Text style={st.btnPTxt}>{loading?'Creating...':'Create Account'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => r.push('/login')} style={{ marginTop:20 }}><Text style={{ color:C.muted, textAlign:'center' }}>Have an account? <Text style={{ color:C.accent }}>Log in</Text></Text></TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Login ─────────────────────────────────────────────────────
export function Login() {
  const r = useRouter(); const { loginUser } = useAuth();
  const [f, setF] = useState({ email:'', password:'' });
  const [loading, setLoading] = useState(false);
  const set = k => v => setF(x=>({...x,[k]:v}));
  const submit = async () => {
    setLoading(true);
    try { const d = await login(f.email, f.password); await loginUser(d.access_token, d.user); r.replace(d.user.couple_space_id ? '/tabs/chat' : '/connect'); }
    catch { Alert.alert('Error','Invalid email or password.'); }
    finally { setLoading(false); }
  };
  return (
    <SafeAreaView style={st.container}>
      <KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS==='ios'?'padding':'height'}>
        <ScrollView contentContainerStyle={{ padding:S.lg, paddingTop:S.xl }}>
          <TouchableOpacity onPress={() => r.back()}><Text style={{ color:C.muted, fontSize:14, marginBottom:S.xl }}>← Back</Text></TouchableOpacity>
          <Text style={st.title}>Welcome Back</Text>
          <Text style={st.sub}>Log in to your private space.</Text>
          <Text style={st.label}>Email</Text>
          <TextInput style={st.inp} placeholder="you@email.com" placeholderTextColor={C.muted} value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
          <Text style={st.label}>Password</Text>
          <TextInput style={st.inp} placeholder="Your password" placeholderTextColor={C.muted} value={f.password} onChangeText={set('password')} secureTextEntry />
          <TouchableOpacity style={[st.btnP, st.full, { marginTop:16 }]} onPress={submit} disabled={loading}><Text style={st.btnPTxt}>{loading?'Logging in...':'Log In'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => r.push('/signup')} style={{ marginTop:20 }}><Text style={{ color:C.muted, textAlign:'center' }}>New here? <Text style={{ color:C.accent }}>Create account</Text></Text></TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Connect ───────────────────────────────────────────────────
export function Connect() {
  const r = useRouter(); const { refreshUser } = useAuth();
  const [tab, setTab] = useState('generate');
  const [generated, setGenerated] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const doGen = async () => { setLoading(true); try { const d = await generateInvite(); setGenerated(d.code); } catch(ex){ Alert.alert('Error', ex.response?.data?.detail||'Error'); } finally { setLoading(false); } };
  const doShare = () => Share.share({ message:`Join me on Relationship OS 🔒\nCode: ${generated}` });
  const doAccept = async () => {
    if (!code.trim()) return Alert.alert('Error','Enter a code.');
    setLoading(true);
    try { await acceptInvite(code.trim().toUpperCase()); await refreshUser(); r.replace('/tabs/chat'); }
    catch(ex){ Alert.alert('Error', ex.response?.data?.detail||'Error'); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={[st.container, { padding:S.lg }]}>
      <ScrollView>
        <Text style={{ fontSize:36, textAlign:'center', marginTop:40, marginBottom:10 }}>🔗</Text>
        <Text style={[st.title, { textAlign:'center' }]}>Connect with{'\n'}Your Partner</Text>
        <Text style={[st.sub, { textAlign:'center', marginBottom:24 }]}>Share an invite or enter a code.</Text>
        <View style={{ flexDirection:'row', gap:8, marginBottom:22, backgroundColor:C.s1, padding:4, borderRadius:R.sm }}>
          {['generate','enter'].map(t => (
            <TouchableOpacity key={t} style={{ flex:1, padding:9, borderRadius:R.sm-2, alignItems:'center', backgroundColor: tab===t?C.s2:'transparent' }} onPress={() => setTab(t)}>
              <Text style={{ color: tab===t?C.text:C.muted, fontSize:13, fontWeight:'500' }}>{t==='generate'?'Generate Invite':'Enter Code'}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {tab==='generate' ? (
          <View style={st.card}>
            {!generated ? (
              <><Text style={{ color:C.muted, fontSize:14, marginBottom:14 }}>Generate a code and share it with your partner.</Text>
              <TouchableOpacity style={[st.btnP, st.full]} onPress={doGen} disabled={loading}><Text style={st.btnPTxt}>{loading?'Generating...':'Generate Code'}</Text></TouchableOpacity></>
            ) : (
              <><Text style={{ color:C.muted, fontSize:12, textAlign:'center', marginBottom:8 }}>Your invite code</Text>
              <Text style={{ fontSize:34, color:C.accent, letterSpacing:12, textAlign:'center', fontWeight:'300', marginBottom:20 }}>{generated}</Text>
              <TouchableOpacity style={[st.btnP, st.full, { marginBottom:8 }]} onPress={doShare}><Text style={st.btnPTxt}>Share with Partner</Text></TouchableOpacity></>
            )}
          </View>
        ) : (
          <View style={st.card}>
            <Text style={{ color:C.muted, fontSize:14, marginBottom:14 }}>Enter the code your partner sent you.</Text>
            <TextInput style={[st.inp, { textAlign:'center', fontSize:22, letterSpacing:10 }]} placeholder="A1B2C3" placeholderTextColor={C.muted} value={code} onChangeText={t => setCode(t.toUpperCase())} maxLength={6} autoCapitalize="characters" />
            <TouchableOpacity style={[st.btnP, st.full, { marginTop:8 }]} onPress={doAccept} disabled={loading}><Text style={st.btnPTxt}>{loading?'Connecting...':'Connect'}</Text></TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex:1, backgroundColor:C.bg },
  bigTitle:  { fontSize:34, color:C.text, fontWeight:'300', textAlign:'center', marginBottom:12 },
  title:     { fontSize:26, color:C.text, fontWeight:'300', marginBottom:6 },
  sub:       { color:C.muted, fontSize:15, marginBottom:24, lineHeight:24 },
  subtitle:  { color:C.muted, fontSize:16, textAlign:'center', lineHeight:28, marginBottom:44 },
  label:     { color:C.muted, fontSize:12, fontWeight:'500', marginBottom:6, marginTop:10 },
  inp:       { backgroundColor:C.s2, borderWidth:1, borderColor:C.border, borderRadius:R.sm, color:C.text, padding:13, fontSize:15, marginBottom:4 },
  card:      { backgroundColor:C.s1, borderRadius:R.md, padding:20, borderWidth:1, borderColor:C.border },
  btnP:      { backgroundColor:C.accent, borderRadius:R.sm, padding:14, alignItems:'center' },
  btnPTxt:   { color:C.bg, fontSize:15, fontWeight:'600' },
  btnS:      { backgroundColor:C.s1, borderRadius:R.sm, padding:14, alignItems:'center', borderWidth:1, borderColor:C.border },
  btnSTxt:   { color:C.text, fontSize:15 },
  full:      { width:'100%' },
});

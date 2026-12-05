import { useEffect, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendPasswordResetEmail, signInWithCredential, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { MeResponse } from '@memora/contracts';
import { z } from 'zod';
import { AppScreen, Action, Panel, T } from '../src/experience/ui';
import { useAppColors } from '../src/design';
import { firebaseAuth, firebaseConfigured } from '../src/auth/firebase';
import { useSessionUser } from '../src/auth/provider';
import { getSessionToken, getSessionUserId, setSessionUser } from '../src/auth/session';
import { authErrorCode, authErrorMessage } from '../src/auth/errors';

WebBrowser.maybeCompleteAuthSession();

const googleClientIds = {
  web: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  android: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  ios: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
};

export default function Account() {
  const c = useAppColors();
  const user = useSessionUser();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [googleRequest, googleResponse, promptGoogle] = Google.useAuthRequest({
    webClientId: googleClientIds.web,
    androidClientId: googleClientIds.android,
    iosClientId: googleClientIds.ios,
    scopes: ['openid', 'profile', 'email'],
  });
  async function finishGoogle(idToken: string) {
    setBusy(true); setMessage('');
    try {
      const result = await signInWithCredential(firebaseAuth(), GoogleAuthProvider.credential(idToken));
      setSessionUser(result.user); setMessage('Conta Google conectada. Você já pode iniciar uma gravação.');
    } catch (error) {
      const detail = process.env.NODE_ENV === 'production' ? '' : ` (${authErrorCode(error)})`;
      setMessage(`${authErrorMessage(error)}${detail}`);
    } finally { setBusy(false); }
  }
  useEffect(() => {
    const idToken = googleResponse?.type === 'success' ? googleResponse.authentication?.idToken : undefined;
    if (idToken) void finishGoogle(idToken);
    if (googleResponse?.type === 'error') setMessage('Não foi possível concluir o login Google. Tente novamente.');
  }, [googleResponse]);
  async function loginWithGoogle() {
    if (busy) return;
    if (Platform.OS === 'web') {
      setBusy(true); setMessage('');
      try {
        const result = await signInWithPopup(firebaseAuth(), new GoogleAuthProvider());
        setSessionUser(result.user); setMessage('Conta Google conectada. Você já pode iniciar uma gravação.');
      } catch (error) {
        const detail = process.env.NODE_ENV === 'production' ? '' : ` (${authErrorCode(error)})`;
        setMessage(`${authErrorMessage(error)}${detail}`);
      } finally { setBusy(false); }
      return;
    }
    if (!googleRequest) { setMessage('Configure os IDs OAuth do Google para este app antes de usar o login Google.'); return; }
    setMessage(''); await promptGoogle();
  }
  async function submit() {
    if (busy) return;
    const address = email.trim();
    if (!z.string().email().safeParse(address).success) { setMessage('Digite um e-mail válido.'); return; }
    if (mode !== 'reset' && (!password || (mode === 'register' && password.length < 8))) { setMessage('Preencha a senha. Para criar uma conta, use pelo menos 8 caracteres.'); return; }
    setBusy(true); setMessage('');
    try {
      const auth = firebaseAuth();
      if (mode === 'reset') {
        try { await sendPasswordResetEmail(auth, address); }
        catch (error) { if (!(error && typeof error === 'object' && 'code' in error && error.code === 'auth/user-not-found')) throw error; }
        setMessage('Se houver uma conta para este e-mail, você receberá as instruções de recuperação.');
      } else {
        const result = await (mode === 'register' ? createUserWithEmailAndPassword(auth, address, password) : signInWithEmailAndPassword(auth, address, password));
        setSessionUser(result.user);
        setPassword(''); setEmail('');
        setMessage('Conta conectada. Você já pode iniciar uma gravação.');
      }
    } catch (error) {
      const detail = process.env.NODE_ENV === 'production' ? '' : ` (${authErrorCode(error)})`;
      setMessage(`${authErrorMessage(error)}${detail}`);
    }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setMessage('');
    // Clear application access immediately, even before Firebase finishes sign-out.
    setSessionUser(null);
    try { await signOut(firebaseAuth()); setPassword(''); setEmail(''); setMessage('Você saiu. Os áudios pendentes continuam vinculados à conta original.'); }
    catch (error) { setMessage(authErrorMessage(error)); }
    finally { setBusy(false); }
  }
  async function checkApi() {
    const uid = user?.uid;
    if (!uid) return;
    setBusy(true); setMessage('');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const token = await getSessionToken(uid);
      if (!token) throw new Error('session');
      const response = await fetch(`${(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')}/v1/me`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal });
      if (!response.ok) { setMessage(response.status === 401 ? 'A API não aceitou esta sessão. Verifique se ela usa o mesmo projeto Firebase.' : 'Servidor indisponível. Tente novamente.'); return; }
      MeResponse.parse(await response.json());
      if (getSessionUserId() === uid) setMessage('Conexão autenticada com o servidor confirmada.');
    } catch { setMessage('Não foi possível conectar ao servidor. Confira a conexão e tente novamente.'); }
    finally { clearTimeout(timeout); setBusy(false); }
  }
  return <AppScreen title={user ? 'Sua conta' : mode === 'register' ? 'Crie sua conta' : mode === 'reset' ? 'Recupere o acesso' : 'Entre na Memora'} eyebrow="CONTA" back>
    {!firebaseConfigured ? <Panel><T title>Login em preparação</T><T muted>A conexão com o serviço de contas ainda precisa ser configurada. A demonstração continua disponível.</T></Panel> : user ? <Panel>
      <T style={{ fontWeight: '600' }}>{user.email ?? 'Conta conectada'}</T><T muted>Suas gravações são vinculadas a esta conta. O envio depende da disponibilidade do servidor.</T>
      <Action label={busy ? 'Aguarde…' : 'Verificar conexão com minha conta'} disabled={busy} onPress={() => void checkApi()} />
      <Action label="Sair da conta" secondary disabled={busy} onPress={() => void logout()} />
    </Panel> : <Panel>
      <View style={{ gap: 6 }}><T>E-mail</T><TextInput accessibilityLabel="E-mail" value={email} onChangeText={setEmail} editable={!busy} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="voce@exemplo.com" placeholderTextColor={c.textSecondary} style={{ minHeight: 52, borderWidth: 1, borderColor: c.borderStrong, borderRadius: 14, padding: 14, color: c.textPrimary }} /></View>
      {mode !== 'reset' ? <View style={{ gap: 6 }}><T>Senha</T><TextInput accessibilityLabel="Senha" value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} textContentType={mode === 'register' ? 'newPassword' : 'password'} onSubmitEditing={() => void submit()} style={{ minHeight: 52, borderWidth: 1, borderColor: c.borderStrong, borderRadius: 14, padding: 14, color: c.textPrimary }} /></View> : null}
      <Action label={busy ? 'Aguarde…' : mode === 'register' ? 'Criar conta' : mode === 'reset' ? 'Enviar recuperação' : 'Entrar'} disabled={busy} onPress={() => void submit()} />
      {mode !== 'reset' ? <Action label="Continuar com Google" secondary disabled={busy} onPress={() => void loginWithGoogle()} /> : null}
      <Action label={mode === 'login' ? 'Criar uma conta' : 'Já tenho conta'} secondary disabled={busy} onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setPassword(''); setMessage(''); }} />
      {mode === 'login' ? <Action label="Esqueci minha senha" secondary disabled={busy} onPress={() => { setMode('reset'); setPassword(''); setMessage(''); }} /> : null}
    </Panel>}
    {message ? <T accessibilityLiveRegion="polite">{message}</T> : null}
    <T muted style={{ fontSize: 12 }}>A sessão é persistida pelo Firebase no armazenamento do app. Se a sessão expirar ou for revogada, entre novamente. Os áudios pendentes permanecem no aparelho.</T>
  </AppScreen>;
}

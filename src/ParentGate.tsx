import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Crypto from 'expo-crypto';
import { Icon } from './Artwork';
import { Button, C, F, R, IconButton, Text } from './ui';

type Lock = { salt: string; hash: string };
type Props = { lock?: Lock; onSetup?: (lock: Lock) => void; onUnlock: () => void; onCancel: () => void;
  /** The PIN was entered a moment ago, so a grown-up can go straight in. */
  open?: boolean; onSwitch?: () => void;
  /** What a child reads before the device goes to a grown-up. The first button is always the way back to reading. */
  intro?: { title: string; text: string; stay: string; picture?: React.ReactNode };
  /** Asks for the PIN before one named step, such as deleting data or turning on the microphone. */
  confirm?: { title?: string; description: string; label: string; cancel: string } };
const validPin = (pin: string) => /^\d{4,6}$/.test(pin);
// In-memory friction survives closing and reopening this modal; it is not account security.
let attempts = { lockHash: '', failures: 0, until: 0 };
function attemptState(lockHash: string) {
  if (attempts.lockHash !== lockHash || (attempts.until > 0 && attempts.until <= Date.now())) {
    attempts = { lockHash, failures: 0, until: 0 };
  }
  return attempts;
}
const hashPin = (pin: string, salt: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

/** Raw PINs stay in component memory; only this salted digest is passed to storage. */
export async function createParentLock(pin: string): Promise<Lock> {
  if (!validPin(pin)) throw new Error('PIN must contain 4 to 6 digits');
  const salt = Array.from(Crypto.getRandomBytes(16), byte => byte.toString(16).padStart(2, '0')).join('');
  return { salt, hash: await hashPin(pin, salt) };
}
export async function verifyParentPin(pin: string, lock: Lock): Promise<boolean> {
  if (!validPin(pin) || !/^[a-f0-9]{32}$/i.test(lock.salt) || !/^[a-f0-9]{64}$/i.test(lock.hash)) return false;
  const actual = await hashPin(pin, lock.salt);
  let different = 0;
  const expected = lock.hash.toLowerCase();
  for (let i = 0; i < expected.length; i += 1) different |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return different === 0;
}

export function ParentGate({ intro, lock, onSetup, onUnlock, onCancel, open, onSwitch, confirm }: Props) {
  const [introduction, setIntroduction] = useState(!!intro);
  const {width, height, fontScale} = useWindowDimensions();
  const compact = width < 500 || height / fontScale < 780;
  const setup = !lock;
  const [pin, setPin] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((attemptState(lock?.hash ?? '').until - Date.now()) / 1000)));
  const mounted = useRef(true);
  const busyRef = useRef(false);
  const operation = useRef(0);
  const confirmInput = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; operation.current += 1; };
  }, []);
  useEffect(() => {
    operation.current += 1;
    busyRef.current = false;
    setBusy(false); setPin(''); setConfirmation(''); setError('');
    const refresh = () => setRemaining(Math.max(0, Math.ceil((attemptState(lock?.hash ?? '').until - Date.now()) / 1000)));
    refresh();
    const interval = setInterval(refresh, 500);
    return () => clearInterval(interval);
  }, [lock?.hash]);

  const cancel = () => {
    operation.current += 1;
    setPin(''); setConfirmation('');
    onCancel();
  };
  const submit = async () => {
    if (busyRef.current || !mounted.current) return;
    if (lock && attemptState(lock.hash).until > Date.now()) return;
    if (!validPin(pin)) { setError('Enter a PIN with 4 to 6 digits.'); return; }
    if (setup && pin !== confirmation) { setError('Those PINs do not match. Please confirm your PIN again.'); setConfirmation(''); return; }
    busyRef.current = true;
    setBusy(true); setError('');
    const token = ++operation.current;
    const stillCurrent = () => mounted.current && token === operation.current;
    try {
      if (setup) {
        const created = await createParentLock(pin);
        if (!stillCurrent()) return;
        setPin(''); setConfirmation('');
        onSetup?.(created);
      } else {
        const verified = await verifyParentPin(pin, lock);
        if (!stillCurrent()) return;
        setPin('');
        if (verified) {
          attempts = { lockHash: lock.hash, failures: 0, until: 0 };
          onUnlock();
        } else {
          const state = attemptState(lock.hash);
          state.failures += 1;
          if (state.failures >= 5) {
            state.until = Date.now() + 30_000;
            setRemaining(30);
            setError('Five PIN attempts did not match. Please wait a moment before trying again.');
          } else setError('That PIN did not match. Please try again.');
        }
      }
    } catch {
      if (stillCurrent()) setError('The device PIN could not be checked or set. Please close this panel and try again.');
    } finally {
      if (stillCurrent()) { busyRef.current = false; setBusy(false); }
    }
  };
  const disabled = busy || remaining > 0;
  const leave = confirm?.cancel ?? (introduction && intro ? intro.stay : 'Back to reading');
  return <Modal visible transparent animationType="fade" accessibilityLabel="Parent access" onRequestClose={cancel}>
    <SafeAreaView edges={['top', 'bottom']} style={g.backdrop}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          contentContainerStyle={[g.scroll, compact && { padding: 12 }]}>
          <View accessibilityViewIsModal style={g.panel}>
            <View style={g.header}><View style={g.headerLabel}><Icon name="lock" size={19} color={C.green}/><Text style={g.overline}>Parent access</Text></View><IconButton name="close" label={leave} onPress={cancel} style={g.close}/></View>
            {introduction && intro ? <View style={[g.content, compact && g.compact]}>
              {intro.picture}
              <Text accessibilityRole="header" style={g.title}>{intro.title}</Text>
              <Text style={g.description}>{intro.text}</Text>
              <Button label={intro.stay} icon="book" onPress={cancel}/>
              <Button label="I’m a grown-up" secondary onPress={() => open && onSwitch ? onSwitch() : setIntroduction(false)}/>
            </View> : <View style={[g.content, compact && g.compact]}>
              <View style={{ gap: 12 }}><Text accessibilityRole="header" style={g.title}>{confirm?.title ?? (setup ? 'Set your parent PIN' : 'Enter your parent PIN')}</Text><Text style={g.description}>{confirm?.description ?? (setup ? 'Choose 4–6 digits to keep reader settings in your hands.' : 'Open your readers’ settings and progress on this device.')}</Text></View>
              <View style={g.field}><Text style={g.label}>{setup ? 'Choose a 4–6 digit PIN' : 'Your parent PIN'}</Text>
                <TextInput accessibilityLabel={setup ? 'Create grown-up PIN, 4 to 6 digits' : 'Enter grown-up PIN'}
                  value={pin} onChangeText={value => { setPin(value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                  secureTextEntry keyboardType="number-pad" maxLength={6} editable={!disabled} autoCorrect={false} autoCapitalize="none"
                  autoComplete="off" importantForAutofill="no" returnKeyType={setup ? 'next' : 'done'} style={g.input}
                  onSubmitEditing={() => setup ? confirmInput.current?.focus() : void submit()}/>
              </View>
              {setup && <View style={g.field}><Text style={g.label}>Confirm your PIN</Text>
                <TextInput ref={confirmInput} accessibilityLabel="Confirm grown-up PIN" value={confirmation}
                  onChangeText={value => { setConfirmation(value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                  secureTextEntry keyboardType="number-pad" maxLength={6} editable={!disabled} autoCorrect={false} autoCapitalize="none"
                  autoComplete="off" importantForAutofill="no" returnKeyType="done" style={g.input} onSubmitEditing={() => void submit()}/>
                <Text style={g.caption}>Keep your PIN somewhere safe. It only works on this device.</Text>
              </View>}
              {(error !== '' || remaining > 0) && <View style={g.notice}><Text accessibilityLiveRegion="polite" style={g.noticeText}>{remaining > 0 ? 'Please wait ' + remaining + ' seconds before trying again.' : error}</Text></View>}
              <View style={{ gap: 5 }}><Button label={busy ? (setup ? 'Setting PIN…' : 'Checking PIN…') : setup ? (confirm ? 'Set PIN and ' + confirm.label[0].toLowerCase() + confirm.label.slice(1) : 'Set PIN and continue') : confirm?.label ?? 'Open parent area'} icon="lock"
                disabled={disabled || !validPin(pin) || (setup && !validPin(confirmation))} onPress={() => void submit()}/>
                <Button quiet label={leave} onPress={cancel}/></View>
            </View>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}
const g = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(11,30,24,.42)' },
  scroll: { flexGrow: 1, padding: 20 },
  panel: { flexShrink: 0, marginVertical: 'auto', width: '100%', maxWidth: 440, alignSelf: 'center', borderRadius: R.xl, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 26, paddingRight: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line },
  headerLabel: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  overline: { flexShrink: 1, fontFamily: F.ui, fontSize: 14, lineHeight: 21, color: C.green, fontWeight: '800' },
  close: { width: 44, height: 44, borderWidth: 0, borderRadius: 22, backgroundColor: C.sand },
  content: { paddingHorizontal: 26, paddingTop: 29, paddingBottom: 23, gap: 25 },
  compact: { paddingHorizontal: 17, paddingTop: 16, paddingBottom: 14, gap: 14 },
  title: { fontFamily: F.display, fontSize: 28, lineHeight: 35, fontWeight: '400', color: C.ink },
  description: { fontFamily: F.ui, fontSize: 16, lineHeight: 25, color: C.muted },
  field: { gap: 10 },
  label: { fontFamily: F.ui, fontSize: 15, lineHeight: 23, fontWeight: '800', color: C.ink },
  input: { minHeight: 52, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 18, paddingVertical: 10, fontFamily: F.ui, fontSize: 23, letterSpacing: 7, textAlign: 'center', color: C.ink },
  caption: { fontFamily: F.ui, fontSize: 14, lineHeight: 22, color: C.muted },
  notice: { backgroundColor: C.coralTint, padding: 14, borderRadius: R.md },
  noticeText: { fontFamily: F.ui, fontSize: 15, lineHeight: 23, fontWeight: '700', color: C.coralInk },
});

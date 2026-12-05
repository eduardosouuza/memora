import { useLocalSearchParams } from 'expo-router';
import { AccountGate, AccountSource } from '../../src/account/screens';
export default function Source() {
  const { id, segmentId } = useLocalSearchParams<{ id: string; segmentId?: string }>();
  return <AccountGate><AccountSource key={id} id={id} segmentId={segmentId} /></AccountGate>;
}

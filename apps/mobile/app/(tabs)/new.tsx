import { Redirect } from 'expo-router';
/** Direct links also open the recorder outside the tab navigator. */
export default function CaptureEntry() { return <Redirect href="/capture" />; }

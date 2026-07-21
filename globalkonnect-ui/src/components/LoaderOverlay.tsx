import { useUiStore } from '../store/uiStore';
import CuteLoader from './CuteLoader';

export default function LoaderOverlay() {
  const loading = useUiStore((state) => state.loading);

  if (!loading) return null;

  return <CuteLoader label="Loading" subLabel="Preparing your experience" delayMs={80} />;
}

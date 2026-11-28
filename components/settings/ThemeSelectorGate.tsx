import { getFlag } from '@/lib/flags';
import ThemeSelector from './ThemeSelector';

export default function ThemeSelectorGate() {
  if (!getFlag('theme_switcher')) return null;
  // ponytail: gate sin montar; el servidor pasa initialTheme donde se use.
  return <ThemeSelector initialTheme="dark" />;
}

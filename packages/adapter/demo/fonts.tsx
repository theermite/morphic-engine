/** Demo: the button on a page that declares no @font-face (see fonts.html). */
import { MorphicProvider } from '@theermite/morphic-adapter';
import { MorphicButton } from '@theermite/morphic-adapter/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/ui/morphic-base.css';
import '../src/ui/morphic-button-palettes.css';
import '../src/ui/morphic-button.css';
import '../src/ui/morphic-button-choices.css';

const container = document.getElementById('root');
if (container === null) throw new Error('#root missing');
createRoot(container).render(
  <StrictMode>
    <MorphicProvider>
      <MorphicButton />
    </MorphicProvider>
  </StrictMode>,
);

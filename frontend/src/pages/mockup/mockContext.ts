import { createContext, useContext } from 'react';

export type MockDevice = 'desktop' | 'phone';

interface MockContextValue {
  /** Show numbered annotation badges that point at the findings list. */
  notes: boolean;
  device: MockDevice;
  go: (screen: string) => void;
  /** Element inside the device frame that overlays (drawers, palette) are portalled into. */
  overlayRoot: HTMLElement | null;
}

export const MockContext = createContext<MockContextValue>({ notes: false, device: 'desktop', go: () => undefined, overlayRoot: null });

export const useMock = () => useContext(MockContext);

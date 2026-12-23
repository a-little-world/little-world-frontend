import { create } from 'zustand';

// raise when adapting to a backend change that older frontends can't handle
export const FRONTEND_API_LEVEL = 1;

type ClientUpdate = 'available' | 'required';

interface ClientUpdateState {
  buildId?: string;
  update: ClientUpdate | null;
  // 'later' on any of the user's devices; null until asked
  snoozed: boolean | null;
  inCall: boolean;
  reportUpdate: (update: string | null) => void;
  setSnoozed: (snoozed: boolean | null) => void;
  setInCall: (inCall: boolean) => void;
}

export const useClientUpdateStore = create<ClientUpdateState>(set => ({
  update: null,
  snoozed: null,
  inCall: false,
  reportUpdate: update => {
    if (update === 'required') set({ update });
    else if (update === 'available')
      set(state => ({ update: state.update ?? update }));
  },
  setSnoozed: snoozed => set({ snoozed }),
  setInCall: inCall => set({ inCall }),
}));

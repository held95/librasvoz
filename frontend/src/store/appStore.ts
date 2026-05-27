import { create } from 'zustand'

interface AppStore {
  isCulturalPanelOpen: boolean
  activeMsgId: string | null
  backendStatus: 'unknown' | 'ok' | 'error'
  toastMessage: string | null

  openCulturalPanel: (msgId: string) => void
  closeCulturalPanel: () => void
  setBackendStatus: (status: 'unknown' | 'ok' | 'error') => void
  showToast: (msg: string) => void
  clearToast: () => void
}

export const useAppStore = create<AppStore>((set) => ({
  isCulturalPanelOpen: false,
  activeMsgId: null,
  backendStatus: 'unknown',
  toastMessage: null,

  openCulturalPanel: (msgId) => set({ isCulturalPanelOpen: true, activeMsgId: msgId }),
  closeCulturalPanel: () => set({ isCulturalPanelOpen: false }),
  setBackendStatus: (status) => set({ backendStatus: status }),
  showToast: (msg) => set({ toastMessage: msg }),
  clearToast: () => set({ toastMessage: null }),
}))

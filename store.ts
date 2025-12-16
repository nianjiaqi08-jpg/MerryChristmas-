import { create } from 'zustand';
import { TreeState, TreeStore } from './types';

export const useTreeStore = create<TreeStore>((set) => ({
  treeState: TreeState.FORMED,
  unleashFactor: 0,
  rotationOffset: 0,
  useCameraControl: false,
  setTreeState: (state) => set({ treeState: state }),
  setUnleashFactor: (val) => set({ unleashFactor: val }),
  setRotationOffset: (val) => set({ rotationOffset: val }),
  toggleCameraControl: () => set((state) => ({ useCameraControl: !state.useCameraControl })),
}));
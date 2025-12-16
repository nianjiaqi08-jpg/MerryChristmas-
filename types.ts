export enum TreeState {
  FORMED = 'FORMED',
  CHAOS = 'CHAOS'
}

export interface TreeStore {
  treeState: TreeState;
  unleashFactor: number; // 0 to 1
  rotationOffset: number; // -1 to 1, controlled by hand/mouse x-axis
  setTreeState: (state: TreeState) => void;
  setUnleashFactor: (val: number) => void;
  setRotationOffset: (val: number) => void;
  useCameraControl: boolean;
  toggleCameraControl: () => void;
}

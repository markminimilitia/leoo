export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
}

export interface PipeData {
  x: number;
  topHeight: number;
  passed: boolean;
}

export interface AssetMap {
  bird: HTMLImageElement;
  background: HTMLImageElement;
  pipe: HTMLImageElement;
}
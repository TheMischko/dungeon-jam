export interface CaptureConstraints {
  chromeMediaSource: string;
  chromeMediaSourceId: string;
}

export interface CaptureSettings {
  isLocalMuted: boolean;
  captureConstraints?: CaptureConstraints;
}

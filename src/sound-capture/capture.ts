import {
  CaptureConstraints,
  CaptureSettings,
} from '@shared/models/capture.model';

/** Sample rate of the audio context */
const SAMPLE_RATE = 48000;
/** Number of channels for the audio context */
const NUM_CHANNELS = 2;
/** 16 bit audio data */
const BIT_DEPTH = 16;
/** Number of bytes per audio sample */
const BYTES_PER_SAMPLE = BIT_DEPTH / 8;
/** 20ms Opus frame duration */
const FRAME_DURATION = 20;
/** Duration of each audio frame in seconds */
const FRAME_DURATION_SECONDS = FRAME_DURATION / 1000;
/**
 * Base frame size in Int16 elements (960 Int16 = 10ms stereo PCM).
 * Buffering 20x (200ms = 10 full 20ms Opus frames) reduces WebSocket/IPC
 * wakeups 20x for Discord streaming while keeping play/pause latency low.
 */
const FRAME_SIZE =
  (SAMPLE_RATE * FRAME_DURATION_SECONDS * NUM_CHANNELS) / BYTES_PER_SAMPLE;
const WORKLET_BUFFER_SIZE = FRAME_SIZE * 20;

interface CaptureWindowAPI {
  setupAudioCapture: (
    callback: (constraints: CaptureConstraints) => void
  ) => void;
  getWebSocketAddress: () => Promise<{ port: number }>;
  onCaptureSettingsChanged: (
    callback: (settings: CaptureSettings) => void
  ) => void;
}

// @ts-ignore
declare const window: Window & { API: CaptureWindowAPI };

interface ActiveCapture {
  stream: MediaStream;
  audioContext: AudioContext;
  audioSource: MediaStreamAudioSourceNode;
  pcmStreamNode: AudioWorkletNode;
  keepAliveAudio: HTMLAudioElement;
}

let webSocket: WebSocket | null = null;
let activeCapture: ActiveCapture | null = null;
let desiredCapturing = false;
let pendingConstraints: CaptureConstraints | null = null;
let transitionChain: Promise<void> = Promise.resolve();

async function ensureWebSocket(): Promise<WebSocket> {
  if (webSocket && webSocket.readyState === WebSocket.OPEN) {
    return webSocket;
  }
  if (webSocket && webSocket.readyState === WebSocket.CONNECTING) {
    await new Promise<void>((resolve, reject) => {
      webSocket?.addEventListener('open', () => resolve(), { once: true });
      webSocket?.addEventListener('error', (err) => reject(err), {
        once: true,
      });
    });
    return webSocket;
  }

  const address = await window.API.getWebSocketAddress();
  const ws = new WebSocket(`ws://localhost:${address.port}`);
  ws.addEventListener('close', (event) => {
    console.log(`WebSocket closed with code ${event.code}`);
    if (webSocket === ws) {
      webSocket = null;
    }
  });
  await new Promise<void>((resolve, reject) => {
    ws.addEventListener(
      'open',
      () => {
        console.log(
          `Websocket connection opened at: 'ws://localhost:${address.port}'`
        );
        resolve();
      },
      { once: true }
    );
    ws.addEventListener('error', (err) => reject(err), { once: true });
  });
  webSocket = ws;
  return ws;
}

async function teardownCapture(): Promise<void> {
  const current = activeCapture;
  activeCapture = null;
  if (!current) {
    return;
  }

  try {
    current.pcmStreamNode.port.onmessage = null;
    current.audioSource.disconnect();
    current.pcmStreamNode.disconnect();
  } catch (e) {
    console.warn('Error disconnecting capture audio nodes:', e);
  }

  current.keepAliveAudio.pause();
  current.keepAliveAudio.srcObject = null;

  for (const track of current.stream.getTracks()) {
    track.stop();
  }

  try {
    await current.audioContext.close();
  } catch (e) {
    console.warn('Error closing capture AudioContext:', e);
  }

  console.log('[CAPTURE] Tab audio capture stopped (direct local playback)');
}

async function startCapture(constraints: CaptureConstraints): Promise<void> {
  if (
    activeCapture &&
    activeCapture.stream.getAudioTracks().some((t) => t.readyState === 'live')
  ) {
    return;
  }

  await teardownCapture();

  const ws = await ensureWebSocket();
  if (!desiredCapturing) {
    return;
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: constraints.chromeMediaSource,
        chromeMediaSourceId: constraints.chromeMediaSourceId,
      },
    } as unknown as MediaTrackConstraints,
    video: false,
  });

  if (!desiredCapturing) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    return;
  }

  const audioContext = new AudioContext({
    latencyHint: 'playback',
    sampleRate: SAMPLE_RATE,
  });
  console.log(
    `[CAPTURE] AudioContext created with sample rate: ${audioContext.sampleRate}`
  );

  await audioContext.audioWorklet.addModule('./PCMStream.worklet.js');
  if (!desiredCapturing) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    await audioContext.close().catch(() => {});
    return;
  }

  const pcmStreamNode = new AudioWorkletNode(audioContext, 'pcm-stream', {
    parameterData: {
      bufferSize: WORKLET_BUFFER_SIZE,
    },
    channelCount: NUM_CHANNELS,
    channelCountMode: 'explicit',
    channelInterpretation: 'speakers',
  });

  pcmStreamNode.port.onmessage = (event) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(event.data);
    }
  };
  pcmStreamNode.port.onmessageerror = (event) => {
    console.error('PCM stream error:', event);
  };

  const audioSource = audioContext.createMediaStreamSource(stream);
  audioSource.connect(pcmStreamNode);

  // Muted audio element keeps Chromium pulling frames from the MediaStream
  // without producing local speaker output.
  const keepAliveAudio = document.createElement('audio');
  keepAliveAudio.muted = true;
  keepAliveAudio.srcObject = stream;
  keepAliveAudio.play().catch(() => {});

  activeCapture = {
    stream,
    audioContext,
    audioSource,
    pcmStreamNode,
    keepAliveAudio,
  };

  console.log('[CAPTURE] Discord tab audio capture started');
}

function enqueueSync(): void {
  transitionChain = transitionChain
    .then(async () => {
      if (desiredCapturing && pendingConstraints) {
        await startCapture(pendingConstraints);
      } else {
        await teardownCapture();
      }
    })
    .catch((e) => {
      console.error('[CAPTURE] Capture state transition failed:', e);
    });
}

window.API.onCaptureSettingsChanged((settings) => {
  desiredCapturing = settings.isLocalMuted;
  if (settings.captureConstraints) {
    pendingConstraints = settings.captureConstraints;
  }
  enqueueSync();
});

// Legacy direct start hook if invoked manually
window.API.setupAudioCapture((constraints) => {
  desiredCapturing = true;
  pendingConstraints = constraints;
  enqueueSync();
});

import { doorStreamConfig } from '@/config/doorStream';

export type DoorPhase = 'connecting' | 'playing' | 'unavailable';
export type DoorPlayback = { hasAudio: boolean; stop: () => void };

export function doorStreamUrl() {
  return doorStreamConfig.whepUrl;
}

export async function openDoorPlayback(
  video: HTMLVideoElement,
  signal: AbortSignal,
  options: { withAudio?: boolean } = {},
): Promise<DoorPlayback> {
  try {
    return await openWhep(video, signal, doorStreamConfig.whepUrl, options.withAudio === true);
  } catch (error) {
    if (signal.aborted || doorStreamConfig.videoOnlyWhepUrl === doorStreamConfig.whepUrl) throw error;
    return openWhep(video, signal, doorStreamConfig.videoOnlyWhepUrl, false);
  }
}

export function openTestPatternPlayback(
  video: HTMLVideoElement,
  signal: AbortSignal,
  size: { width: number; height: number } = { width: 640, height: 360 },
): DoorPlayback {
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('test-pattern-context');
  let frame = 0;
  let raf = 0;
  let stopped = false;
  const draw = () => {
    if (stopped) return;
    frame += 1;
    const shift = (frame * 3) % canvas.width;
    context.fillStyle = '#151B2D';
    context.fillRect(0, 0, canvas.width, canvas.height);
    for (let index = 0; index < 8; index += 1) {
      context.fillStyle = index % 2 === 0 ? '#2C3A5F' : '#3D6B8A';
      context.fillRect((index * 90 + shift) % (canvas.width + 80) - 80, 0, 70, canvas.height);
    }
    const x = canvas.width * 0.18 + Math.sin(frame / 18) * (canvas.width * 0.28);
    const y = canvas.height * 0.28 + Math.cos(frame / 14) * (canvas.height * 0.2);
    context.beginPath();
    context.fillStyle = '#D8F7C2';
    context.arc(x, y, 34, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#FFFFFF';
    context.font = '600 22px sans-serif';
    context.fillText('NUGO 테스트 영상', 24, 40);
    raf = requestAnimationFrame(draw);
  };
  draw();
  const stream = canvas.captureStream(30);
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  void video.play().catch(() => undefined);
  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    signal.removeEventListener('abort', stop);
    stream.getTracks().forEach((track) => track.stop());
    video.pause();
    video.srcObject = null;
  };
  signal.addEventListener('abort', stop, { once: true });
  return { hasAudio: false, stop };
}

async function openWhep(
  video: HTMLVideoElement,
  signal: AbortSignal,
  url: string,
  withAudio: boolean,
): Promise<DoorPlayback> {
  if (signal.aborted) throw new Error('aborted');
  const pc = new RTCPeerConnection();
  const stream = new MediaStream();
  let resourceUrl: string | null = null;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    signal.removeEventListener('abort', stop);
    video.pause();
    video.muted = true;
    pc.close();
    video.srcObject = null;
    if (!resourceUrl) return;
    void fetch(resourceUrl, { method: 'DELETE' }).catch(() => undefined);
  };
  signal.addEventListener('abort', stop, { once: true });

  try {
    pc.addTransceiver('video', { direction: 'recvonly' });
    if (withAudio) pc.addTransceiver('audio', { direction: 'recvonly' });
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/sdp' },
      body: offer.sdp ?? '',
      signal,
    });
    if (!response.ok) throw new Error(`whep-${response.status}`);
    const location = response.headers.get('Location');
    if (location) resourceUrl = new URL(location, url).toString();
    const answer = await response.text();
    await pc.setRemoteDescription({ type: 'answer', sdp: answer });
    pc.getReceivers().forEach((receiver) => {
      if (receiver.track) stream.addTrack(receiver.track);
    });
    pc.addEventListener('track', (event) => {
      if (!stream.getTracks().includes(event.track)) stream.addTrack(event.track);
      video.srcObject = stream;
    });
    video.srcObject = stream;
    video.muted = true;
    await video.play();
    await waitForFrame(video, signal);
  } catch (error) {
    stop();
    throw error;
  }

  return {
    hasAudio: withAudio && stream.getAudioTracks().some((track) => track.readyState === 'live'),
    stop,
  };
}

function waitForFrame(video: HTMLVideoElement, signal: AbortSignal) {
  if (video.readyState >= 2 && video.videoWidth > 0) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => cleanup(new Error('door-frame-timeout')), 8000);
    const onReady = () => {
      if (video.videoWidth > 0) cleanup();
    };
    const cleanup = (error?: Error) => {
      clearTimeout(timer);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('resize', onReady);
      signal.removeEventListener('abort', onAbort);
      if (error) reject(error);
      else resolve();
    };
    const onAbort = () => cleanup(new Error('aborted'));
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('resize', onReady);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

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

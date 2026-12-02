import { doorStreamConfig } from '@/config/doorStream';

export type DoorPhase = 'connecting' | 'playing' | 'unavailable';

export function doorStreamUrl() {
  return doorStreamConfig.whepUrl;
}

export async function openDoorPlayback(video: HTMLVideoElement, signal: AbortSignal) {
  const pc = new RTCPeerConnection();
  let resourceUrl: string | null = null;
  const stop = () => {
    pc.close();
    video.srcObject = null;
    if (!resourceUrl) return;
    void fetch(resourceUrl, { method: 'DELETE' }).catch(() => undefined);
  };
  signal.addEventListener('abort', stop, { once: true });

  try {
    pc.addTransceiver('video', { direction: 'recvonly' });
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    const response = await fetch(doorStreamConfig.whepUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/sdp' },
      body: offer.sdp ?? '',
      signal,
    });
    if (!response.ok) throw new Error(`whep-${response.status}`);
    const location = response.headers.get('Location');
    if (location) resourceUrl = new URL(location, doorStreamConfig.whepUrl).toString();
    const answer = await response.text();
    await pc.setRemoteDescription({ type: 'answer', sdp: answer });
    const stream = new MediaStream();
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

  return stop;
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

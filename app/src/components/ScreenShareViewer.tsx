import { useEffect, useRef, useState } from 'react';
import Peer, { type MediaConnection } from 'peerjs';
import { useSettings } from '../settings';

const ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];

type Props = { peerId: string; token: string };

export function ScreenShareViewer({ peerId, token }: Props) {
  const { t } = useSettings();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState(t('viewerConnecting'));
  const [error, setError] = useState('');
  const [muted, setMuted] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const callRef = useRef<MediaConnection | null>(null);
  const translate = useRef(t);
  useEffect(() => { translate.current = t; }, [t]);

  useEffect(() => {
    if (!/^[\w-]{3,100}$/.test(peerId) || !/^[a-f0-9]{48}$/.test(token)) {
      setError(translate.current('invalidShareLink'));
      return;
    }

    const peer = new Peer(undefined as unknown as string, { config: { iceServers: ICE_SERVERS } });
    peer.on('open', () => {
      const connection = peer.connect(peerId, { reliable: true, metadata: { token } });
      connection.on('open', () => setStatus(translate.current('viewerWaiting')));
      connection.on('error', (e) => setError(e.message));
    });
    peer.on('call', (call) => {
      if ((call.metadata as { token?: string } | undefined)?.token !== token) {
        call.close();
        return;
      }
      callRef.current = call;
      call.answer();
      call.on('stream', (next) => {
        setStream(next);
        setStatus(translate.current('viewerConnected'));
      });
      call.on('close', () => {
        setStream(null);
        setStatus(translate.current('viewerStopped'));
      });
      call.on('error', (e) => setError(e.message));
    });
    peer.on('error', (e) => setError(e.message));

    return () => {
      callRef.current?.close();
      peer.destroy();
    };
  }, [peerId, token]);

  const enableAudio = async () => {
    const element = video.current;
    if (!element) return;
    try {
      element.muted = false;
      await element.play();
      setMuted(false);
    } catch (e) {
      setError(String(e));
    }
  };

  return (
    <main className="screen-share-viewer" dir="auto">
      <h1>{t('screenShare')}</h1>
      <p>{status}</p>
      {stream && <video ref={(element) => {
        if (element && element.srcObject !== stream) element.srcObject = stream;
      }} autoPlay playsInline controls muted={muted} />}
      {stream && muted && <button type="button" onClick={() => void enableAudio()}>{t('enableShareAudio')}</button>}
      {error && <p role="alert" className="screen-share-error">{error}</p>}
      <p className="screen-share-note">{t('screenShareP2p')}</p>
    </main>
  );
}

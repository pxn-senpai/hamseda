import { useEffect, useRef, useState } from 'react';
import { Copy, MonitorUp, StopCircle } from 'lucide-react';
import Peer, { type DataConnection, type MediaConnection } from 'peerjs';
import type { ServerState, StreamCommandEvent } from '../types';
import { useSettings } from '../settings';

type Props = {
  server: ServerState;
  selfId: number;
  enabled: boolean;
  onRequest: (command: string, args: [string, string][]) => void;
};

type Share = { id: string; clientId: number; name: string };
type PendingJoin = { id: string; clientId: number; name: string };
type PeerState = {
  pc: RTCPeerConnection;
  streamId: string;
  clientId: number;
  kind: 'publisher' | 'viewer';
  remoteReady: boolean;
  pendingCandidates: RTCIceCandidateInit[];
};

const ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
const VIEWER_BASE = 'https://pxn-senpai.github.io/hamseda/';

function fields(event: StreamCommandEvent): Record<string, string> {
  return Object.fromEntries(event.arguments);
}

function encodeSignal(cmd: string, args: unknown): string {
  return JSON.stringify({ cmd, args });
}

function iceArgs(candidate: RTCIceCandidate): string {
  return encodeSignal('iceCandidate', {
    sdp: candidate.candidate,
    mid: candidate.sdpMid,
    mLine: candidate.sdpMLineIndex,
  });
}

const peerKey = (streamId: string, clientId: number) => `${streamId}:${clientId}`;

/** P2P share links work on any voice server; native TS6 streams remain available on TS6 servers. */
export function ScreenSharePanel({ server, selfId, enabled, onRequest }: Props) {
  const { t } = useSettings();
  const nativeEnabled = enabled && /\b6\./.test(server.snapshot?.server.version ?? '');
  const commands = server.streamCommands ?? [];
  const [shares, setShares] = useState<Share[]>([]);
  const [pending, setPending] = useState<PendingJoin[]>([]);
  const [viewing, setViewing] = useState<Record<string, MediaStream>>({});
  const [ownStream, setOwnStream] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [localCaptureActive, setLocalCaptureActive] = useState(false);
  const [error, setError] = useState('');
  const seen = useRef(new Set(commands.map((event) => event.receivedAt)));
  const capture = useRef<MediaStream | null>(null);
  const ownStreamRef = useRef<string | null>(null);
  const onRequestRef = useRef(onRequest);
  const peers = useRef(new Map<string, PeerState>());
  const requests = useRef(new Map<string, PendingJoin>());
  const webPeer = useRef<Peer | null>(null);
  const webCalls = useRef(new Set<MediaConnection>());
  const webConnections = useRef(new Set<DataConnection>());
  const shareToken = useRef('');

  useEffect(() => { onRequestRef.current = onRequest; }, [onRequest]);
  const requestedInfo = useRef(false);

  const closePeer = (streamId: string, clientId?: number) => {
    let closedViewer = false;
    for (const [key, entry] of peers.current) {
      if (entry.streamId !== streamId || (clientId !== undefined && entry.clientId !== clientId)) continue;
      entry.pc.close();
      peers.current.delete(key);
      if (entry.kind === 'viewer') closedViewer = true;
    }
    if (closedViewer) {
      setViewing((current) => {
        const next = { ...current };
        delete next[streamId];
        return next;
      });
    }
  };

  useEffect(() => {
    if (!nativeEnabled) {
      requestedInfo.current = false;
      return;
    }
    if (requestedInfo.current || !server.snapshot) return;
    requestedInfo.current = true;
    for (const client of server.snapshot.clients) {
      onRequest('requeststreaminfo', [['clid', String(client.id)]]);
    }
  }, [nativeEnabled, onRequest, server.snapshot]);

  useEffect(() => {
    const fresh = commands.filter((event) => !seen.current.has(event.receivedAt));
    for (const event of fresh) seen.current.add(event.receivedAt);
    if (seen.current.size > 400) seen.current = new Set(commands.map((event) => event.receivedAt));
    for (const event of fresh) {
      const p = fields(event);
      const id = p.id ?? '';
      const clientId = Number(p.clid ?? 0);
      if (event.command === 'notifystreamstarted' || event.command === 'notifystreaminfo') {
        if (!id) continue;
        if (clientId === selfId) {
          ownStreamRef.current = id;
          setOwnStream(id);
        } else {
          const share = { id, clientId, name: p.name || 'Screen share' };
          setShares((current) => current.some((s) => s.id === id) ? current : [...current, share]);
        }
      } else if (event.command === 'notifyjoinstreamrequest' && id) {
        if (p.is_remove === '1') {
          closePeer(id, clientId);
          requests.current.delete(`${id}:${clientId}`);
          setPending((current) => current.filter((r) => r.id !== id || r.clientId !== clientId));
          continue;
        }
        if (id !== ownStreamRef.current) continue;
        const viewer = server.snapshot?.clients.find((c) => c.id === clientId)?.nickname;
        const request = { id, clientId, name: viewer || p.msg || 'Someone' };
        requests.current.set(`${id}:${clientId}`, request);
        setPending((current) => [...current.filter((r) => r.id !== id || r.clientId !== clientId), request]);
      } else if (event.command === 'notifyrespondjoinstreamrequest' && id) {
        const request = requests.current.get(`watch:${id}`);
        if (p.decision !== '1') {
          requests.current.delete(`watch:${id}`);
          if (request) setError(p.msg || t('streamDenied'));
          continue;
        }
        if (!p.offer) {
          requests.current.delete(`watch:${id}`);
          setError(t('invalidStreamSignal'));
          continue;
        }
        const streamerId = request?.clientId ?? clientId;
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        const key = peerKey(id, streamerId);
        closePeer(id, streamerId);
        const peerState: PeerState = { pc, streamId: id, clientId: streamerId, kind: 'viewer', remoteReady: false, pendingCandidates: [] };
        peers.current.set(key, peerState);
        pc.ontrack = (e) => setViewing((current) => ({ ...current, [id]: e.streams[0] }));
        pc.onicecandidate = (e) => {
          if (e.candidate) onRequest('streamsignaling', [['id', id], ['clid', String(streamerId)], ['json', iceArgs(e.candidate)] ]);
        };
        void pc.setRemoteDescription({ type: 'offer', sdp: p.offer })
          .then(() => {
            peerState.remoteReady = true;
            return Promise.all(peerState.pendingCandidates.splice(0).map((candidate) => pc.addIceCandidate(candidate)));
          })
          .then(() => pc.createAnswer())
          .then((answer) => pc.setLocalDescription(answer))
          .then(() => onRequest('streamsignaling', [
            ['id', id], ['clid', String(streamerId)],
            ['json', encodeSignal('answer', { answer: pc.localDescription?.sdp ?? '' })],
          ]))
          .catch((e: unknown) => setError(String(e)));
        requests.current.delete(`watch:${id}`);
      } else if (event.command === 'notifystreamsignaling' && id) {
        const peer = peers.current.get(peerKey(id, clientId));
        if (!peer || peer.clientId !== clientId) continue;
        try {
          const signal = JSON.parse(p.json ?? '') as { cmd?: string; args?: Record<string, unknown> };
          if (signal.cmd === 'answer' && typeof signal.args?.answer === 'string') {
            void peer.pc.setRemoteDescription({ type: 'answer', sdp: signal.args.answer })
              .then(() => {
                peer.remoteReady = true;
                return Promise.all(peer.pendingCandidates.splice(0).map((candidate) => peer.pc.addIceCandidate(candidate)));
              })
              .catch((e: unknown) => setError(String(e)));
          } else if (signal.cmd === 'iceCandidate' && typeof signal.args?.sdp === 'string') {
            const candidate = {
              candidate: signal.args.sdp,
              sdpMid: typeof signal.args.mid === 'string' ? signal.args.mid : null,
              sdpMLineIndex: typeof signal.args.mLine === 'number' ? signal.args.mLine : null,
            };
            if (peer.remoteReady) void peer.pc.addIceCandidate(candidate);
            else peer.pendingCandidates.push(candidate);
          }
        } catch (e) {
          setError(`${t('invalidStreamSignal')}: ${String(e)}`);
        }
      } else if (event.command === 'notifystreamstopped' && id) {
        closePeer(id);
        setShares((current) => current.filter((s) => s.id !== id));
        setPending((current) => current.filter((s) => s.id !== id));
        if (ownStreamRef.current === id) {
          ownStreamRef.current = null;
          setOwnStream(null);
          capture.current?.getTracks().forEach((track) => track.stop());
          capture.current = null;
          setLocalCaptureActive(false);
        }
      }
    }
  }, [commands, onRequest, ownStream, selfId, server.snapshot, t]);

  useEffect(() => { ownStreamRef.current = ownStream; }, [ownStream]);

  useEffect(() => {
    if (enabled) return;
    for (const { pc } of peers.current.values()) pc.close();
    peers.current.clear();
    capture.current?.getTracks().forEach((track) => track.stop());
    capture.current = null;
    setLocalCaptureActive(false);
    for (const call of webCalls.current) call.close();
    webCalls.current.clear();
    for (const connection of webConnections.current) connection.close();
    webConnections.current.clear();
    webPeer.current?.destroy();
    webPeer.current = null;
    shareToken.current = '';
    setShareUrl('');
    ownStreamRef.current = null;
    setOwnStream(null);
    setShares([]);
    setPending([]);
    setViewing({});
  }, [enabled]);

  useEffect(() => () => {
    const id = ownStreamRef.current;
    if (id) onRequestRef.current('stopstream', [['id', id], ['reason', '0']]);
    ownStreamRef.current = null;
    for (const { pc } of peers.current.values()) pc.close();
    capture.current?.getTracks().forEach((track) => track.stop());
    for (const call of webCalls.current) call.close();
    for (const connection of webConnections.current) connection.close();
    webPeer.current?.destroy();
  }, []);

  const stop = () => {
    const id = ownStreamRef.current;
    if (id) onRequest('stopstream', [['id', id], ['reason', '0']]);
    ownStreamRef.current = null;
    setOwnStream(null);
    capture.current?.getTracks().forEach((track) => track.stop());
    capture.current = null;
    setLocalCaptureActive(false);
    for (const call of webCalls.current) call.close();
    webCalls.current.clear();
    for (const connection of webConnections.current) connection.close();
    webConnections.current.clear();
    webPeer.current?.destroy();
    webPeer.current = null;
    shareToken.current = '';
    setShareUrl('');
    setCopied(false);
    for (const peer of peers.current.values()) {
      if (peer.kind === 'publisher') closePeer(peer.streamId, peer.clientId);
    }
  };

  const start = async () => {
    if (starting || capture.current) return;
    setStarting(true);
    setError('');
    try {
      const media = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const hasAudio = media.getAudioTracks().length > 0;
      capture.current = media;
      setLocalCaptureActive(true);
      media.getVideoTracks()[0]?.addEventListener('ended', stop, { once: true });
      shareToken.current = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
      const peer = new Peer(undefined, { config: { iceServers: ICE_SERVERS } });
      webPeer.current = peer;
      peer.on('open', (peerId) => {
        const url = new URL(VIEWER_BASE);
        url.searchParams.set('watch', peerId);
        url.searchParams.set('token', shareToken.current);
        setShareUrl(url.toString());
      });
      peer.on('connection', (connection) => {
        if ((connection.metadata as { token?: string } | undefined)?.token !== shareToken.current) {
          connection.close();
          return;
        }
        webConnections.current.add(connection);
        connection.on('close', () => webConnections.current.delete(connection));
        connection.on('open', () => {
          if (!capture.current || !webPeer.current) return;
          const call = webPeer.current.call(connection.peer, capture.current, {
            metadata: { token: shareToken.current },
          });
          webCalls.current.add(call);
          call.on('close', () => webCalls.current.delete(call));
          call.on('error', (e) => setError(String(e)));
        });
      });
      peer.on('error', (e) => setError(e.message));
      if (nativeEnabled) {
        onRequest('setupstream', [
          ['name', `${server.config.nickname}'s screen`], ['type', '2'], ['bitrate', '1500000'],
          ['accessibility', '1'], ['mode', '1'], ['viewer_limit', '0'], ['audio', hasAudio ? '1' : '0'],
        ]);
      }
    } catch (e) {
      capture.current?.getTracks().forEach((track) => track.stop());
      capture.current = null;
      setLocalCaptureActive(false);
      webPeer.current?.destroy();
      webPeer.current = null;
      setError(String(e));
    } finally {
      setStarting(false);
    }
  };

  const copyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      setError(String(e));
    }
  };

  const watch = (share: Share) => {
    requests.current.set(`watch:${share.id}`, { id: share.id, clientId: share.clientId, name: share.name });
    onRequest('joinstreamrequest', [
      ['id', share.id], ['clid', String(share.clientId)], ['msg', ''], ['is_remove', '0'],
    ]);
  };

  const answerJoin = async (request: PendingJoin, accept: boolean) => {
    setPending((current) => current.filter((r) => r.id !== request.id || r.clientId !== request.clientId));
    if (!accept || !capture.current) {
      onRequest('respondjoinstreamrequest', [
        ['id', request.id], ['clid', String(request.clientId)], ['msg', ''], ['offer', ''], ['decision', '0'],
      ]);
      return;
    }
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const key = peerKey(request.id, request.clientId);
    closePeer(request.id, request.clientId);
    const peerState: PeerState = { pc, streamId: request.id, clientId: request.clientId, kind: 'publisher', remoteReady: false, pendingCandidates: [] };
    peers.current.set(key, peerState);
    const tracks = capture.current.getTracks();
    if (!tracks.some((track) => track.kind === 'audio')) pc.addTransceiver('audio', { direction: 'sendonly' });
    for (const track of tracks) pc.addTrack(track, capture.current);
    const earlyCandidates: RTCIceCandidate[] = [];
    let accepted = false;
    const sendCandidate = (candidate: RTCIceCandidate) => onRequest('streamsignaling', [
      ['id', request.id], ['clid', String(request.clientId)], ['json', iceArgs(candidate)],
    ]);
    pc.onicecandidate = (e) => {
      if (!e.candidate) return;
      if (accepted) sendCandidate(e.candidate);
      else earlyCandidates.push(e.candidate);
    };
    try {
      await pc.setLocalDescription(await pc.createOffer());
      onRequest('respondjoinstreamrequest', [
        ['id', request.id], ['clid', String(request.clientId)], ['msg', ''],
        ['offer', pc.localDescription?.sdp ?? ''], ['decision', '1'],
      ]);
      accepted = true;
      earlyCandidates.splice(0).forEach(sendCandidate);
    } catch (e) {
      closePeer(request.id, request.clientId);
      setError(String(e));
    }
  };

  return (
    <section className="screen-share" aria-label="Screen sharing">
      <header>
        <strong>{t('screenShare')}</strong>
        {ownStream || shareUrl || localCaptureActive ? (
          <button type="button" onClick={stop}><StopCircle size={15} /> {t('stopSharing')}</button>
        ) : (
          <button type="button" disabled={!enabled || starting} onClick={() => void start()}><MonitorUp size={15} /> {t('shareScreen')}</button>
        )}
      </header>
      {!enabled && <p>{t('connectTs6')}</p>}
      {shareUrl && <div className="screen-share-link">
        <span>{t('shareLinkReady')}</span>
        <button type="button" onClick={() => void copyShareUrl()}><Copy size={14} /> {copied ? t('copied') : t('copyShareLink')}</button>
        <code dir="ltr">{shareUrl}</code>
      </div>}
      <p className="screen-share-note">{t('screenShareP2p')}</p>
      {error && <p role="alert" className="screen-share-error">{error}</p>}
      {pending.map((request) => (
        <div className="screen-share-request" key={`${request.id}:${request.clientId}`}>
          <span>{request.name} {t('wantsToWatch')}</span>
          <button type="button" onClick={() => void answerJoin(request, true)}>{t('allow')}</button>
          <button type="button" onClick={() => void answerJoin(request, false)}>{t('decline')}</button>
        </div>
      ))}
      {shares.map((share) => (
        <div className="screen-share-item" key={share.id}>
          <span>{share.name}</span>
          <button type="button" disabled={viewing[share.id] !== undefined} onClick={() => watch(share)}>{t('watch')}</button>
          {viewing[share.id] && <button type="button" onClick={() => {
            closePeer(share.id, share.clientId);
            onRequest('joinstreamrequest', [
              ['id', share.id], ['clid', String(share.clientId)], ['msg', ''], ['is_remove', '1'],
            ]);
          }}>{t('stopWatching')}</button>}
          {viewing[share.id] && <video autoPlay controls playsInline ref={(el) => { if (el) el.srcObject = viewing[share.id]; }} />}
        </div>
      ))}
    </section>
  );
}

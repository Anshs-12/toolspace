import { MOVE_MS, PRESENCE_PATH, RESULT_MS, SEARCH_MS, other, outcome, parseCommand, type Match, type Mark, type Update } from './protocol';

// Per-WebSocket attachments survive Cloudflare hibernation, but disappear when
// the socket closes. No storage API, analytics, IP address, or cookies are used.
interface RoomSocket extends WebSocket {
  serializeAttachment(data: Player): void;
  deserializeAttachment(): Player | null;
}
declare const WebSocketPair: new () => { 0: RoomSocket; 1: RoomSocket };
interface State {
  acceptWebSocket(socket: RoomSocket, tags: string[]): void;
  getWebSockets(tag?: string): RoomSocket[];
  getTags(socket: RoomSocket): string[];
}
interface MatchPlayer {
  peerId: string;
  view: Match;
}
interface Player {
  id: string;
  country: string;
  lastPeer?: string;
  waitingUntil?: number;
  match?: MatchPlayer;
  // In ephemeral socket memory, never keyed by an IP or a device ID.
  windowStart: number;
  commands: number;
}
const MAX_CONNECTIONS = 256;
const MAX_VIEWERS = 256;
const PRESENCE = 'presence';
const MAX_COMMANDS_PER_SECOND = 10;
const read = (socket: RoomSocket) => socket.deserializeAttachment();
const save = (socket: RoomSocket, player: Player) => socket.serializeAttachment(player);
function send(socket: RoomSocket, update: Update) {
  if (socket.readyState === WebSocket.OPEN) {
    try { socket.send(JSON.stringify({ ...update, sentAt: Date.now() })); } catch { /* close event clears a disconnected peer */ }
  }
}

export class TicTacToeRoom {
  private lastBroadcast: number | undefined;
  constructor(private readonly state: State) {}

  private playerSockets() {
    // Also include games opened just before the presence feature was deployed.
    return this.state.getWebSockets().filter(socket => !this.state.getTags(socket).includes(PRESENCE));
  }

  fetch(request: Request): Response {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response(null, { status: 426 });
    const watcher = new URL(request.url).pathname === PRESENCE_PATH;
    // Presence-only visitors have a separate cap and do not occupy game slots.
    if ((watcher ? this.state.getWebSockets(PRESENCE) : this.playerSockets()).length >= (watcher ? MAX_VIEWERS : MAX_CONNECTIONS)) return new Response(null, { status: 503 });
    const { 0: client, 1: socket } = new WebSocketPair();
    if (watcher) {
      this.state.acceptWebSocket(socket, [PRESENCE]);
      this.sendCount(socket, JSON.stringify({ active: this.activeCount() }));
      return new Response(null, { status: 101, webSocket: client } as ResponseInit & { webSocket: RoomSocket });
    }
    const id = crypto.randomUUID();
    const country = request.headers.get('X-Game-Country') ?? '';
    this.state.acceptWebSocket(socket, [id]);
    const player: Player = { id, country: /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : '', windowStart: 0, commands: 0 };
    this.enqueue(socket, player, Date.now());
    this.broadcastCount();
    return new Response(null, { status: 101, webSocket: client } as ResponseInit & { webSocket: RoomSocket });
  }

  private activeCount() {
    const now = Date.now();
    return this.playerSockets().filter(socket => {
      if (socket.readyState !== WebSocket.OPEN) return false;
      const p = read(socket);
      return (p?.match?.view.expiresAt ?? p?.waitingUntil ?? 0) > now;
    }).length;
  }

  private sendCount(socket: RoomSocket, payload: string) {
    if (socket.readyState !== WebSocket.OPEN) return;
    try { socket.send(payload); } catch { /* subscriber disconnected */ }
  }

  private broadcastCount() {
    const subscribers = this.state.getWebSockets(PRESENCE);
    if (!subscribers.length) return;
    const active = this.activeCount();
    if (active === this.lastBroadcast) return;
    this.lastBroadcast = active;
    const payload = JSON.stringify({ active });
    for (const socket of subscribers) this.sendCount(socket, payload);
  }

  private peer(player: Player): { socket: RoomSocket; player: Player } | undefined {
    if (!player.match) return;
    const socket = this.state.getWebSockets(player.match.peerId)[0];
    if (socket?.readyState !== WebSocket.OPEN) return;
    const peer = read(socket);
    if (peer?.match?.peerId === player.id) return { socket, player: peer };
  }

  private detach(socket: RoomSocket, player: Player, peerUpdate: 'left' | 'expired') {
    const peer = this.peer(player);
    if (peer) {
      peer.player.lastPeer = player.id;
      delete peer.player.match;
      save(peer.socket, peer.player);
      send(peer.socket, { type: peerUpdate });
    }
    if (player.match) player.lastPeer = player.match.peerId;
    delete player.match;
    delete player.waitingUntil;
    save(socket, player);
  }

  private enqueue(socket: RoomSocket, player: Player, now: number) {
    const possible = this.playerSockets().flatMap(candidate => {
      if (candidate === socket || candidate.readyState !== WebSocket.OPEN) return [];
      const p = read(candidate);
      if (!p || p.id === player.id || p.id === player.lastPeer || p.lastPeer === player.id || p.match || !p.waitingUntil || p.waitingUntil <= now) return [];
      return [{ socket: candidate, player: p }];
    });
    const random = crypto.getRandomValues(new Uint32Array(2));
    const peer = possible.length ? possible[random[0] % possible.length] : undefined;
    if (peer) {
      this.start(socket, player, peer.socket, peer.player, random[0] + 1, random[1] % 2 ? 'X' : 'O', now);
      return;
    }
    player.waitingUntil = now + SEARCH_MS;
    save(socket, player);
    send(socket, { type: 'waiting', expiresAt: player.waitingUntil });
  }

  private start(a: RoomSocket, first: Player, b: RoomSocket, second: Player, round: number, mark: Mark, now: number) {
    const common = { type: 'match' as const, round, revision: 0, board: Array<null>(9).fill(null), turn: 'X' as const, winner: null, line: [], wantsAgain: false, opponentWantsAgain: false, expiresAt: now + MOVE_MS };
    first.match = { peerId: second.id, view: { ...common, mark, opponent: second.country } };
    second.match = { peerId: first.id, view: { ...common, mark: other(mark), opponent: first.country } };
    delete first.waitingUntil;
    delete second.waitingUntil;
    this.sync(a, first, b, second);
  }

  private sync(a: RoomSocket, first: Player, b: RoomSocket, second: Player) {
    save(a, first);
    save(b, second);
    send(a, first.match!.view);
    send(b, second.match!.view);
  }

  webSocketMessage(socket: RoomSocket, raw: string | ArrayBuffer) {
    if (this.state.getTags(socket).includes(PRESENCE)) {
      socket.close(1008, 'Read only');
      return;
    }
    const player = read(socket);
    if (!player) return;
    const now = Date.now();
    if (now - player.windowStart >= 1000) {
      player.windowStart = now;
      player.commands = 0;
    }
    if (++player.commands > MAX_COMMANDS_PER_SECOND || typeof raw !== 'string' || raw.length > 128) {
      this.detach(socket, player, 'left');
      socket.close(1008, 'Too many or invalid messages');
      this.broadcastCount();
      return;
    }
    save(socket, player);
    const command = parseCommand(raw);
    if (!command) return;
    const view = player.match?.view;
    if (command.type === 'next') {
      if (player.waitingUntil && player.waitingUntil > now) return;
      this.detach(socket, player, 'left');
      this.enqueue(socket, player, now);
      this.broadcastCount();
      return;
    }
    if ((view && view.expiresAt <= now) || (player.waitingUntil && player.waitingUntil <= now)) {
      this.detach(socket, player, 'expired');
      send(socket, { type: 'expired' });
      this.broadcastCount();
      return;
    }
    if (command.type === 'expire' || !view || !('round' in command) || command.round !== view.round) return;
    const peer = this.peer(player);
    if (!peer) {
      this.detach(socket, player, 'left');
      send(socket, { type: 'left' });
      this.broadcastCount();
      return;
    }
    const theirs = peer.player.match!.view;
    if (command.type === 'again') {
      if (!view.winner || view.wantsAgain) return;
      if (theirs.wantsAgain) {
        this.start(socket, player, peer.socket, peer.player, view.round + 1, other(view.mark), now);
      } else {
        view.wantsAgain = true;
        theirs.opponentWantsAgain = true;
        this.sync(socket, player, peer.socket, peer.player);
      }
      return;
    }
    if (view.winner || view.turn !== view.mark || command.revision !== view.revision || view.board[command.cell]) return;
    const board = view.board.slice();
    board[command.cell] = view.mark;
    const { winner, line } = outcome(board);
    const change = { board, winner, line, turn: other(view.mark), revision: view.revision + 1, expiresAt: now + (winner ? RESULT_MS : MOVE_MS) };
    Object.assign(view, change);
    Object.assign(theirs, change);
    this.sync(socket, player, peer.socket, peer.player);
  }

  webSocketClose(socket: RoomSocket, code: number) {
    const player = read(socket);
    if (player) {
      this.detach(socket, player, 'left');
      this.broadcastCount();
    }
    if (socket.readyState === WebSocket.CLOSING) socket.close(code === 1005 || code === 1006 || code === 1015 ? 1000 : code);
  }

  webSocketError(socket: RoomSocket) {
    const player = read(socket);
    if (player) {
      this.detach(socket, player, 'left');
      this.broadcastCount();
    }
    if (socket.readyState === WebSocket.OPEN) socket.close(1011, 'Connection lost');
  }
}

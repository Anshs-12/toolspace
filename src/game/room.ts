import { MOVE_MS, PRESENCE_PATH, RESULT_MS, SEARCH_MS, other, outcome, parseCommand, timeoutChange, turnClock, type Match, type Mark, type Update } from './protocol';
import { partnerDelay, partnerMove } from './partner';
import { roundFinished } from './labels';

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
  /** Durable Object storage: the only thing this room keeps beyond open connections. */
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put(key: string, value: unknown): Promise<void>;
  };
  /** Keeps the write alive after the message that triggered it returns. */
  waitUntil?(promise: Promise<unknown>): void;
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
  /** Rounds played against the partner on this connection. */
  botRounds?: number;
  /** Set once the visitor has already waited for a person, so the second ask pairs the partner. */
  waited?: boolean;
}
const MAX_CONNECTIONS = 256;
/** The practice partner: no socket, no storage, and only ever the peer of a real visitor. */
const BOT_ID = 'practice-partner';
/** Rounds the partner plays before it leaves, so a forgotten tab cannot keep it. */
const BOT_ROUNDS = 3;
/**
 * How long a visitor waits for a real person before the partner steps in. Long
 * enough for two people arriving together to meet, short enough that nobody
 * sits staring at a search box.
 */
const PARTNER_WAIT_MS = 4_000;
/** Storage key for the finished-round total. */
const GAMES_KEY = 'gamesPlayed';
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

/** The parts of a player the count needs. */
export interface Countable {
  match?: { peerId: string; view: { expiresAt: number } };
  waitingUntil?: number;
}

/**
 * Everyone taking part right now: each open connection that is waiting or in a
 * live match, plus the practice partner for every match it is in. It is a count
 * of participants, so a visitor alone with the partner reads 2, two people
 * playing each other read 2, and an empty room reads 0.
 */
export function activeParticipants(players: Countable[], now: number): number {
  let count = 0;
  for (const player of players) {
    const live = (player.match?.view.expiresAt ?? player.waitingUntil ?? 0) > now;
    if (!live) continue;
    count += 1;
    if (player.match?.peerId === BOT_ID) count += 1;
  }
  return count;
}

export class TicTacToeRoom {
  private lastBroadcast: number | undefined;
  /** One pending "thinking" timer per visitor, so the partner cannot move twice. */
  private readonly thinking = new Map<string, ReturnType<typeof setTimeout>>();
  /** The finished-round total, read from storage once and then kept in step. */
  private games: number | undefined;
  /** Serialises the read-modify-write of the total. */
  private counting: Promise<void> = Promise.resolve();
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
      void this.presence().then((payload) => this.sendCount(socket, payload));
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
    const players = this.playerSockets().flatMap(socket => {
      if (socket.readyState !== WebSocket.OPEN) return [];
      const player = read(socket);
      return player ? [player] : [];
    });
    return activeParticipants(players, now);
  }

  private async gamesPlayed(): Promise<number> {
    if (this.games !== undefined) return this.games;
    const stored = await this.state.storage.get<number>(GAMES_KEY);
    this.games = Number.isSafeInteger(stored) && stored! > 0 ? stored! : 0;
    return this.games;
  }

  /** Adds one finished round, once, and tells the viewers. */
  private countRound() {
    this.counting = this.counting.then(async () => {
      const total = (await this.gamesPlayed()) + 1;
      this.games = total;
      await this.state.storage.put(GAMES_KEY, total);
      this.broadcastCount(true);
    });
    this.state.waitUntil?.(this.counting);
    return this.counting;
  }

  private sendCount(socket: RoomSocket, payload: string) {
    if (socket.readyState !== WebSocket.OPEN) return;
    try { socket.send(payload); } catch { /* subscriber disconnected */ }
  }

  /** { active, games } as the badge reads it. */
  private async presence() {
    return JSON.stringify({ active: this.activeCount(), games: await this.gamesPlayed() });
  }

  private broadcastCount(force = false) {
    const subscribers = this.state.getWebSockets(PRESENCE);
    if (!subscribers.length) return;
    const active = this.activeCount();
    if (!force && active === this.lastBroadcast) return;
    this.lastBroadcast = active;
    void this.presence().then((payload) => {
      for (const socket of subscribers) this.sendCount(socket, payload);
    });
  }

  private peer(player: Player): { socket?: RoomSocket; player: Player } | undefined {
    if (!player.match) return;
    if (player.match.peerId === BOT_ID) return { player: this.botPlayer(player) };
    const socket = this.state.getWebSockets(player.match.peerId)[0];
    if (socket?.readyState !== WebSocket.OPEN) return;
    const peer = read(socket);
    if (peer?.match?.peerId === player.id) return { socket, player: peer };
  }

  /** The partner's side of the current match, rebuilt from the visitor's view. */
  private botPlayer(human: Player): Player {
    const view = human.match!.view;
    return {
      id: BOT_ID,
      country: '',
      windowStart: 0,
      commands: 0,
      match: { peerId: human.id, view: { ...view, mark: other(view.mark), opponent: human.country, opponentIsBot: false } },
    };
  }

  private detach(socket: RoomSocket, player: Player, peerUpdate: 'left' | 'expired') {
    const peer = this.peer(player);
    if (peer) {
      peer.player.lastPeer = player.id;
      delete peer.player.match;
      if (peer.socket) {
        save(peer.socket, peer.player);
        send(peer.socket, { type: peerUpdate });
      }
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
      this.start(socket, player, peer, peer.player, random[0] + 1, random[1] % 2 ? 'X' : 'O', now);
      return;
    }
    // Nobody real is waiting. Wait a moment for a person, then fall back to the
    // partner, which is never a waiting player itself: it cannot pair with
    // itself, block a real match or take a connection slot.
    if (!player.waited) {
      player.waited = true;
      player.waitingUntil = now + PARTNER_WAIT_MS;
      save(socket, player);
      send(socket, { type: 'waiting', expiresAt: player.waitingUntil });
      this.broadcastCount();
      return;
    }
    const partner: Player = { id: BOT_ID, country: '', windowStart: 0, commands: 0 };
    player.botRounds = 1;
    this.start(socket, player, { player: partner }, partner, 1, 'X', now);
    return;
  }

  private start(a: RoomSocket, first: Player, b: { socket?: RoomSocket; player: Player }, second: Player, round: number, mark: Mark, now: number) {
    const common = { type: 'match' as const, round, revision: 0, board: Array<null>(9).fill(null), turn: 'X' as const, winner: null, line: [], wantsAgain: false, opponentWantsAgain: false, expiresAt: now + MOVE_MS, reason: null, timeoutMark: null };
    first.match = { peerId: second.id, view: { ...common, mark, opponent: second.country, ...(second.id === BOT_ID ? { opponentIsBot: true } : {}) } };
    second.match = { peerId: first.id, view: { ...common, mark: other(mark), opponent: first.country } };
    delete first.waitingUntil;
    delete second.waitingUntil;
    delete first.waited;
    delete second.waited;
    this.sync(a, first, b, second);
  }

  /**
   * The partner's turn. It has no socket to wait on, so its move is put on a
   * timer: two to five seconds, picked per move, so it reads like someone
   * thinking rather than a script answering. A rematch can start with its move
   * when the marks swap, and that move waits too.
   */
  private partnerTurn(socket: RoomSocket, player: Player, peer: { socket?: RoomSocket; player: Player }, now: number) {
    const view = player.match?.view;
    const theirs = peer.player.match?.view;
    if (!view || !theirs || peer.player.id !== BOT_ID || view.winner || view.turn !== theirs.mark) return;
    const round = view.round;
    clearTimeout(this.thinking.get(player.id));
    const timer = setTimeout(() => {
      this.thinking.delete(player.id);
      this.partnerMove(socket, player.id, round);
    }, partnerDelay());
    this.thinking.set(player.id, timer);
    this.state.waitUntil?.(new Promise<void>((resolve) => {
      setTimeout(resolve, partnerDelay() + 1_000);
    }));
  }

  /** The partner's move once its thinking time is up, re-checked against the live round. */
  private partnerMove(socket: RoomSocket, playerId: string, round: number) {
    const player = read(socket);
    if (!player || player.id !== playerId) return;
    const view = player.match?.view;
    if (!view || view.round !== round || view.winner) return;
    const peer = this.peer(player);
    const theirs = peer?.player.match?.view;
    if (!peer || !theirs || peer.player.id !== BOT_ID || view.turn !== theirs.mark) return;
    const reply = partnerMove(theirs.board, theirs.mark, Math.random());
    if (reply === null) return;
    if (this.place(theirs, view, reply, theirs.mark, Date.now())) void this.countRound();
    this.sync(socket, player, peer, peer.player);
  }

  /**
   * Someone's 30 seconds ran out. The round ends there rather than hanging: the
   * other player wins on time, both sides are told, and the board stays put so
   * the result can be read.
   */
  private timeOut(socket: RoomSocket, player: Player, peer: { socket?: RoomSocket; player: Player }, now: number) {
    const view = player.match!.view;
    const theirs = peer.player.match!.view;
    if (view.winner) return;
    const change = timeoutChange(view, now);
    Object.assign(view, change);
    Object.assign(theirs, change);
    void this.countRound();
    this.sync(socket, player, peer, peer.player);
  }

  /** Puts a mark on the board for one side and hands the turn to the other. */
  private place(view: Match, theirs: Match, cell: number, mark: Mark, now: number) {
    const before = view.winner;
    const board = view.board.slice();
    board[cell] = mark;
    const { winner, line } = outcome(board);
    const change = { board, winner, line, turn: other(mark), revision: view.revision + 1, expiresAt: turnClock(now, !!winner) };
    Object.assign(view, change);
    Object.assign(theirs, change);
    return roundFinished(before, winner);
  }

  private sync(a: RoomSocket, first: Player, b: { socket?: RoomSocket; player: Player }, second: Player) {
    save(a, first);
    if (b.socket) save(b.socket, second);
    send(a, first.match!.view);
    if (b.socket) send(b.socket, second.match!.view);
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
    if (player.waitingUntil && player.waitingUntil <= now) {
      this.detach(socket, player, 'expired');
      send(socket, { type: 'expired' });
      this.broadcastCount();
      return;
    }
    // The clock is the server's, not the tab's: whoever reports it first, the
    // round only ends on time once the deadline has actually passed.
    if (view && view.expiresAt <= now) {
      if (view.winner) {
        this.detach(socket, player, 'expired');
        send(socket, { type: 'expired' });
        this.broadcastCount();
        return;
      }
      const peerAtDeadline = this.peer(player);
      if (!peerAtDeadline) {
        this.detach(socket, player, 'left');
        send(socket, { type: 'left' });
        this.broadcastCount();
        return;
      }
      // The partner always moves inside its window, so it never loses on time.
      if (peerAtDeadline.player.id === BOT_ID && view.turn === peerAtDeadline.player.match!.view.mark) {
        this.partnerMove(socket, player.id, view.round);
        return;
      }
      this.timeOut(socket, player, peerAtDeadline, now);
      return;
    }
    // 'expire' carries no weight of its own: the deadline check above already
    // ended the round if the clock really had run out.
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
      if (peer.player.id === BOT_ID) {
        const played = (player.botRounds ?? 1) + 1;
        if (played > BOT_ROUNDS) {
          // Enough: the partner leaves the way a person does, with the same message.
          player.lastPeer = BOT_ID;
          delete player.match;
          save(socket, player);
          send(socket, { type: 'left' });
          this.broadcastCount();
          return;
        }
        player.botRounds = played;
        this.start(socket, player, peer, peer.player, view.round + 1, other(view.mark), now);
        this.partnerTurn(socket, player, peer, now);
        return;
      }
      if (theirs.wantsAgain) {
        this.start(socket, player, peer, peer.player, view.round + 1, other(view.mark), now);
      } else {
        view.wantsAgain = true;
        theirs.opponentWantsAgain = true;
        this.sync(socket, player, peer, peer.player);
      }
      return;
    }
    if (view.winner || view.turn !== view.mark || command.revision !== view.revision || view.board[command.cell]) return;
    if (this.place(view, theirs, command.cell, view.mark, now)) void this.countRound();
    this.sync(socket, player, peer, peer.player);
    this.partnerTurn(socket, player, peer, now);
  }

  webSocketClose(socket: RoomSocket, code: number) {
    const player = read(socket);
    if (player) {
      clearTimeout(this.thinking.get(player.id));
      this.thinking.delete(player.id);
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

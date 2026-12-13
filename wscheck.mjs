const ws = new WebSocket('wss://toolspace.tech/tic-tac-toe/socket');
const log = [];
ws.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  log.push(data);
  console.log('RECV', JSON.stringify({ type: data.type, board: data.board?.join(''), turn: data.turn, mark: data.mark, winner: data.winner, bot: data.opponentIsBot, rev: data.revision }));
  if (data.type === 'match' && !data.winner && data.turn === data.mark) {
    const cell = data.board.findIndex((c) => !c);
    console.log('SEND move', cell);
    ws.send(JSON.stringify({ type: 'move', cell, round: data.round, revision: data.revision }));
  }
});
ws.addEventListener('open', () => console.log('OPEN'));
ws.addEventListener('error', (e) => console.log('ERROR', e.message ?? e.type));
ws.addEventListener('close', (e) => console.log('CLOSE', e.code, e.reason));
setTimeout(() => { console.log('messages:', log.length); ws.close(); }, 8000);

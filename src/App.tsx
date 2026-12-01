import { useCallback, useEffect, useRef, useState } from 'react';
import { GameTable } from './components/GameTable.tsx';
import { LobbyView } from './components/LobbyView.tsx';
import { RulesModal } from './components/RulesModal.tsx';
import { TitleScreen } from './components/TitleScreen.tsx';
import { soundEngine } from './lib/sound.ts';
import type { ClientGameState, ClientMessage, ServerMessage } from './shared/types.ts';

export default function App() {
  const [gameState, setGameState] = useState<ClientGameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [initialRoomCode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('room') || '').toUpperCase().slice(0, 6);
    } catch {
      return '';
    }
  });

  const wsRef = useRef<WebSocket | null>(null);
  const sessionRef = useRef<{ roomCode: string; sessionToken: string } | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sendMessage = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setErrorMsg('Đang kết nối lại máy chủ, vui lòng thử lại sau giây lát.');
      return;
    }
    ws.send(JSON.stringify(msg));
  }, []);

  useEffect(() => {
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) return;
        setConnected(true);
        setErrorMsg(null);
        if (sessionRef.current) {
          ws.send(
            JSON.stringify({
              type: 'reconnect_room',
              roomCode: sessionRef.current.roomCode,
              sessionToken: sessionRef.current.sessionToken,
            } satisfies ClientMessage)
          );
        }
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        try {
          const msg = JSON.parse(event.data as string) as ServerMessage;
          if (msg.type === 'session_assigned') {
            sessionRef.current = {
              roomCode: msg.roomCode,
              sessionToken: msg.sessionToken,
            };
          } else if (msg.type === 'state_sync') {
            setGameState(msg.state);
            setErrorMsg(null);
          } else if (msg.type === 'error_notice') {
            setErrorMsg(msg.message);
          } else if (msg.type === 'room_closed') {
            sessionRef.current = null;
            setGameState(null);
            setErrorMsg(msg.reason);
          }
        } catch {
          // Ignore malformed server payload
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setConnected(false);
        reconnectTimerRef.current = setTimeout(connect, 1500);
      };
    };

    connect();
    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, []);

  const handleToggleMute = () => {
    setMuted(soundEngine.toggleMute());
  };

  const handleLeaveRoom = () => {
    sendMessage({ type: 'leave_room' });
    sessionRef.current = null;
    setGameState(null);
    setErrorMsg(null);
  };

  const handleCloseRoom = () => {
    sendMessage({ type: 'close_room' });
    sessionRef.current = null;
    setGameState(null);
    setErrorMsg(null);
  };

  return (
    <>
      {!gameState ? (
        <TitleScreen
          initialRoomCode={initialRoomCode}
          connected={connected}
          errorMsg={errorMsg}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onCreateRoom={(playerName, roomName, maxPlayers, isPrivate) => {
            setErrorMsg(null);
            sendMessage({ type: 'create_room', playerName, roomName, maxPlayers, isPrivate });
          }}
          onJoinRoom={(roomCode, playerName) => {
            setErrorMsg(null);
            sendMessage({ type: 'join_room', roomCode, playerName });
          }}
        />
      ) : gameState.status === 'LOBBY' ? (
        <LobbyView
          state={gameState}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onAddBot={() => sendMessage({ type: 'add_bot' })}
          onRemovePlayer={(targetPlayerId) =>
            sendMessage({ type: 'remove_player', targetPlayerId })
          }
          onUpdateSettings={(maxPlayers, isPrivate) =>
            sendMessage({ type: 'update_room_settings', maxPlayers, isPrivate })
          }
          onStartGame={() => sendMessage({ type: 'start_game' })}
          onLeaveRoom={handleLeaveRoom}
          onCloseRoom={handleCloseRoom}
        />
      ) : (
        <GameTable
          state={gameState}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onPlayCards={(cardIds, targetPlayerId) =>
            sendMessage({ type: 'play_cards', cardIds, targetPlayerId })
          }
          onDrawCard={() => sendMessage({ type: 'draw_card' })}
          onPlayNope={(cardId) => sendMessage({ type: 'play_nope', cardId })}
          onPassReaction={() => sendMessage({ type: 'pass_reaction' })}
          onDefuseInsert={(index) => sendMessage({ type: 'defuse_insert', index })}
          onFavorSelect={(cardId) => sendMessage({ type: 'favor_select', cardId })}
          onThreePairDemand={(cardType) =>
            sendMessage({ type: 'three_pair_demand', cardType })
          }
          onFiveComboTake={(cardId) => sendMessage({ type: 'five_combo_take', cardId })}
          onDismissFuture={() => sendMessage({ type: 'dismiss_future' })}
          onPlayAgain={() => sendMessage({ type: 'play_again' })}
          onLeaveRoom={handleLeaveRoom}
          onCloseRoom={handleCloseRoom}
        />
      )}

      {errorMsg && gameState && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-red-950/95 border border-red-500/60 px-4 py-2.5 text-xs font-semibold text-red-100 shadow-xl">
          {errorMsg}
        </div>
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
}

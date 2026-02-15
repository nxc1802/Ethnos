'use client';

import { useState, useEffect } from 'react';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import { useGameStore, RoomListItem } from '@/lib/store';
import { useSocketEvents, useSocketActions } from '@/lib/hooks';
import { useRouter } from 'next/navigation';

function generatePlayerId() {
  return 'pid_' + Math.random().toString(36).substring(2, 10);
}

export default function LobbyPage() {
  const router = useRouter();
  const { playerName, playerId, isConnected, rooms, setPlayerInfo, setConnected, setRooms, setCurrentRoom } = useGameStore();
  const { setupListeners } = useSocketEvents();
  const { listRooms, createRoom, joinRoom } = useSocketActions();

  const [nameInput, setNameInput] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createRoomName, setCreateRoomName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [turnTimeout, setTurnTimeout] = useState(60);
  const [error, setError] = useState('');

  // Auto-generate player ID on mount
  useEffect(() => {
    if (!playerId) {
      setPlayerInfo('', generatePlayerId());
    }
  }, [playerId, setPlayerInfo]);

  const handleConnect = () => {
    if (!nameInput.trim()) return;
    const name = nameInput.trim();
    const id = playerId || generatePlayerId();
    setPlayerInfo(name, id);

    const socket = connectSocket(name, id);
    socket.on('connect', () => {
      setConnected(true);
      setupListeners();
      listRooms((rooms) => setRooms(rooms));
    });
  };

  const handleCreateRoom = () => {
    const roomName = createRoomName.trim() || `${playerName}'s Game`;
    createRoom(roomName, { maxPlayers, turnTimeoutSeconds: turnTimeout }, (roomId, err) => {
      if (err) { setError(err); return; }
      if (roomId) {
        setCurrentRoom(roomId);
        router.push(`/room/${roomId}`);
      }
    });
    setShowCreateModal(false);
  };

  const handleJoinRoom = (roomId: string) => {
    setIsJoining(true);
    joinRoom(roomId, (success, err) => {
      setIsJoining(false);
      if (err) { setError(err); return; }
      if (success) {
        setCurrentRoom(roomId);
        router.push(`/room/${roomId}`);
      }
    });
  };

  // Pre-connection screen
  if (!isConnected) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'radial-gradient(ellipse at 50% 30%, rgba(139,92,246,0.15), transparent 70%), var(--bg-primary)',
      }}>
        <div className="panel" style={{ width: 420, textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>⚔️</div>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 4 }}>ETHNOS ONLINE</h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
            Compete for kingdoms across 3 ages
          </p>

          <input
            type="text"
            placeholder="Enter your name..."
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleConnect()}
            style={{
              width: '100%', padding: '12px 16px', borderRadius: 8,
              background: 'var(--bg-primary)', border: '1px solid var(--border)',
              color: 'var(--text-primary)', fontSize: 16, marginBottom: 16,
              outline: 'none',
            }}
          />

          <button
            className="btn btn-primary"
            onClick={handleConnect}
            disabled={!nameInput.trim()}
            style={{ width: '100%', justifyContent: 'center', fontSize: 16, padding: '14px 20px' }}
          >
            🏰 Enter Lobby
          </button>
        </div>
      </div>
    );
  }

  // Lobby screen
  return (
    <div style={{
      minHeight: '100vh', padding: '40px 20px',
      background: 'radial-gradient(ellipse at 50% 10%, rgba(139,92,246,0.1), transparent 60%), var(--bg-primary)',
    }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>⚔️ ETHNOS ONLINE</h1>
            <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: 14 }}>
              Welcome, <span style={{ color: 'var(--accent)' }}>{playerName}</span> • {rooms.length} rooms available
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            ➕ Create Room
          </button>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid var(--danger)', borderRadius: 8, padding: '10px 16px', marginBottom: 16, color: '#fca5a5' }}>
            {error}
            <button onClick={() => setError('')} style={{ float: 'right', background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}>✕</button>
          </div>
        )}

        {/* Room List */}
        {rooms.length === 0 ? (
          <div className="panel" style={{ textAlign: 'center', padding: 60 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🏰</div>
            <h3 style={{ marginBottom: 8 }}>No rooms available</h3>
            <p style={{ color: 'var(--text-muted)' }}>Create a room to start playing!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {rooms.map(room => (
              <RoomCard key={room.id} room={room} onJoin={handleJoinRoom} isJoining={isJoining} />
            ))}
          </div>
        )}
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }} onClick={() => setShowCreateModal(false)}>
          <div className="panel" style={{ width: 420, padding: 32 }} onClick={e => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 24px', fontSize: 22 }}>🏰 Create Room</h2>

            <label style={{ display: 'block', marginBottom: 16 }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Room Name</span>
              <input
                type="text"
                placeholder={`${playerName}'s Game`}
                value={createRoomName}
                onChange={e => setCreateRoomName(e.target.value)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8,
                  background: 'var(--bg-primary)', border: '1px solid var(--border)',
                  color: 'var(--text-primary)', fontSize: 14, outline: 'none',
                }}
              />
            </label>

            <label style={{ display: 'block', marginBottom: 16 }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Max Players: {maxPlayers}</span>
              <input
                type="range" min={2} max={6} value={maxPlayers}
                onChange={e => setMaxPlayers(parseInt(e.target.value))}
                style={{ width: '100%' }}
              />
            </label>

            <label style={{ display: 'block', marginBottom: 24 }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Turn Timer: {turnTimeout}s</span>
              <input
                type="range" min={15} max={120} step={15} value={turnTimeout}
                onChange={e => setTurnTimeout(parseInt(e.target.value))}
                style={{ width: '100%' }}
              />
            </label>

            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)} style={{ flex: 1 }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateRoom} style={{ flex: 1 }}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RoomCard({ room, onJoin, isJoining }: { room: RoomListItem; onJoin: (id: string) => void; isJoining: boolean }) {
  const statusColors: Record<string, string> = {
    waiting: 'var(--success)',
    playing: 'var(--warning)',
    finished: 'var(--text-muted)',
  };

  return (
    <div className="panel card-lift" style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px',
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{room.name}</h3>
          <span style={{
            fontSize: 11, padding: '2px 8px', borderRadius: 4,
            background: `${statusColors[room.status] || 'var(--text-muted)'}22`,
            color: statusColors[room.status] || 'var(--text-muted)',
            fontWeight: 600, textTransform: 'uppercase',
          }}>
            {room.status}
          </span>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
          Host: {room.hostName} • {room.playerCount}/{room.maxPlayers} players
        </p>
      </div>

      {room.status === 'waiting' && room.playerCount < room.maxPlayers && (
        <button
          className="btn btn-primary"
          onClick={() => onJoin(room.id)}
          disabled={isJoining}
        >
          {isJoining ? '...' : 'Join'}
        </button>
      )}
    </div>
  );
}

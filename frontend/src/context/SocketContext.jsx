import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setConnected(false);
      }
      return undefined;
    }

    const s = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));

    s.on('alert:new', (alert) => {
      setLastEvent({ type: 'alert:new', data: alert, ts: Date.now() });
      toast(`New ${alert.severity.toUpperCase()} Alert: ${alert.alertCode}`, 'warning');
    });

    s.on('alert:updated', (alert) => {
      setLastEvent({ type: 'alert:updated', data: alert, ts: Date.now() });
    });

    s.on('login:new', (attempt) => {
      setLastEvent({ type: 'login:new', data: attempt, ts: Date.now() });
    });

    s.on('security_event:new', (ev) => {
      setLastEvent({ type: 'security_event:new', data: ev, ts: Date.now() });
    });

    s.on('notification:new', (notif) => {
      setLastEvent({ type: 'notification:new', data: notif, ts: Date.now() });
    });

    setSocket(s);

    return () => {
      s.disconnect();
      setConnected(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, token]);

  return (
    <SocketContext.Provider value={{ socket, connected, lastEvent }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);

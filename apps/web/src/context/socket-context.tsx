'use client';

import { useToast } from '@/components/ui/toast';
import { disconnectSocket, getSocket } from '@/lib/socket';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { useAuth } from './auth-context';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { token } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (token) {
      const newSocket = getSocket(token);
      setSocket(newSocket);

      newSocket.on('connect', () => {
        setIsConnected(true);
      });

      newSocket.on('disconnect', () => {
        setIsConnected(false);
      });

      newSocket.on('reconnect', () => {
        if (typeof window !== 'undefined') {
          toast.info('Reconnected');
        }
      });

      const onConnectError = (error: Error) => {
        console.error('Socket connection error:', error);
      };
      newSocket.on('error', onConnectError);
      newSocket.on('connect_error', onConnectError);

      return () => {
        newSocket.off('connect');
        newSocket.off('disconnect');
        newSocket.off('reconnect');
        newSocket.off('error', onConnectError);
        newSocket.off('connect_error', onConnectError);
        disconnectSocket();
      };
    }
  }, [token, toast]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}

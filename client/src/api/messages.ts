import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { AuthorCard, ChatMessage, Conversation } from '../types';

// Messagerie « simple » (cahier des charges) : interrogation périodique, sans WebSockets (hors périmètre).
export const useConversations = () =>
  useQuery({
    queryKey: ['conversations'],
    queryFn: async () => (await api.get<Conversation[]>('/messages/conversations')).data,
    refetchInterval: 8_000,
  });

export const useUnreadCount = () =>
  useQuery({
    queryKey: ['unread'],
    queryFn: async () => (await api.get<{ count: number }>('/messages/unread-count')).data.count,
    refetchInterval: 15_000,
  });

export const useConversation = (userId: number | undefined) =>
  useQuery({
    queryKey: ['conversation', userId],
    enabled: userId !== undefined,
    queryFn: async () => (await api.get<{ interlocuteur: AuthorCard; messages: ChatMessage[] }>(`/messages/${userId}`)).data,
    refetchInterval: 5_000,
  });

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { destinataireId: number; contenu: string; publicationId?: number | null }) =>
      (await api.post('/messages', input)).data,
    onSuccess: (_d, vars) => {
      void qc.invalidateQueries({ queryKey: ['conversation', vars.destinataireId] });
      void qc.invalidateQueries({ queryKey: ['conversations'] });
      void qc.invalidateQueries({ queryKey: ['unread'] });
    },
  });
}

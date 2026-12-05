import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Comment, Publication, PublicationFilters, PublicationPage, PublicationType } from '../types';

const PAGE_SIZE = 12;

export function usePublications(filters: PublicationFilters) {
  return useInfiniteQuery({
    queryKey: ['publications', filters],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get<PublicationPage>('/publications', { params: { ...filters, page: pageParam, limit: PAGE_SIZE } });
      return data;
    },
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

export function usePublication(id: number | undefined) {
  return useQuery({
    queryKey: ['publication', id],
    enabled: id !== undefined,
    queryFn: async () => (await api.get<Publication>(`/publications/${id}`)).data,
  });
}

export interface PublicationInput {
  type: PublicationType;
  titre: string;
  description: string;
  metadata: Record<string, unknown>;
}

export function useCreatePublication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: PublicationInput) => (await api.post<Publication>('/publications', input)).data,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['publications'] }),
  });
}

export function useUpdatePublication(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Pick<PublicationInput, 'titre' | 'description' | 'metadata'>) =>
      (await api.put<Publication>(`/publications/${id}`, input)).data,
    onSuccess: (pub) => {
      qc.setQueryData(['publication', id], pub);
      void qc.invalidateQueries({ queryKey: ['publications'] });
      void qc.invalidateQueries({ queryKey: ['user'] });
    },
  });
}

export function useDeletePublication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => void (await api.delete(`/publications/${id}`)),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: ['publication', id] });
      void qc.invalidateQueries({ queryKey: ['publications'] });
      void qc.invalidateQueries({ queryKey: ['user'] });
    },
  });
}

export function useToggleLike(id: number) {
  return useMutation({
    mutationFn: async () => (await api.post<{ liked: boolean; likesCount: number }>(`/publications/${id}/likes`)).data,
  });
}

export function useComments(id: number) {
  return useQuery({
    queryKey: ['comments', id],
    queryFn: async () => (await api.get<Comment[]>(`/publications/${id}/comments`)).data,
  });
}

export function useAddComment(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (contenu: string) => (await api.post<Comment>(`/publications/${id}/comments`, { contenu })).data,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['comments', id] });
      void qc.invalidateQueries({ queryKey: ['publication', id] });
    },
  });
}

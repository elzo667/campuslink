import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Publication, PublicUser, User } from '../types';

export const useUser = (id: number | undefined) =>
  useQuery({
    queryKey: ['user', id],
    enabled: id !== undefined,
    queryFn: async () => (await api.get<{ user: PublicUser; publications: Publication[] }>(`/users/${id}`)).data,
  });

export type ProfileInput = Partial<Pick<User, 'nom' | 'programme' | 'competences' | 'bio' | 'nouveauArrivant' | 'photoUrl'>>;

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ProfileInput) => (await api.put<{ user: User }>('/users/me', input)).data.user,
    onSuccess: (user) => {
      qc.setQueryData(['me'], user);
      void qc.invalidateQueries({ queryKey: ['user', user.id] });
    },
  });
}

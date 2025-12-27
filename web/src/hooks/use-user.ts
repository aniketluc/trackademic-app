import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

export interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  role: "user" | "admin";
  image?: string | null;
  isEmailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const useUser = () => {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const response = await api.get<User>("/auth/me");
      return response.data;
    },
    retry: false,
    staleTime: Infinity,
  });
};

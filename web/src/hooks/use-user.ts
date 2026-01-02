import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

export interface UserLink {
    id: number;
    userId: number;
    type: string;
    url: string;
}

export interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  role: "user" | "admin";
  headline?: string | null;
  bio?: string | null;
  department?: string | null;
  image?: string | null;
  isEmailVerified: boolean;
  isActive: boolean;
  location?: string | null;
  lastActiveAt?: string | null;
  connections?: number;
  isConnected?: boolean;
  connectionStatus?: "none" | "pending_sent" | "pending_received" | "accepted";
  links?: UserLink[];
  createdAt: string;
  updatedAt: string;
}

export interface PostFile {
  id: number;
  postId: number;
  fileUrl: string;
  fileType: "pdf" | "docx" | "image";
  createdAt: string;
}

export interface PostInsight {
    id: number;
    postId: number;
    summary: string | null;
    insights: string[] | null; // Assuming insights is an array of strings
    status: "pending" | "completed" | "failed";
    createdAt: string;
    updatedAt: string;
}

export interface Post {
  id: number;
  authorId: number;
  title: string;
  description: string | null;
  type: "research" | "achievement";
  visibility: "public" | "private";
  verificationStatus: "pending" | "verified" | "rejected";
  verifiedBy: "admin" | "ai" | null;
  rejectionReason?: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  author?: User;
  files?: PostFile[];
  insights?: PostInsight | null;
  stats?: {
    likes: number;
    views: number;
    saves: number;
  };
  isLiked?: boolean;
  isSaved?: boolean;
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
    enabled: !!localStorage.getItem("token"),
  });
};

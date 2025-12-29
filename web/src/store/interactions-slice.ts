import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface PostInteraction {
  isLiked: boolean;
  isSaved: boolean;
  likesCount: number;
  savesCount: number;
  viewsCount: number;
}

interface InteractionsState {
  [postId: number]: PostInteraction;
}

const initialState: InteractionsState = {};

const interactionsSlice = createSlice({
  name: "interactions",
  initialState,
  reducers: {
    initializePost: (
      state,
      action: PayloadAction<{ id: number; isLiked: boolean; isSaved: boolean; likes: number; saves: number; views: number }>
    ) => {
      // Only initialize if not already present to preserve optimistic updates
      if (!state[action.payload.id]) {
        state[action.payload.id] = {
          isLiked: action.payload.isLiked,
          isSaved: action.payload.isSaved,
          likesCount: Number(action.payload.likes),
          savesCount: Number(action.payload.saves),
          viewsCount: Number(action.payload.views),
        };
      }
    },
    toggleLike: (state, action: PayloadAction<number>) => {
      const post = state[action.payload];
      if (post) {
        post.isLiked = !post.isLiked;
        post.likesCount += post.isLiked ? 1 : -1;
      }
    },
    toggleSave: (state, action: PayloadAction<number>) => {
      const post = state[action.payload];
      if (post) {
        post.isSaved = !post.isSaved;
        post.savesCount += post.isSaved ? 1 : -1;
      }
    },
    updateViews: (state, action: PayloadAction<{ id: number; views: number }>) => {
      const post = state[action.payload.id];
      if (post) {
        post.viewsCount = action.payload.views;
      }
    },
    setInteraction: (
      state,
      action: PayloadAction<{ id: number; stats: { likes: number; saves: number; views: number } }>
    ) => {
      const { id, stats } = action.payload;
      if (state[id]) {
        state[id].likesCount = stats.likes;
        state[id].savesCount = stats.saves;
        state[id].viewsCount = stats.views;
      }
    }
  },
});

export const { initializePost, toggleLike, toggleSave, updateViews, setInteraction } = interactionsSlice.actions;
export default interactionsSlice.reducer;

import { Chat, Message, User } from "@/db/dummy";
import { create } from "zustand";

type SelectedUserState={
    selectedUser: User | null;
    setSelectedUser:(user: User | null)=>void;
}

export const useSelectedUser=create<SelectedUserState>((set)=>({
    selectedUser:null,
    setSelectedUser: (user: User| null)=> set({selectedUser:user}),
}))
type SelectedChatState={
    selectedChat: Chat | null;
    setSelectedChat:(chat: Chat | null)=>void;
}
export const useSelectedChat=create<SelectedChatState>((set)=>({
    selectedChat:null,
    setSelectedChat: (chat: Chat| null)=> set({selectedChat:chat}),
}))
type SelectedMessageState={
    selectedMessage: Message | null;
    setSelectedMessage:(message: Message | null)=>void;
}
export const useSelectedMessage=create<SelectedMessageState>((set)=>({
    selectedMessage:null,
    setSelectedMessage: (message: Message| null)=> set({selectedMessage:message}),
}))
type ChatStore = {
    userChats: Chat[]; // Četovi u kojima učestvuje
    otherChats: Chat[]; // Četovi u kojima ne učestvuje
    setUserChats: (chats: Chat[]) => void;
    setOtherChats: (chats: Chat[]) => void;
    removeChat: (chatId: string) => void; // Funkcija za izbacivanje iz četa
  };
  
  export const useChatStore = create<ChatStore>((set) => ({
    userChats: [],
    otherChats: [],
    setUserChats: (chats) => set({ userChats: chats }),
    setOtherChats: (chats) => set({ otherChats: chats }),
    removeChat: (chatId) =>
      set((state) => ({
        userChats: state.userChats.filter((chat) => chat.chatId !== chatId),
        otherChats: [...state.otherChats, state.userChats.find((chat) => chat.chatId === chatId)!].filter(Boolean),
      })),
  }));
  




import { MessageDTO } from "@/db/dummy";

const baseURL = "http://localhost:5185/api";

const getToken = (): string | null => {
  return localStorage.getItem("jwt");
};

const headers = () => {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};
export const apiService = {
    async createChat(userId: string, chatName: string, chatDescription: string) {
      const data = {
        chatName,
        chatDescription,
        participants: [""],
      };
  
      const response = await fetch(`${baseURL}/Chat/create/${userId}`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify(data),
      });
  
      if (!response.ok) {
        throw new Error(`Greška prilikom kreiranja čata: ${response.statusText}`);
      }
  
      return response.json(); // Ili prazno ako API ne vraća telo
    },
  
    async addUserToChat(chatId: string, userId: string) {
      const response = await fetch(`${baseURL}/Chat/addUser/${chatId}/${userId}`, {
        method: "PUT",
        headers: headers(),
      });
  
      if (!response.ok) {
        throw new Error(`Greška prilikom dodavanja korisnika u čat: ${response.statusText}`);
      }
  
      return response.json();
    },
  
    async fetchUsersInChat(chatId: string) {
      const response = await fetch(`${baseURL}/Chat/users/${chatId}`, {
        method: "GET",
        headers: headers(),
      });
  
      if (!response.ok) {
        throw new Error(`Greška prilikom dohvatanja korisnika: ${response.statusText}`);
      }
  
      return response.json();
    },
  
    async fetchNewChats(userId: string) {
      const response = await fetch(`${baseURL}/User/GetNewChats/${userId}`, {
        method: "GET",
        headers: headers(),
      });
  
      if (!response.ok) {
        throw new Error(`Greška prilikom dohvatanja novih čatova: ${response.statusText}`);
      }
  
      return response.json();
    },
  
    async logout() {
      const response = await fetch(`${baseURL}/User/logout`, {
        method: "POST",
        headers: headers(),
      });
  
      if (!response.ok) {
        throw new Error(`Greška prilikom odjave: ${response.statusText}`);
      }
  
      localStorage.setItem("jwt", ""); // Čišćenje tokena
    },
    async getMessages(chatId:string){
        const response= await fetch(`${baseURL}/Message/chat/${chatId}`,{
            method:"GET",
            headers:headers(),
        });
        if (!response.ok) {
            throw new Error(`Greška prilikom dohvatanja poruka u caskanju: ${response.statusText}`);
          }
      
          return response.json();
    },
    async sendMessage(msgData:MessageDTO){
        const response= await fetch(`${baseURL}/Message/addMessage`,{
            method:"POST",
            headers:headers(),
        }
        )
    
    if (!response.ok) {
        throw new Error(`Greška prilikom slanja poruka u caskanju: ${response.statusText}`);
      }
  
      return response.json();
    }

  };
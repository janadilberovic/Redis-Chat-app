export interface Message {
	messageId: number;
	messageContent: string;
	chatId: string;
	senderId: string;
	senderName:string;
	timestamp:string;
}
export interface MessageDTO{
	messageContent: string;
	chatId: string;
	senderId: string;
}
export interface User {
	userId: string;
	ime: string;
	prezime: string;
	email: string;
	password: string;
	lastActiveAt:String;
}
export interface Chat {
	chatId: string;
	chatName: string;
	adminId: null;
	chatDescription: string;
	participants: string[];
	
}
export interface ChatDTO{
	chatName: string;
	chatDescription: string;
	participants: string[];
}


export interface Message {
  id: string;
  text: string;
  fromCurrentUser: boolean;
  sentAt: string;
}

export interface Conversation {
  id: string;
  user: {
    id: string;
    name: string;
    avatar: string;
    online: boolean;
  };
  lastMessage: string;
  timestamp: string;
  unread: number;
  messages: Message[];
}

export const initialConversations: Conversation[] = [];

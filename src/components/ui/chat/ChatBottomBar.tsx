import { AnimatePresence, motion } from "framer-motion";
import {
  Image as ImageIcon,
  Loader,
  SendHorizontal,
  ThumbsUp,
} from "lucide-react";
import React, { useRef, useState } from "react";
import { Textarea } from "../textarea";
import EmojiPicker from "./EmojiPicker";
import { Button } from "../button";
import { useMutation } from "@tanstack/react-query";

import { useSelectedChat, useSelectedUser } from "@/store/useSelectedUser";
import { CldUploadWidget, CloudinaryUploadWidgetInfo } from "next-cloudinary";
import { Dialog, DialogContent, DialogTitle } from "@radix-ui/react-dialog";
import { DialogFooter, DialogHeader } from "../dialog";
import Image from "next/image";
import { ensureHubJoined } from "@/lib/chatHub";

const ChatBottomBar = () => {
  const [message, setMessage] = useState("");
  const { selectedUser } = useSelectedUser();
  const{selectedChat,setSelectedChat}=useSelectedChat();
  const isChatActive = Boolean(selectedChat?.chatId);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
 
  const handleSendMessage = async () => {
    if (!message.trim() || !isChatActive) return;
    try{
      const token = localStorage.getItem("jwt");
	  
		  if (!token) {
			console.error("JWT token nije pronađen.");
			return;
		  }
      await ensureHubJoined(String(selectedChat?.chatId));
      var msgData={
        "messageContent":message,
        "chatId":selectedChat?.chatId,
        "senderId":selectedUser?.userId,
       
      }
      console.log(msgData);
      const response = await fetch(`http://localhost:5185/api/Message/addMessage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`, // Dodaj token u zaglavlje
        },
        body:JSON.stringify(msgData) , // Pošalji kolačiće ako su potrebni
        });
        if(response.ok){
          setMessage("");
        }
        else{
          console.error("nece da se posalje")
        }
  
     
    }
    catch(error){
      console.log(error)
    }


    textAreaRef.current?.focus();
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key == "Enter" && !e.shiftKey) {
      handleSendMessage();
    }
    if (e.key == "Enter" && e.shiftKey) {
      e.preventDefault();
      setMessage(message + "\n");
    }
  };
  return (
    <div className="p-2 flex justify-between w-full items-center gap-2">
    
      <AnimatePresence>
        <motion.div
          layout
          initial={{ opacity: 0, scale: 1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1 }}
          transition={{
            opacity: { duration: 0.5 },
            layout: {
              type: "spring",
              bounce: 0.15,
            },
          }}
          className="w-full relative"
        >
          <Textarea
            autoComplete="off"
            placeholder="Aa"
            rows={1}
            className="w-full border rounded-full flex items-center h-9 resize-none 
              overflow-hidden bg-background min-h-0"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isChatActive}
          />
          <div className="absolute right-2 bottom-0.5">
            <EmojiPicker
              onChange={(emoji) => {
                setMessage(message + emoji);
                if (textAreaRef.current) {
                  textAreaRef.current.focus();
                }
              }}
            />
          </div>
        </motion.div>
        {message.trim() && isChatActive ? (
          <Button
            className="h-9 w-9 dark:bg-muted dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-white shrink-0"
            variant={"ghost"}
            size={"icon"}
            onClick={handleSendMessage}
          >
            <SendHorizontal size={20} className="text-muted-foreground" />
          </Button>
        ) : (
          <Button
            className="h-9 w-9 dark:bg-muted dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-white shrink-0"
            variant={"ghost"}
            size={"icon"}
            disabled
          >
           
          </Button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ChatBottomBar;

import React, { useEffect, useState } from "react";
import { ScrollArea } from "../scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../tooltip";

import { cn } from "@/lib/utils";
import { Button } from "../button";
import { ChevronRight, LogOut, Plus } from "lucide-react";
import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { useChatStore, useSelectedChat, useSelectedUser } from "@/store/useSelectedUser";
import { Chat, User } from "@/db/dummy";
import { useRouter } from "next/navigation";
import EditProfileCard from "../profile/editProfileCard";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../dialog";
import { Label } from "../label";
import { Input } from "../input";
import Avatar from "@mui/material/Avatar";
import DynamicAvatar from "../profile/DynamicAvatar";
import { getChatHub } from "@/lib/chatHub";
import DynamicText from "../profile/DynamicText";

interface SidebarProps {
  isCollapsed: boolean;
  
}
const Sidebar = ({ isCollapsed, }: SidebarProps) => {
  const { setSelectedUser, selectedUser } = useSelectedUser();
  const [isEditing, setIsEditing] = useState(false);
  const { selectedChat, setSelectedChat } = useSelectedChat();
  const [users, setUsers] = useState<User[] | null>(null);
  const [open, setOpen] = useState(false);
  const [newChats, setNewChats] = useState<Chat[] | null>();
  const [chatName, setChatName] = useState("");
  const [chatDescription, setChatDescription] = useState("");
  const[chats,setChats]=useState<Chat[] | null>(null);
  const [currUser, setCurrUser] = useState<User | null>(null);
  const chatKey = (chat: Chat, idx: number) =>
  String(chat.chatId ?? `${chat.chatName}-${idx}`);

  const {userChats,otherChats,setUserChats,setOtherChats,removeChat}=useChatStore();
  useEffect(() => {
    console.log("da li ovo ima")
    if (selectedUser?.userId) {
      fetchChats();
    }
  }, [selectedUser]); 
  // periodic refresh to reflect membership changes promptly
  useEffect(() => {
    const timer = setInterval(() => {
      if (selectedUser?.userId) fetchChats();
    }, 10000);
    return () => clearInterval(timer);
  }, [selectedUser?.userId]);
  const router = useRouter();
  const handleClick = () => {
    console.log(open);
    setOpen(!open);
    fetchChats();
    getNewChats();
    fetchUsers();
  };
  const fetchChats = async () => {
      try {
       
        ///api/User/GetUserChats/{userId}
        const token = localStorage.getItem("jwt");
        console.log(`Token: ${token}`);
        if (!token) {
          throw new Error("JWT token nije pronađen u local storage.");
        }
    
        const response = await fetch(`http://localhost:5185/api/User/GetUserChats/${selectedUser?.userId}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`  // Dodavanje tokena u header
          }
        });
        console.log(`Response: ${response}`);
        if (!response.ok) {
          throw new Error("Greška pri dohvatanju čatova");
        }
  
        const data: Chat[] = await response.json();
        setChats(data);
        setUserChats(data);
       
        console.log(`Cetovi: ${chats}`);
      } catch (error) {
        console.error(error);
      } finally {
      
      }
    };
  useEffect(() => {
    if (selectedChat?.chatId) {
      fetchUsers();
    }
  }, [selectedChat]);
  const createChat = async () => {
    try {
      const token = localStorage.getItem("jwt");

      if (!token) {
        console.error("JWT token nije pronađen.");
        return;
      }
      const data = {
        chatName: chatName,
        chatDescription: chatDescription,
        participants: [""],
      };
      const response = await fetch(
        `http://localhost:5185/api/Chat/create/${selectedUser?.userId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`, // Dodaj token u zaglavlje
          },
          body: JSON.stringify(data),
        }
      );
      if (response.ok) {
        fetchChats();
        console.log("korisnik je  uspesno napravio chat");
        

      }
    } catch (error) {
      console.log(error);
    }
  };
  const addUserInChat = async () => {
    try {
      const token = localStorage.getItem("jwt");

      if (!token) {
        console.error("JWT token nije pronađen.");
        return;
      }
      const response = await fetch(
        `http://localhost:5185/api/Chat/addUser/${selectedChat?.chatId}/${selectedUser?.userId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`, // Dodaj token u zaglavlje
          },
          credentials: "include",
        }
      );
      if (response.ok) {
        fetchChats()
        fetchUsers()
        getNewChats()
        console.log("korisnik je dodat uspesno u chat");
      }
    } catch (error) {
      console.log(error);
    }
  };
  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("jwt");

      if (!token) {
        console.error("JWT token nije pronađen.");
        return;
      }
      const response = await fetch(
        `http://localhost:5185/api/Chat/users/${selectedChat?.chatId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`, // Dodaj token u zaglavlje
          },
          credentials: "include",
        }
      );
      if (response.ok) {
        const usersInChat = await response.json();
        setUsers(usersInChat);
        console.log(usersInChat);
      }
    } catch (error) {
      console.log(error);
    }
  };
  const getNewChats = async () => {
    try {
      const token = localStorage.getItem("jwt");

      if (!token) {
        console.error("JWT token nije pronađen.");
        return;
      }

      const response = await fetch(
        `http://localhost:5185/api/User/GetNewChats/${selectedUser?.userId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`, //  token u zaglavlje
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log(`novi chatovi ${data}`);
        setNewChats(data);
        setOtherChats(data);
      
      } else {
        const errorMessage = await response.text();
        console.error("Greška prilikom dohvatanja novog chata:", errorMessage);
      }
    } catch (error) {
      console.error("Došlo je do greške kod preuzimanja novih cetova:", error);
    }
  };
  const logout = async () => {
    try {
      const token = localStorage.getItem("jwt");

      if (!token) {
        console.error("JWT token nije pronađen.");
        return;
      }

      const response = await fetch("http://localhost:5185/api/User/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`, //  token u zaglavlje
        },
        credentials: "include",
      });

      if (response.ok) {
        localStorage.setItem("jwt", "");
        setSelectedChat(null);
        router.push("/auth/login");
      } else {
        const errorMessage = await response.text();
        console.error("Greška prilikom odjave:", errorMessage);
      }
    } catch (error) {
      console.error("Došlo je do greške:", error);
    }
  };

  return (
    <div className="relative flex flex-col h-full gap-4 p-2 data-[collapsed=true]:p-2 max-h-full overflow-auto bg-background">
      {!isCollapsed && (
        <div className="flex justify-between p-2 ">
          <div className="flex gap-1 items-center text-2xl">
            <p className="font-bold text-[#b15487]">Caskanja</p>

            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    console.log("kliknuto");
                  }}
                >
                  <TooltipProvider>
                    <Tooltip delayDuration={0}>
                      <TooltipTrigger asChild>
                        <Plus className="text-[#b15487]" />
                      </TooltipTrigger>
                      <TooltipContent
                        side="top"
                        className="flex items-center gap-4"
                      >
                        Napravite Vase caskanje
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="text-[#23295a]">
                    Napravite Vase caskanje!
                  </DialogTitle>
                  <DialogDescription className="text-[#23295a]">
                    Caskanje koje napravite bice dostupno svim korisnicima
                    aplikacije, i moci ce da se pridruze.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label
                      htmlFor="name"
                      className="text-right text-[#23295a] italic"
                    >
                      Naziv caskanja
                    </Label>
                    <Input
                      id="name"
                      defaultValue="Pedro Duarte"
                      className="col-span-3"
                      value={chatName}
                      onChange={(e) => setChatName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4 text-[#23295a] italic">
                    <Label htmlFor="username" className="text-right">
                      Kratki opis
                    </Label>
                    <Input
                      id="username"
                      defaultValue="@peduarte"
                      className="col-span-3"
                      value={chatDescription}
                      onChange={(e) => setChatDescription(e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button
                      type="submit"
                      onClick={createChat}
                      variant="darkblue"
                    >
                      Napravite caskanje
                    </Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button type="button" variant="pink">
                      Odustani
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <TooltipProvider>
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      handleClick();
                    }}
                  >
                    <ChevronRight className="text-[#b15487]" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="flex items-center gap-4">
                  {!open
                    ? "Pogledajte dostupna caskanja!"
                    : "Vratite se na Vasa caskanja"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      )}
      {!open ? (
        <ScrollArea className="gap-2 px-2 group-[[data-collapsed=true]]:justify-center group-[[data-collapsed=true]]:px-2">
          <p className="font-bold text-[#23295a] italic">Moja caskanja</p>{" "}
          {userChats?.map((chat, idx) =>
            isCollapsed ? (
              <TooltipProvider key={`collapsed-${chat.chatId ?? chatKey(chat, idx)}`}>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <div onClick={() => {}}>
                      <Avatar>{chat.chatName[0]}</Avatar>
                      <span className="sr-only ">{chat.chatName}</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    className="flex items-center gap-4 text-[#226f7d]"
                  >
                    {chat.chatName}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              
                <Button
                  key={`list-${chat.chatId}`}
                  variant={"grey"}
                  size="xl"
                  className={cn(
                    "w-full justify-start gap-4 my-1",

                    " dark:bg-muted dark:text-white dark:hover:bg-muted dark:hover:text-white shrink"
                  )}
                  onClick={() => {
                    {
                      setSelectedChat(chat);
                    }
                  }}
                >
                  <DynamicAvatar name={chat.chatName} idx={idx} />

                  <div className="flex flex-col max-w-28">
                    <DynamicText text={chat.chatName} idx={idx} />
                  </div>
                </Button>
              
            )
          )}
        </ScrollArea>
      ) : (
        <ScrollArea className="gap-2 px-2 group-[[data-collapsed=true]]:justify-center group-[[data-collapsed=true]]:px-2">
          <p className="font-bold text-[#23295a] italic">
            Pridruzite se nekom caskanju!
          </p>{" "}
          {otherChats?.map((chat, idx) =>
            isCollapsed ? (
              <TooltipProvider key={chatKey(chat,idx)}>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <div onClick={() => {}}>
                      <DynamicAvatar name={chat.chatName} idx={idx} />
                      <span className="sr-only">{chat.chatName}</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    className="flex items-center gap-4"
                  >
                    {chat.chatName}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <Dialog  key={chatKey(chat,idx)}>
                <DialogTrigger asChild>
                  <Button
                   
                    variant={"grey"}
                    size="xl"
                    className={cn(
                      "w-full justify-start gap-4 my-1",

                      "dark:bg-muted dark:text-white dark:hover:bg-muted dark:hover:text-white shrink"
                    )}
                    onClick={() => {
                      {
                        setSelectedChat(chat);
                      }
                    }}
                  >
                    <DynamicAvatar name={chat.chatName} idx={idx} />
                    <div className="flex flex-col max-w-28">
                      <DynamicText text={chat.chatName} idx={idx} />
                    </div>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle className="text-[#226f7d]">
                      Pridruzite se ovom caskanju
                    </DialogTitle>
                    <DialogDescription>
                      {chat.chatDescription}
                      Ispod mozete videti listu svih ucesnika ovog caskanja.
                    </DialogDescription>
                  </DialogHeader>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[100px] text-[#226f7d]">
                          Ime
                        </TableHead>
                        <TableHead className="w-[100px] text-[#226f7d]">
                          Prezime
                        </TableHead>
                        <TableHead className="w-[100px] text-[#226f7d]">
                          Email
                        </TableHead>
                        <TableHead className="w-[100px] text-[#226f7d]">
                          Poslednje aktivan
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users?.map((user) => (
                        <TableRow key={chatKey(chat,idx)}>
                          <TableCell className="font-medium text-[#b791c9]">
                            {user.ime}
                          </TableCell>
                          <TableCell className="font-medium text-[#b791c9]">
                            {user.prezime}
                          </TableCell>
                          <TableCell className="font-medium text-[#b791c9]">
                            {user.email}
                          </TableCell>
                          <TableCell className="font-medium text-[#b791c9]">
                            {user.lastActiveAt}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button
                        type="submit"
                        variant={"darkblue"}
                        onClick={addUserInChat}
                      >
                        Pridruzite se
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button type="button" variant="secondary">
                        Cancel
                      </Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )
          )}
        </ScrollArea>
      )}

      <div className="mt-auto">
        <div
          className="flex justify-between items-center gap-2 md:px-6 py-2 cursor:pointer"
          onClick={() => {
            setIsEditing(true);
          }}
        >
          {!isCollapsed && (
            <div className="hidden md:flex gap-2 items-center cursor-pointer">
              <DynamicAvatar name={selectedUser?.ime || "X"} idx={2} />
              <EditProfileCard currUser={selectedUser} setCurrUser={setCurrUser} />
            </div>
          )}
          <div className="flex">
            <LogOut
              size={22}
              cursor={"pointer"}
              onClick={() => {
                logout();
              }}
              className="text-[#23295a]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;

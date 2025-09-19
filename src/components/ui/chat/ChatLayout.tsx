'use client';
import React, { useEffect, useState } from 'react'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '../resizable';
import { cn } from '@/lib/utils';
import Sidebar from './Sidebar';
import MessageContainer from './MessageContainer';
import { Chat, User } from '@/db/dummy';
import { useSelectedChat, useSelectedUser } from '@/store/useSelectedUser';

interface ChatLayoutProps{
    defaultLayout: number[] | undefined;
   
}


const ChatLayout = ({defaultLayout=[500,480]}:ChatLayoutProps) => {
  const [isMobile,setIsMobile]=useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { selectedUser, setSelectedUser } = useSelectedUser();
  const [user, setUser] = useState<User | null>(null);
  const[chats,setChats]=useState<Chat[] | null>(null);
  const[loading,setLoading]=useState(true);
  const{selectedChat}=useSelectedChat();
  const [isInChat, setIsInChat] = useState<boolean | null>(null);
  useEffect(() => {
    const checkScreenWidth = () => {
        setIsMobile(window.innerWidth <= 768);
    };

    checkScreenWidth();

    window.addEventListener("resize", checkScreenWidth);

    return () => {
        window.removeEventListener("resize", checkScreenWidth);
    };
}, []);
useEffect(()=>{
  const getCurrentUser = async () => {
    try {
      // Dobavljanje tokena iz cookies
      const token = localStorage.getItem("jwt");
    
      if (!token) {
        throw new Error("JWT token nije pronađen u local storage.");
      }
  
      // Token je u formatu "jwt=token_value"

      const response = await fetch("http://localhost:5185/api/User/current-user", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`  // Dodavanje tokena u header
        }
      });
  
      if (response.ok) {
        const userData = await response.json();
        // Ovdje možeš obraditi podatke o korisniku
        setSelectedUser(userData);
        setUser(userData);
        console.log(userData);
      } else {
        const errorMessage = await response.text();
       
      }
    } catch (error) {
      
    }
  };
  getCurrentUser();
},[])
useEffect(()=>{
const isUserInChat=async()=>{
  try{
    const token = localStorage.getItem("jwt");
	  
    if (!token) {
    console.error("JWT token nije pronađen.");
    return;
    }
  
    // api za dohvatanje korisnika 
    const response = await fetch(`http://localhost:5185/api/Chat/isUserInChat/${selectedUser?.userId}/${selectedChat?.chatId}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`, // Dodaj token u zaglavlje
    },
    credentials: "include", // Pošalji kolačiće ako su potrebni
    });
    if(response.ok){
      console.log("proveraaaaaa")
      console.log(response)
      setIsInChat(true);
    }else{
      setIsInChat(false);
    }
  }
  catch (error) {
    console.error(error);
  } 
} 
isUserInChat();
},[selectedChat])

useEffect(() => {
  const fetchChats = async () => {
    try {
      console.log(`Trenutni user: ${user}`);
      console.log(`Trenutni user id: ${user?.userId}`);
      if(user?.userId===null){
        throw new Error("Nemamo id trenutnog korisnika.");
      }
      ///api/User/GetUserChats/{userId}
      const token = localStorage.getItem("jwt");
      console.log(`Token: ${token}`);
      if (!token) {
        throw new Error("JWT token nije pronađen u local storage.");
      }
  
      const response = await fetch(`http://localhost:5185/api/User/GetUserChats/${user?.userId}`, {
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
      console.log(`Cetovi: ${chats}`);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  fetchChats();
}, [user?.userId]);
useEffect(() => {
  console.log("Chats su ažurirani:", chats);
}, [chats]);

  return (
    <ResizablePanelGroup 
        direction='horizontal'
        className='h-full items-stretch bg-background rounded-lg  s'
        onLayout={(sizes:number[])=> {
            document.cookie=`react-resizable-panels:layout=${JSON.stringify(sizes)};`
        }}
    >
        <ResizablePanel
            defaultSize={defaultLayout[0]}
            collapsedSize={8}
            collapsible={true}
            minSize={isMobile ? 0 :24}
            maxSize={isMobile ? 8 : 30}
            onCollapse={() => {
                setIsCollapsed(true);
                document.cookie = `react-resizable-panels:collapsed=true;`;
            }}
            onExpand={() => {
                setIsCollapsed(false);
                document.cookie = `react-resizable-panels:collapsed=false;`;
            }}
            className={cn(isCollapsed && "min-w-[80px] transition-all duration-300 ease-in-out ")}
       
         
            >
            
              <Sidebar isCollapsed={isCollapsed}  />
           
                 
        </ResizablePanel>
      
        <ResizableHandle withHandle/>
        <ResizablePanel
            defaultSize={defaultLayout[1]}
            minSize={30}>
            {!isInChat &&  <div className='flex justify-center items-center h-full w-full px-10'>
                    <div className='flex flex-col justify-center items-center gap-4'>
                        <img src='/logo.png' alt="logo" className='w-full md:w-2/3 lg:w-1/2'/>
                        <p className='text-muted-foreground text-center'>
                            Dodirnite caskanje kako bi videli poruku</p> 
                    </div>
                </div>}
        {isInChat &&  <MessageContainer />}
            
        </ResizablePanel>

    </ResizablePanelGroup>
  )
}

export default ChatLayout

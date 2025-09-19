import React, { useState } from "react";
import { Chat, User } from "@/db/dummy";
import { Avatar, AvatarFallback, AvatarImage } from "../avatar";
import { Info, Sidebar, X } from "lucide-react";
import {
  useChatStore,
  useSelectedChat,
  useSelectedUser,
} from "@/store/useSelectedUser";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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
import { userAgent } from "next/server";
import { useToast } from "@/hooks/use-toast";
import DynamicAvatar from "../profile/DynamicAvatar";
import { ListItemIcon, ListItemText } from "@mui/material";
import DynamicText from "../profile/DynamicText";
import EditButtonIcon from "../EditButtonIcon";
import { getChatHub } from "@/lib/chatHub";

const ChatTopBar = () => {
  const { setSelectedUser, selectedUser } = useSelectedUser();
  const { selectedChat, setSelectedChat } = useSelectedChat();
  const { userChats, otherChats, setUserChats, setOtherChats, removeChat } =
    useChatStore();
  // uklonjeno privremeno stanje za idRemove da bismo izbegli potrebu za dvostrukim klikom
  const [users, setUsers] = useState<User[] | null>(null);
  const { toast } = useToast();
  const handleRemoveFirst = (userID: string) => {
    handleRemoveUser(userID);
  };
  const [nazivCaskanja, setNazivCaskanja] = useState(selectedChat?.chatName);
  const [opisCaskanja, setOpisCaskanja] = useState(
    selectedChat?.chatDescription
  );
  const handleDeleteChat = async () => {
    if (selectedUser?.userId === selectedChat?.adminId) {
      try {
        const token = localStorage.getItem("jwt");

        if (!token) {
          console.error("JWT token nije pronađen.");
          return;
        }

        const response = await fetch(
          `http://localhost:5185/api/Chat/deleteChat/${selectedChat?.chatId}`,
          {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`, // Dodaj token u zaglavlje
            },
          }
        );
        if (response.ok) {
          console.log("korisnik je obrisao chat");
          setSelectedChat(null);
          removeChat(selectedChat?.chatId || "")
        }
      } catch (error) {
        console.log(error);
      }
    } else {
      toast({
        title: "Ne mozete obrisati chat",
        description: "Samo admin moze ukloniti korisnika",
      });
      console.log("nisi admin sry");
    }
  };
  const handleChangeChat = async () => {
    if (selectedUser?.userId === selectedChat?.adminId) {
      try {
        const token = localStorage.getItem("jwt");

        if (!token) {
          console.error("JWT token nije pronađen.");
          return;
        }
        const data = {
          chatName: nazivCaskanja,
          chatDescription: opisCaskanja,
          participants: [""],
        };
        const response = await fetch(
          `http://localhost:5185/api/Chat/update/${selectedChat?.chatId}/${selectedChat?.adminId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`, // Dodaj token u zaglavlje
            },
            body: JSON.stringify(data),
          }
        );
        if (response.ok) {
          console.log("korisnik je promenio chat");
          setSelectedChat({
            ...selectedChat!,
            chatName: nazivCaskanja || "",
            chatDescription: opisCaskanja || "",
          });
        }
      } catch (error) {
        console.log(error);
      }
    } else {
      toast({
        title: "Ne mozete ukloniti korisnika",
        description: "Samo admin moze ukloniti korisnika",
      });
      console.log("nisi admin sry");
    }
  };
  const handleRemoveUser = async (targetUserId: string) => {
    if (selectedUser?.userId === selectedChat?.adminId) {
      try {
        const token = localStorage.getItem("jwt");

        if (!token) {
          console.error("JWT token nije pronađen.");
          return;
        }
        const response = await fetch(
          `http://localhost:5185/api/Chat/removeUser/${selectedChat?.chatId}/${targetUserId}`,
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
          console.log("korisnik je uklonjen");
          // odmah osveži listu korisnika u tabeli
          fetchUsers();
        }
      } catch (error) {
        console.log(error);
      }
    } else {
      toast({
        title: "Ne mozete ukloniti korisnika",
        description: "Samo admin moze ukloniti korisnika",
      });
      console.log("nisi admin sry");
    }
  };
  // WS osveženje liste korisnika kada neko uđe/izađe/uklonjen
  React.useEffect(() => {
    const hub = getChatHub();
    const handler = () => {
      if (selectedChat?.chatId) fetchUsers();
    };
    hub.on("MemberJoined", handler as any);
    hub.on("MemberRemoved", handler as any);
    hub.on("MemberLeft", handler as any);
    return () => {
      hub.off("MemberJoined", handler as any);
      hub.off("MemberRemoved", handler as any);
      hub.off("MemberLeft", handler as any);
    };
  }, [selectedChat?.chatId]);
  const leaveChat = async () => {
    try {
      const token = localStorage.getItem("jwt");

      if (!token) {
        console.error("JWT token nije pronađen.");
        return;
      }
      const response = await fetch(
        `http://localhost:5185/api/Chat/leave/${selectedChat?.chatId}/${selectedUser?.userId}`,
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
        removeChat(selectedChat?.chatId || "");
        setSelectedChat(null);
        console.log("korisnik je uklonjen");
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
  return (
    <div className="w-full h-20 flex p-4 justify-between items-center border-b ">
      <div className="flex items-center gap-2">
        <DynamicAvatar name={selectedChat?.chatName || "X"} idx={4} />
        <span className="font-bold text-[#f6867a]">
          {selectedChat?.chatName}
        </span>
      </div>
      <div className="flex gap-2">
        <Sheet>
          <SheetTrigger asChild>
            <Info
              className="text-muted-foreground cursor-pointer hover:text-primary text-[#23295a] "
              onClick={fetchUsers}
            />
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              {selectedChat?.adminId === selectedUser?.userId ? (
                <div className="flex items-center ">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        className="flex items-center gap-2"
                        variant="outline"
                      >
                        <EditOutlinedIcon
                          fontSize="small"
                          sx={{ color: "#b791c9" }}
                        />
                        <span className="text-sm text-[#23295a]">Izmeni</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle className="text-[#23295a]">
                          Izmenite caskanje
                        </DialogTitle>
                        <p className="text-[#23295a]">
                          Kada zatvorite ovaj dijalog,klikom na listu ucesnika
                          mozete izbaciti nekoga od njih.
                        </p>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label
                            htmlFor="name"
                            className="text-right text-[#23295a]"
                          >
                            Naziv caskanja
                          </Label>
                          <Input
                            id="name"
                            defaultValue={nazivCaskanja}
                            className="col-span-3 text-[#b15487]"
                            onChange={(e) => {
                              setNazivCaskanja(e.target.value);
                            }}
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label
                            htmlFor="username"
                            className="text-right text-[#23295a]"
                          >
                            Opis
                          </Label>
                          <Input
                            id="username"
                            defaultValue={opisCaskanja}
                            className="col-span-3 text-[#b15487]"
                            onChange={(e) => {
                              setOpisCaskanja(e.target.value);
                            }}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              onClick={handleDeleteChat}
                            >
                              Obrisi caskanje
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Da li ste sigurni?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Ova akcija se ne moze opozvati. Trajno cete
                                izbrisati caskanje.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Odustani</AlertDialogCancel>
                              <AlertDialogAction>Obrisi</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>{" "}
                        <Button
                          type="submit"
                          onClick={handleChangeChat}
                          variant={"pink"}
                        >
                          Sacuvajte promene
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              ) : (
                ""
              )}
              <SheetTitle className="text-[#b15487]">
                Osnovne informacije o caskanju
              </SheetTitle>
              <SheetDescription>
                <span className="text-md font-bold  text-[#b15487]">
                  Opis caskanja:
                </span>
                <br />
                <span className="text-md font-bold mb-5 text-[#226f7d]">
                  {selectedChat?.chatDescription}
                </span>
              </SheetDescription>
            </SheetHeader>
            {/**tabela sa clanovima  */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px] font-bold text-[#b791c9]">
                    Ime
                  </TableHead>
                  <TableHead className="w-[100px] font-bold text-[#b791c9]">
                    Prezime
                  </TableHead>
                  <TableHead className="w-[100px] font-bold text-[#b791c9]">
                    Email
                  </TableHead>
                  <TableHead className="w-[100px] font-bold text-[#b791c9]">
                    Poslednje aktivan
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((user,idx) =>
                  selectedUser?.userId === selectedChat?.adminId ? (
                    // Tabela sa AlertDialog ako je admin
                    <AlertDialog  key={String(user.userId || user.email || idx)}>
                      <AlertDialogTrigger asChild>
                        <TableRow className="cursor-pointer">
                          <TableCell className="font-medium text-[#226f7d]">
                            {user.ime}
                          </TableCell>
                          <TableCell className="font-medium text-[#226f7d]">
                            {user.prezime}
                          </TableCell>
                          <TableCell className="font-medium text-[#226f7d]">
                            {user.email}
                          </TableCell>
                          <TableCell className="font-medium text-[#226f7d]">
                            {user.lastActiveAt}
                          </TableCell>
                        </TableRow>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-[#226f7d]">
                            Da li ste sigurni?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Ova akcija se ne može opozvati. Na ovaj način
                            uklonićete korisnika iz ćaskanja.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Odustani</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-[#226f7d] hover-[#b791c9]"
                            onClick={() => {
                              handleRemoveFirst(user.userId);
                            }}
                          >
                            Ukloni korisnika
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  ) : (
                    // Obična tabela ako nije admin
                    <TableRow  key={String(user.userId || user.email || idx)}>
                      <TableCell className="font-medium">{user.ime}</TableCell>
                      <TableCell>{user.prezime}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.lastActiveAt}</TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
            <SheetFooter className="flex flex-col mt-auto">
              <SheetClose asChild>
                {selectedChat?.adminId !== selectedUser?.userId ? (
                  <Button type="submit" onClick={leaveChat} variant="pink">
                    Napusti cet
                  </Button>
                ) : (
                  ""
                )}
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        <X
          className="text-muted-foreground cursor-pointer hover:text-primary text-[#23295a]"
          onClick={() => {
            setSelectedChat(null);
          }}
        />
      </div>
    </div>
  );
};

export default ChatTopBar;

"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

import {
  useChatStore,
  useSelectedChat,
  useSelectedMessage,
  useSelectedUser,
} from "@/store/useSelectedUser";

import { Message, User } from "@/db/dummy";

import DynamicAvatar from "../profile/DynamicAvatar";
import DynamicText from "../profile/DynamicText";
import { Toast } from "../toast";

// MUI meniji/akcije za sopstvene poruke
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ListItemText from "@mui/material/ListItemText";
import ListItemIcon from "@mui/material/ListItemIcon";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import CloseOutlinedIcon from "@mui/icons-material/Close";

// Shadcn dialog/alert
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Input } from "../input";

import { getChatHub, ensureHubJoined ,safeLeaveRoom} from "@/lib/chatHub";


// ————————————————————————————————————————

const fmtTime = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
};

const isSameDay = (a?: string, b?: string) => {
  if (!a || !b) return false;
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
};

const isToday = (iso?: string) => {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

const fmtDate = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}.`;
};

// ——— UI subcomponents ———

type DateDividerProps = { label: string };
const DateDivider = ({ label }: DateDividerProps) => (
  <div className="w-full flex justify-center">
    <span className="text-xs text-muted-foreground bg-muted/40 px-3 py-1 rounded-full">
      {label}
    </span>
  </div>
);

type MessageBubbleProps = {
  message: Message;
  isMine: boolean;
  displayName: string;
  onOpenMenu: (e: React.MouseEvent<HTMLSpanElement>) => void;
  anchorEl: null | HTMLElement;
  open: boolean;
  onCloseMenu: () => void;
  onEdit: () => void;
  onDelete: () => void;
  editMessage: string;
  setEditMessage: React.Dispatch<React.SetStateAction<string>>;
};

const MessageBubble = ({
  message,
  isMine,
  displayName,
  onOpenMenu,
  anchorEl,
  open,
  onCloseMenu,
  onEdit,
  onDelete,
  editMessage,
  setEditMessage,
}: MessageBubbleProps) => (
  <div className="flex gap-3 items-center">
    {isMine && (
      <div className="flex items-center gap-3 justify-end">
        <span
          className="bg-accent p-3 rounded-xl max-w-xs cursor-pointer"
          onClick={onOpenMenu}
        >
          <DynamicText text={displayName} idx={Number(message.senderId) || 1} />
          {message.messageContent}
          <div className="text-xs text-gray-500 mt-1 text-right">
            {fmtTime(message.timestamp as any)}
          </div>
        </span>

        <Menu
          id="msg-menu"
          anchorEl={anchorEl}
          open={open}
          onClose={onCloseMenu}
          MenuListProps={{ "aria-labelledby": "msg-menu-button" }}
          sx={{ "& .MuiPaper-root": { borderRadius: "16px" } }}
        >
          <MenuItem>
            <ListItemIcon>
              <EditOutlinedIcon fontSize="small" sx={{ color: "#f6867a" }} />
            </ListItemIcon>

            <Dialog>
              <DialogTrigger asChild>
                <ListItemText>
                  <DynamicText text="Izmeni" idx={Number(message.senderId) || 1} />
                </ListItemText>
              </DialogTrigger>

              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Izmenite poruku</DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Input
                      id="editMessage"
                      className="col-span-4"
                      value={editMessage}
                      onChange={(e) => setEditMessage(e.target.value)}
                    />
                  </div>
                </div>

                <DialogFooter>
                  <DialogClose asChild>
                    <Button onClick={onEdit}>Izmeni</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </MenuItem>

          <MenuItem>
            <ListItemIcon>
              <DeleteOutlinedIcon fontSize="small" sx={{ color: "#f6867a" }} />
            </ListItemIcon>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <ListItemText>
                  <DynamicText text="Obriši poruku" idx={Number(message.senderId) || 1} />
                </ListItemText>
              </AlertDialogTrigger>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle className="text[#23295a]">
                    Da li ste sigurni?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-[#b791c9]">
                    Brisanje poruke je trajna akcija.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Odustani</AlertDialogCancel>
                  <AlertDialogAction className="bg-[#b791c9]" onClick={onDelete}>
                    Obriši
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </MenuItem>

          <MenuItem onClick={onCloseMenu}>
            <ListItemIcon>
              <CloseOutlinedIcon fontSize="small" sx={{ color: "#226f7d" }} />
            </ListItemIcon>
            <ListItemText>
              <DynamicText text="Zatvori" idx={Number(message.senderId) || 1} />
            </ListItemText>
          </MenuItem>
        </Menu>

        <DynamicAvatar name={displayName || "X"} idx={Number(message.senderId) || 1} />
      </div>
    )}

    {!isMine && (
      <div className="flex items-center gap-3">
        <DynamicAvatar name={displayName || "X"} idx={Number(message.senderId) || 1} />
        <span className="bg-accent p-3 rounded-lg max-w-xs">
          <DynamicText text={displayName} idx={Number(message.senderId) || 1} />
          {message.messageContent}
          <div className="text-xs text-gray-500 mt-1">{fmtTime(message.timestamp as any)}</div>
        </span>
      </div>
    )}
  </div>
);

// Centrirana sistemska poruka bez avatara i imena
const SystemNotice = ({ text }: { text: string }) => (
  <div className="w-full flex justify-center py-2">
    <span className="text-xs sm:text-sm text-muted-foreground bg-muted/60 px-4 py-2 rounded-xl">
      {text}
    </span>
  </div>
);

export default function MessageList() {
  const { selectedUser } = useSelectedUser();
  const { selectedChat,setSelectedChat } = useSelectedChat();
  const { removeChat } = useChatStore();

  const { selectedMessage, setSelectedMessage } = useSelectedMessage();

  const [messages, setMessages] = useState<Message[]>([]);
  const [members, setMembers] = useState<Record<string, User>>({});
  const membersInitializedRef = useRef(false);
  const prevMemberIdsRef = useRef<Set<string>>(new Set());
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [editMessage, setEditMessage] = useState<string>(selectedMessage?.messageContent ?? "");
 
  const open = Boolean(anchorEl);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const addSystemMessage = useCallback((text: string, ts?: string) => {
    const nowIso = ts ?? new Date().toISOString();
    const uniqueId = `sys-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setMessages((prev) => [
      ...prev,
      {
        messageId: uniqueId as unknown as number,
        messageContent: text,
        chatId: String(selectedChat?.chatId ?? ""),
        senderId: "admin",
        senderName: "Admin",
        timestamp: nowIso,
      } as unknown as Message,
    ]);
  }, [selectedChat?.chatId]);

  // autoscroll na dno kad dođe nova poruka
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchMembers = useCallback(async () => {
    try {
      const chatId = selectedChat?.chatId;
      if (!chatId) {
        setMembers({});
        membersInitializedRef.current = false;
        prevMemberIdsRef.current = new Set();
        return;
      }
      const token = localStorage.getItem("jwt");
      if (!token) return;
      const res = await fetch(`http://localhost:5185/api/Chat/users/${chatId}`, {
        method: "GET",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        credentials: "include",
      });
      if (!res.ok) return;
      const users: User[] = await res.json();
      const map: Record<string, User> = {};
      users.forEach((u) => {
        if (u?.userId) map[String(u.userId)] = u;
      });
      setMembers(map);
      // samo memoriši set; ne emituje sistemske poruke ovde (izbegni duplikate sa WS eventovima)
      const newIds = new Set(Object.keys(map));
      if (!membersInitializedRef.current) {
        membersInitializedRef.current = true;
      }
      prevMemberIdsRef.current = newIds;
    } catch {}
  }, [selectedChat?.chatId]);

  // 1) Realtime: join u sobu + WS handleri
  useEffect(() => {
    const hub = getChatHub();
    
    const onReceive = (msg: Message) => {
      console.log("[WS] ReceiveMessage", msg);
      setMessages((prev) => {
        if (prev.some((m) => m.messageId === msg.messageId)) return prev; // dedupe
        return [...prev, msg];
      });
    };

    const onUpdated = (msg: Message) => {
      console.log("[WS] MessageUpdated", msg);
      setMessages((prev) =>
        prev.map((m) =>
          m.messageId === msg.messageId
            ? { ...m, messageContent: msg.messageContent, timestamp: msg.timestamp }
            : m
        )
      );
    };

    const onMemberJoined = (p: { roomId: string; userId: string; ime?: string; prezime?: string; timestamp?: string }) => {
      const sameRoom = String(p.roomId) === String(selectedChat?.chatId);
      if (!sameRoom) return;
      const fullName = `${p.ime ?? ""} ${p.prezime ?? ""}`.trim() || "Korisnik";
      addSystemMessage(`${fullName} se pridružio chatu.`, p.timestamp);
      fetchMembers();
    };

    const onDeleted = (payload: { messageId: string | number }) => {
      console.log("[WS] MessageDeleted", payload);
      setMessages((prev) => prev.filter((m) => String(m.messageId) !== String(payload.messageId)) ?? null);
    };
    const onMemberRemoved = (p: { roomId: string; userId: string }) => {
      const sameRoom = String(p.roomId) === String(selectedChat?.chatId);
      if (!sameRoom) return;

      // Ako sam ja izbačen iz aktivne sobe → bez obaveštenja na ovom klijentu
      if (String(p.userId) === String(selectedUser?.userId)) {
        hub.invoke("LeaveRoom", String(p.roomId)).catch(() => {});
        setSelectedChat(undefined as any);
        safeLeaveRoom(String(p.roomId));
        if (selectedChat?.chatId) removeChat(String(selectedChat.chatId));
        return;
      }

      // Neko drugi je izbačen iz aktivne sobe → osveži članove i obavesti
      const removedName = `${(p as any).ime ?? ""} ${(p as any).prezime ?? ""}`.trim() || "Korisnik";
      const byAdmin = Boolean((p as any).byAdmin);
      if (byAdmin) {
        addSystemMessage(`Admin je uklonio korisnika ${removedName} iz chata.`);
      } else {
        addSystemMessage(`${removedName} je napustio/uklonjen iz chata.`);
      }
      fetchMembers();
    };

      hub.on("MemberRemoved", onMemberRemoved);
    hub.on("ReceiveMessage", onReceive);
    hub.on("MessageUpdated", onUpdated);
    hub.on("MemberJoined", onMemberJoined as any);
    hub.on("MemberLeft", ((p: any) => {
      const sameRoom = String(p.roomId) === String(selectedChat?.chatId);
      if (!sameRoom) return;
      const fullName = `${p.ime ?? ""} ${p.prezime ?? ""}`.trim() || "Korisnik";
      addSystemMessage(`${fullName} je napustio chat.`);
      fetchMembers();
    }) as any);
    hub.on("MessageDeleted", onDeleted);

    (async () => {
      if (selectedChat?.chatId) {
        console.log("[WS] joining room", String(selectedChat.chatId));
        await ensureHubJoined(String(selectedChat.chatId));
      }
    })();

    return () => {
      hub.off("ReceiveMessage", onReceive);
      hub.off("MessageUpdated", onUpdated);
      hub.off("MessageDeleted", onDeleted);
      hub.off("MemberJoined", onMemberJoined as any);
      hub.off("MemberLeft", ({} as any));
      hub.off("MemberRemoved",onMemberRemoved)
      if (selectedChat?.chatId) {
        hub.invoke("LeaveRoom", String(selectedChat.chatId)).catch(() => {});
      }
    };
  }, [selectedChat?.chatId]);

  // 3) Fetch members for live name mapping (initial + periodic)
  useEffect(() => {
    let timer: any;
    fetchMembers();
    timer = setInterval(fetchMembers, 15000);
    return () => timer && clearInterval(timer);
  }, [selectedChat?.chatId, fetchMembers]);

  // 2) HTTP: učitaj istoriju kad se promeni chat
  useEffect(() => {
    const chatId = selectedChat?.chatId;
    if (!chatId) {
      setMessages([]);
      return;
    }

    const controller = new AbortController();

    (async () => {
      try {
        const token = localStorage.getItem("jwt");
        if (!token) throw new Error("JWT token nije pronađen u local storage.");

        const res = await fetch(`http://localhost:5185/api/Message/chat/${chatId}`, {
          method: "GET",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (!res.ok) throw new Error(await res.text());
        const data: Message[] = await res.json();

        data.sort(
          (a, b) =>
            new Date(a.timestamp as any).getTime() - new Date(b.timestamp as any).getTime()
        );

        setMessages(data);
      } catch (err: any) {
        if (err?.name !== "AbortError") console.error("getMessages error:", err);
      }
    })();

    return () => controller.abort();
  }, [selectedChat?.chatId]);

  // ——— UI helpers ———

  const handleBubbleMenu = (
    e: React.MouseEvent<HTMLSpanElement>,
    message: Message
  ) => {
    setSelectedMessage(message);
    setEditMessage(message.messageContent ?? "");
    setAnchorEl(e.currentTarget as HTMLElement);
  };
  const closeMenu = () => setAnchorEl(null);

  // ——— Akcije: EDIT / DELETE ———

  const deleteMessage = async () => {
    try {
      const token = localStorage.getItem("jwt");
      if (!token) return console.error("JWT token nije pronađen.");

      const id = selectedMessage?.messageId;
      if (!id) return;

      const resp = await fetch(`http://localhost:5185/api/Message/delete/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });

      if (!resp.ok) {
        console.error("Delete failed:", await resp.text());
        return;
      }
      const idStr = String(id);
       setMessages(prev => prev.filter(m => String(m.messageId) !== idStr));
      // Ne moramo lokalno da skidamo poruku — WS "MessageDeleted" će to uraditi.
      Toast({ title: "Poruka uspešno obrisana" });
      closeMenu();
       setSelectedMessage(undefined as any);
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditMessage = async () => {
    try {
      const token = localStorage.getItem("jwt");
      if (!token) return console.error("JWT token nije pronađen.");

      const id = selectedMessage?.messageId;
      if (!id) return;

      const resp = await fetch(`http://localhost:5185/api/Message/update/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(editMessage ?? ""),
      });

      if (!resp.ok) {
        console.error("Update failed:", await resp.text());
        return;
      }

      // Ne patchujemo lokalno — WS "MessageUpdated" ažurira listu.
      Toast({ title: "Poruka uspešno izmenjena" });
      closeMenu();
    } catch (e) {
      console.error(e);
    }
  };

  // ——— Render ———

  const myUserId = useMemo(() => selectedUser?.userId, [selectedUser?.userId]);

  return (
    <div className="w-full overflow-y-auto overflow-x-hidden h-full flex flex-col">
      <AnimatePresence>
        {messages.map((message, idx) => {
          const isSystem = String(message.senderId).toLowerCase() === "admin" || String(message.senderId).toLowerCase() === "system" || String(message.senderName).toLowerCase() === "admin";
          const isMine = !isSystem && message.senderId === myUserId;
          const displayName = isMine
            ? `${selectedUser?.ime ?? ""} ${selectedUser?.prezime ?? ""}`.trim() || "Ja"
            : `${members[String(message.senderId)]?.ime ?? ""} ${members[String(message.senderId)]?.prezime ?? ""}`.trim() || message.senderName || "X";
          const showDateDivider = idx === 0 || !isSameDay(message.timestamp, messages[idx - 1]?.timestamp);
          const dividerLabel = isToday(message.timestamp) ? "Danas" : fmtDate(message.timestamp);

          return (
            <div key={`row-${String(message.messageId ?? `${message.senderId}-${message.timestamp}-${idx}`)}`} className="w-full">
              {showDateDivider && (
                <div className="w-full flex justify-center py-2">
                  <DateDivider label={dividerLabel} />
                </div>
              )}
              {isSystem ? (
                <SystemNotice text={message.messageContent} />
              ) : (
                <motion.div
                  key={`msg-${String(message.messageId ?? `${message.senderId}-${message.timestamp}-${idx}`)}`}
                  layout
                  initial={{ opacity: 0, scale: 1, y: 50, x: 0 }}
                  animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
                  exit={{ opacity: 0, scale: 1, y: 1, x: 0 }}
                  transition={{
                    opacity: { duration: 0.1 },
                    layout: { type: "spring", bounce: 0.3, duration: 0.25 },
                  }}
                  style={{ originX: 0.5, originY: 0.5 }}
                  className={cn(
                    "flex flex-col gap-2 p-4 whitespace-pre-wrap",
                    isMine ? "items-end" : "items-start"
                  )}
                >
                  <MessageBubble
                    message={message}
                    isMine={isMine}
                    displayName={displayName}
                    onOpenMenu={(e) => handleBubbleMenu(e, message)}
                    anchorEl={anchorEl}
                    open={open}
                    onCloseMenu={closeMenu}
                    onEdit={handleEditMessage}
                    onDelete={deleteMessage}
                    editMessage={editMessage}
                    setEditMessage={setEditMessage}
                  />
                </motion.div>
              )}
            </div>
          );
        })}
      </AnimatePresence>

      {/* autoscroll anchor */}
      <div ref={bottomRef} />
    </div>
  );
}

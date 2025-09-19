"use client";
import * as signalR from "@microsoft/signalr";

let connection: signalR.HubConnection | null = null;

export function getChatHub(): signalR.HubConnection {
  if (connection) return connection;
  const url = process.env.NEXT_PUBLIC_CHAT_HUB_URL ?? "/hubs/chat";
  connection = new signalR.HubConnectionBuilder()
    .withUrl(url, {
      accessTokenFactory: () =>
        typeof window !== "undefined" ? localStorage.getItem("jwt") ?? "" : "",
      withCredentials: true,
    })
    .withAutomaticReconnect()
    .build();
  return connection;
}

async function waitUntilConnected(hub: signalR.HubConnection, timeoutMs = 5000) {
  const start = Date.now();
  // ako je diskonektovan – start
  if (hub.state === signalR.HubConnectionState.Disconnected) {
    await hub.start();
  }
  // ako nije connected (Connecting/Reconnecting) – čekaj
  while (hub.state !== signalR.HubConnectionState.Connected) {
    if (Date.now() - start > timeoutMs) {
      throw new Error("Hub not connected in time");
    }
    await new Promise((r) => setTimeout(r, 50));
  }
}

export async function ensureHubJoined(roomId: string) {
  const hub = getChatHub();
  await waitUntilConnected(hub);
  await hub.invoke("JoinRoom", roomId);
  return hub;
}

export async function safeLeaveRoom(roomId: string) {
  const hub = getChatHub();
  try {
    await waitUntilConnected(hub, 1000); // kratko čekaj; ako ne uspe, samo ignoriši
    await hub.invoke("LeaveRoom", roomId);
  } catch {}
}

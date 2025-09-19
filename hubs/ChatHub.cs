using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace ChatApp.Hubs
{
    [Authorize] 
   public class ChatHub : Hub
    {
        public Task JoinRoom(string roomId) =>
            Groups.AddToGroupAsync(Context.ConnectionId, roomId);

        public Task LeaveRoom(string roomId) =>
            Groups.RemoveFromGroupAsync(Context.ConnectionId, roomId);

        public Task SendMessage(string roomId, ChatMessage msg) =>
            Clients.Group(roomId).SendAsync("ReceiveMessage", msg);

        public Task NotifyMessageUpdated(string roomId, ChatMessage msg) =>
            Clients.Group(roomId).SendAsync("MessageUpdated", msg);

        public Task NotifyMessageDeleted(string roomId, string messageId) =>
            Clients.Group(roomId).SendAsync("MessageDeleted", new { messageId });
    }

    public record ChatMessage(
        string MessageId,
        string ChatId,
        string SenderId,
        string SenderName,
        string MessageContent,
        DateTime Timestamp
    );
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.DotNet.Scaffolding.Shared.Messaging;
using Microsoft.EntityFrameworkCore.Metadata.Internal;
using Models;
using StackExchange.Redis;
using Microsoft.AspNetCore.SignalR;
using ChatApp.Hubs; 


[Authorize]
[Route("api/[controller]")]
[ApiController]
public class MessageController:ControllerBase{
    private readonly IDatabase _redisDb;
    private readonly RedisService _redisService;
    private readonly IHubContext<ChatHub> _hub;

    public MessageController(RedisService redisService, IHubContext<ChatHub> hub)
    {
        _redisService = redisService;
        _redisDb = _redisService.GetDatabase();
        _hub = hub;
    }
     //za proveru
     [HttpGet("getAllMessages")]
     public async Task<IActionResult> GetAllMessages(){
        try{
            var msgKeys = _redisDb.Multiplexer.GetServer(_redisDb.Multiplexer.GetEndPoints()[0]).Keys(pattern: "message:*");

            var messages=new List<Models.Message>();

            foreach(var key in msgKeys){
                var keyType = await _redisDb.KeyTypeAsync(key);

                  if (keyType != RedisType.Hash)
                      {
                            // Preskočite ako ključ nije tipa hash
                        continue;
                      }
              var hashEntries=await _redisDb.HashGetAllAsync(key);

              var message= new Models.Message{
                 MessageId=hashEntries.FirstOrDefault(x=> x.Name=="MessageId").Value,
                  MessageContent=hashEntries.FirstOrDefault(x=> x.Name=="MessageContent").Value,
                 ChatId=hashEntries.FirstOrDefault(x=> x.Name=="ChatId").Value,
                 SenderId=hashEntries.FirstOrDefault(x=> x.Name=="SenderId").Value,
                 Timestamp=DateTime.Parse(hashEntries.FirstOrDefault(x=> x.Name=="Timestamp").Value)
            
                 };

             messages.Add(message);
             }
                 return Ok(messages);
        }
        catch(Exception e)
        {
           return StatusCode(500, $"Došlo je do greške: {e.Message}");
        }
     }
     [HttpPost("addMessage")]
     public async Task<IActionResult> AddMessage([FromBody]Models.Message message){
        
        var msgid=await _redisService.GenerateIncrementalId("message:id");
        string msgKey=$"message:{msgid}";
        message.MessageId=msgid.ToString();
        message.Timestamp=DateTime.UtcNow;
        string userKey=$"user:{message.SenderId}";
        var hashEntries=await _redisDb.HashGetAllAsync(userKey);
        var ime=hashEntries.FirstOrDefault(x => x.Name == "Ime").Value;
        var prezime=hashEntries.FirstOrDefault(x => x.Name == "Prezime").Value;
        var naziv=$"{ime}  {prezime}";
        message.SenderName=naziv;
        await _redisDb.HashSetAsync(msgKey,new HashEntry[]{
            new HashEntry("MessageId",message.MessageId),
            new HashEntry("MessageContent",message.MessageContent),
            new HashEntry("ChatId",message.ChatId),
            new HashEntry("SenderId",message.SenderId),
            new HashEntry("SenderName",message.SenderName),
            new HashEntry("Timestamp",message.Timestamp?.ToString("o"))
        });
        await _hub.Clients.Group(message.ChatId!).SendAsync("ReceiveMessage", message);
        return Ok(message);

     }
     [HttpGet("chat/{chatId}")]
     public async Task<IActionResult> GetMessagesFromChat(string chatId){

        var msgKeys=_redisDb.Multiplexer.GetServer(_redisDb.Multiplexer.GetEndPoints().First()).Keys(pattern:$"message:*").ToArray();
        var msgs=new List<Models.Message>();

        foreach(var key in msgKeys){
        if (await _redisDb.KeyTypeAsync(key) != RedisType.Hash)
        {
            continue; // Preskoči ako nije Hash
        }
            var hashEntries=await _redisDb.HashGetAllAsync(key);
            if(hashEntries.FirstOrDefault(x => x.Name=="ChatId").Value==chatId){
                var message= new Models.Message{

                    MessageId = hashEntries.FirstOrDefault(x => x.Name == "MessageId").Value,
                    MessageContent = hashEntries.FirstOrDefault(x => x.Name == "MessageContent").Value,
                    ChatId = hashEntries.FirstOrDefault(x => x.Name == "ChatId").Value,
                    SenderId = hashEntries.FirstOrDefault(x => x.Name == "SenderId").Value,
                    SenderName = hashEntries.FirstOrDefault(x => x.Name == "SenderName").Value,
                    Timestamp = DateTime.Parse(hashEntries.FirstOrDefault(x => x.Name == "Timestamp").Value)
                };
                msgs.Add(message);
            }
        }
        var sortedMsgs=msgs.OrderBy(m=> m.Timestamp).ToList();
        return Ok(sortedMsgs);

     }
    [HttpDelete("delete/{messageId}")]
    public async Task<IActionResult> DeleteMessage(string messageId)
    {
        string messageKey = $"message:{messageId}";

        if (!await _redisDb.KeyExistsAsync(messageKey))
        {
            return NotFound("Message not found.");
        }

        var chatId = await _redisDb.HashGetAsync(messageKey, "ChatId");

    await _redisDb.KeyDeleteAsync(messageKey);

    // >>> EMIT svima u sobi da uklone poruku iz UI-ja
    if (chatId.HasValue)
        await _hub.Clients.Group(chatId.ToString()).SendAsync("MessageDeleted", new { messageId });

    return Ok("Message deleted successfully.");
    }
    [HttpPut("update/{messageId}")]
    public async Task<IActionResult> UpdateMessage(string messageId,[FromBody]string nova){

        string messageKey=$"message:{messageId}";
      
         if (!await _redisDb.KeyExistsAsync(messageKey))
        {
            return NotFound("Message not found.");
        }
        await _redisDb.HashSetAsync(messageKey, new HashEntry[] {

            new HashEntry("MessageContent", nova),
            new HashEntry("Timestamp", DateTime.UtcNow.ToString("o"))

         });
        var hash = await _redisDb.HashGetAllAsync(messageKey);
        var updated = new Models.Message
        {
        MessageId   = hash.FirstOrDefault(x => x.Name == "MessageId").Value,
        MessageContent = hash.FirstOrDefault(x => x.Name == "MessageContent").Value,
        ChatId      = hash.FirstOrDefault(x => x.Name == "ChatId").Value,
        SenderId    = hash.FirstOrDefault(x => x.Name == "SenderId").Value,
        SenderName  = hash.FirstOrDefault(x => x.Name == "SenderName").Value,
        Timestamp   = DateTime.Parse(hash.FirstOrDefault(x => x.Name == "Timestamp").Value)
         }  ;

          await _hub.Clients.Group(updated.ChatId!).SendAsync("MessageUpdated", updated);
        return Ok(updated);

    }
}
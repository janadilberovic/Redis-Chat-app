using ChatApp.Hubs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Models;
using StackExchange.Redis;
using Microsoft.AspNetCore.SignalR;
using ChatApp.Hubs; 
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ChatController : ControllerBase
{

    private readonly IDatabase _redisDb;
    private readonly RedisService _redisService;
    private readonly IHubContext<ChatHub> _hub;

    public ChatController(RedisService redisService, IHubContext<ChatHub> hub)
    {
        _redisService = redisService;
        _redisDb = _redisService.GetDatabase();
        _hub = hub;
    }

    [HttpPost("create/{idUser}")]
    public async Task<IActionResult> CreateChat([FromBody] ChatDTO chat, string idUser)
    {

        var chatGeneratedId = await _redisService.GenerateIncrementalId("chat:id");
        string chatKey = $"chat:{chatGeneratedId}";
        var ChatId = chatGeneratedId.ToString();
        var AdminId = idUser;
        chat.Participants.Add(idUser);
        await _redisDb.HashSetAsync(chatKey, new HashEntry[]{
            new HashEntry("ChatId",ChatId),
            new HashEntry("ChatName",chat.ChatName),
            new HashEntry("AdminId",AdminId),
            new HashEntry("ChatDescription",chat.ChatDescription),
            new HashEntry("Participants",string.Join(",",chat.Participants))
        });
        return Ok("Chat je kreiran uspesno");
    }
    [HttpGet("all")]
    public async Task<IActionResult> GetAllChats()
    {
        var server = _redisDb.Multiplexer.GetServer(_redisDb.Multiplexer.GetEndPoints().First());
        var chatKeys = server.Keys(pattern: $"chat:*").ToArray();

        var chats = new List<Chat>();
        foreach (var key in chatKeys)
        {
            var keyType = await _redisDb.KeyTypeAsync(key);
            if (keyType != RedisType.Hash)
            {
                continue; // Preskočite ključeve koji nisu hash
            }
            var hashEntries = await _redisDb.HashGetAllAsync(key);
            var chat = new Chat
            {
                ChatId = hashEntries.FirstOrDefault(x => x.Name == "ChatId").Value,
                ChatName = hashEntries.FirstOrDefault(x => x.Name == "ChatName").Value,
                AdminId = hashEntries.FirstOrDefault(x => x.Name == "AdminId").Value,
                ChatDescription = hashEntries.FirstOrDefault(x => x.Name == "ChatDescription").Value,
                Participants = hashEntries.FirstOrDefault(x => x.Name == "Participants").Value.ToString().Split(',').ToList()
            };
            chats.Add(chat);
        }

        return Ok(chats);
    }
    [HttpGet("{chatId}")]
    public async Task<IActionResult> GetChatById(string chatId)
    {
        string chatKey = $"chat:{chatId}";

        if (!await _redisDb.KeyExistsAsync(chatKey))
        {
            return NotFound("Chat not found.");
        }

        var hashEntries = await _redisDb.HashGetAllAsync(chatKey);
        var chat = new Chat
        {
            ChatId = hashEntries.FirstOrDefault(x => x.Name == "ChatId").Value,
            ChatName = hashEntries.FirstOrDefault(x => x.Name == "ChatName").Value,
            AdminId = hashEntries.FirstOrDefault(x => x.Name == "AdminId").Value,
            ChatDescription = hashEntries.FirstOrDefault(x => x.Name == "ChatDescription").Value,
            Participants = hashEntries.FirstOrDefault(x => x.Name == "Participants").Value.ToString().Split(',').ToList()
        };

        return Ok(chat);
    }
    [HttpPut("update/{chatId}/{idUser}")]
    public async Task<IActionResult> UpdateChat(string chatId, [FromBody] ChatDTO chat, string idUser)
    {

        if (chat == null)
        {
            return BadRequest("Chat nije validan");
        }

        try
        {
            string chatKey = $"chat:{chatId}";
            if (!await _redisDb.KeyExistsAsync(chatKey))
            {
                return NotFound("Chat sa datim ID-jem ne postoji");
            }

            var hashEntries = await _redisDb.HashGetAllAsync(chatKey);

            if (hashEntries.Length == 0)
            {
                return NotFound("Chat nije pronadjen");
            }
            var adminChat = hashEntries.FirstOrDefault(e => e.Name == "AdminId").Value;
            if (idUser != adminChat)
            {
                return Unauthorized("Samo admin moze promeniti postavke chata");
            }
            var hashUpdates = new List<HashEntry>();
            if (!string.IsNullOrEmpty(chat.ChatName))
            {
                hashUpdates.Add(new HashEntry("ChatName", chat.ChatName));
            }
            if (!string.IsNullOrEmpty(chat.ChatDescription))
            {
                hashUpdates.Add(new HashEntry("ChatDescription", chat.ChatDescription));
            }
            if (!string.IsNullOrEmpty(string.Join(",", chat.Participants)))
            {
                hashUpdates.Add(new HashEntry("Participants", string.Join(",", chat.Participants)));
            }
            if (hashUpdates.Count > 0)
            {
                await _redisDb.HashSetAsync(chatKey, hashUpdates.ToArray());
            }

            return Ok("Chat je uspesno azuriran!");

        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Došlo je do greške: {ex.Message}");
        }
    }
    [HttpPut("addUser/{chatId}/{userId}")]
    public async Task<IActionResult> AddUserToChat(string chatId, string userId)
    {
        try
        {
            string chatKey = $"chat:{chatId}";
            string userKey = $"user:{userId}";
            if (!await _redisDb.KeyExistsAsync(chatKey))
            {
                return NotFound("Chat sa datim ID-jem ne postoji");
            }
            if (!await _redisDb.KeyExistsAsync(userKey))
            {
                return NotFound("Korisnik sa datim ID-jem ne postoji");
            }
            var hashEntries = await _redisDb.HashGetAllAsync(chatKey);
            var participantsEntry = hashEntries.FirstOrDefault(x => x.Name == "Participants");

            List<string> participants = new List<string>();
            if (!string.IsNullOrEmpty(participantsEntry.Value))
            {
                participants = participantsEntry.Value.ToString().Split(',').ToList();
            }
            if (participants.Contains(userId))
            {
                return BadRequest("Korisnik je već u chatu.");
            }
            participants.Add(userId);

            await _redisDb.HashSetAsync(chatKey, new HashEntry[]
             {
                new HashEntry("Participants", string.Join(",", participants))
             });
            // emit MemberJoined sa imenom/prezimenom
            var userHash = await _redisDb.HashGetAllAsync(userKey);
            var ime = userHash.FirstOrDefault(x => x.Name == "Ime").Value.ToString();
            var prezime = userHash.FirstOrDefault(x => x.Name == "Prezime").Value.ToString();
            await _hub.Clients.Group(chatId.ToString())
                 .SendAsync("MemberJoined", new { roomId = chatId.ToString(), userId = userId.ToString(), ime, prezime });

            return Ok("Korisnik je uspešno dodat u chat.");
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Došlo je do greške: {ex.Message}");
        }



    }
    [HttpPut("removeUser/{chatId}/{userId}")]
    public async Task<IActionResult> RemoveUserFromChat(string chatId, string userId)
    {
        try
        {
            // Definišite ključ za chat
            string chatKey = $"chat:{chatId}";

            // Proverite da li chat postoji
            if (!await _redisDb.KeyExistsAsync(chatKey))
            {
                return NotFound("Chat sa datim ID-jem ne postoji.");
            }

            // Dohvatite listu učesnika četa
            var hashEntries = await _redisDb.HashGetAllAsync(chatKey);
            var participantsEntry = hashEntries.FirstOrDefault(x => x.Name == "Participants");

            if (string.IsNullOrEmpty(participantsEntry.Value))
            {
                return NotFound("Lista učesnika je prazna.");
            }

            // Konvertujte listu učesnika u List<string>
            List<string> participants = participantsEntry.Value.ToString().Split(',').ToList();

            // Proverite da li korisnik postoji u listi
            if (!participants.Contains(userId))
            {
                return BadRequest("Korisnik nije u chat-u.");
            }

            // Uklonite korisnika iz liste učesnika
            participants.Remove(userId);

            // Ažurirajte listu učesnika u Redis-u
            await _redisDb.HashSetAsync(chatKey, new HashEntry[]
            {
            new HashEntry("Participants", string.Join(",", participants))
            });
            // fetch ime/prezime pre emitovanja (user može ostati u bazi)
            string userKey = $"user:{userId}";
            string ime = "";
            string prezime = "";
            if (await _redisDb.KeyExistsAsync(userKey))
            {
                var userHash = await _redisDb.HashGetAllAsync(userKey);
                ime = userHash.FirstOrDefault(x => x.Name == "Ime").Value.ToString();
                prezime = userHash.FirstOrDefault(x => x.Name == "Prezime").Value.ToString();
            }
            await _hub.Clients.Group(chatId.ToString())
                 .SendAsync("MemberRemoved", new { roomId = chatId.ToString(), userId = userId.ToString(), ime, prezime, byAdmin = true });
            return Ok("Korisnik je uspešno uklonjen iz chat-a.");
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Došlo je do greške: {ex.Message}");
        }
    }

    // Dobrovoljno napuštanje chata – isto kao remove, ali emituje poseban event MemberLeft
    [HttpPut("leave/{chatId}/{userId}")]
    public async Task<IActionResult> LeaveChat(string chatId, string userId)
    {
        try
        {
            string chatKey = $"chat:{chatId}";
            if (!await _redisDb.KeyExistsAsync(chatKey))
            {
                return NotFound("Chat sa datim ID-jem ne postoji.");
            }

            var hashEntries = await _redisDb.HashGetAllAsync(chatKey);
            var participantsEntry = hashEntries.FirstOrDefault(x => x.Name == "Participants");
            if (string.IsNullOrEmpty(participantsEntry.Value))
            {
                return NotFound("Lista učesnika je prazna.");
            }
            List<string> participants = participantsEntry.Value.ToString().Split(',').ToList();
            if (!participants.Contains(userId))
            {
                return BadRequest("Korisnik nije u chatu.");
            }

            participants.Remove(userId);
            await _redisDb.HashSetAsync(chatKey, new HashEntry[]
            {
                new HashEntry("Participants", string.Join(",", participants))
            });

            string userKey = $"user:{userId}";
            string ime = "";
            string prezime = "";
            if (await _redisDb.KeyExistsAsync(userKey))
            {
                var userHash = await _redisDb.HashGetAllAsync(userKey);
                ime = userHash.FirstOrDefault(x => x.Name == "Ime").Value.ToString();
                prezime = userHash.FirstOrDefault(x => x.Name == "Prezime").Value.ToString();
            }
            await _hub.Clients.Group(chatId.ToString())
                 .SendAsync("MemberLeft", new { roomId = chatId.ToString(), userId = userId.ToString(), ime, prezime });
            return Ok("Korisnik je napustio chat.");
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Došlo je do greške: {ex.Message}");
        }
    }
    [HttpGet("users/{chatId}")]
    public async Task<IActionResult> GetAllUsersInChat(string chatId)
    {
        try
        {
            // Definišite ključ za chat
            string chatKey = $"chat:{chatId}";

            // Proverite da li chat postoji
            if (!await _redisDb.KeyExistsAsync(chatKey))
            {
                return NotFound("Chat sa datim ID-jem ne postoji.");
            }

            // Dohvatite sve hash vrednosti za chat
            var hashEntries = await _redisDb.HashGetAllAsync(chatKey);
            var participantsEntry = hashEntries.FirstOrDefault(x => x.Name == "Participants");

            if (string.IsNullOrEmpty(participantsEntry.Value))
            {
                return NotFound("Lista učesnika je prazna.");
            }

            // ovo je lista idjeva 
            List<string> participants = participantsEntry.Value.ToString().Split(',').ToList();
            //sad treba da dohvatim sve usere
            List<User> users = new List<User>();
            // Iterirajte kroz sve učesnike
            foreach (var userId in participants)
            {
                string userKey = $"user:{userId}"; // ključ za svakog korisnika

                // Proverite da li korisnik postoji
                if (await _redisDb.KeyExistsAsync(userKey))
                {
                    var userHashEntries = await _redisDb.HashGetAllAsync(userKey);

                    var user = new User
                    {
                        UserId = userHashEntries.FirstOrDefault(x => x.Name == "UserId").Value,
                        Ime = userHashEntries.FirstOrDefault(x => x.Name == "Ime").Value,
                        Prezime = userHashEntries.FirstOrDefault(x => x.Name == "Prezime").Value,
                        Email = userHashEntries.FirstOrDefault(x => x.Name == "Email").Value,
                        Password = userHashEntries.FirstOrDefault(x => x.Name == "Password").Value,
                        LastActiveAt = DateTime.Parse(userHashEntries.FirstOrDefault(x => x.Name == "LastActiveAt").Value)
                    };

                    users.Add(user);
                }
            }


            return Ok(users);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Došlo je do greške: {ex.Message}");
        }
    }
    [HttpDelete("deleteChat/{chatId}")]
    public async Task<IActionResult> DeleteChat(string chatId)
    {
        string chatKey = $"chat:{chatId}";

        if (!await _redisDb.KeyExistsAsync(chatKey))
        {
            return NotFound("Chat nije pronadjen.");
        }

        await _redisDb.KeyDeleteAsync(chatKey);
        return Ok("Chat je uspesno obrisan.");
    }
    [HttpGet("isUserInChat/{userId}/{chatId}")]
    public async Task<IActionResult> IsUserInChat(string userId, string chatId)
    {
        string chatKey = $"chat:{chatId}";

        if (!await _redisDb.KeyExistsAsync(chatKey))
        {
            return NotFound("Chat nije pronadjen.");
        }
        var hashEntries = await _redisDb.HashGetAllAsync(chatKey);
        var participantsEntry = hashEntries.FirstOrDefault(x => x.Name == "Participants");

        if (string.IsNullOrEmpty(participantsEntry.Value))
        {
            return NotFound("Lista učesnika je prazna.");
        }
        List<string> participants = participantsEntry.Value.ToString().Split(',').ToList();

        if(participants.Contains(userId)){
            return Ok("Korisnik je u chat-u");
        }
        else{
            return BadRequest("Korisnik nije u chatu");
        }
    }
    

}
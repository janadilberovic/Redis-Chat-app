using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore.Metadata.Internal;
using Microsoft.IdentityModel.Tokens;
using Models;
using StackExchange.Redis;

[Route("api/[controller]")]
[ApiController]
public class UserController:ControllerBase{

    private readonly IDatabase _redisDb;
     private readonly IConfiguration _configuration;
    private readonly RedisService _redisService;
     private readonly IUserService _userService;
    public UserController(RedisService redisService,IConfiguration configuration,IUserService userService){
        _redisService=redisService;
        _configuration=configuration;
        _redisDb=_redisService.GetDatabase();
        _userService=userService;
    }
    private static readonly List<string> administratori = ["jana@gmail.com","teodora@gmail.com"];
    

   [HttpPost("register")]
public async Task<IActionResult> Register([FromBody]User user)
{
    if (user == null || string.IsNullOrEmpty(user.Email) || string.IsNullOrEmpty(user.Password))
    {
        return BadRequest("Email i lozinka su obavezni.");
    }

    try
    {   //provericu po email-u da li imam korisnika vec, a kasnije cu da mapiram kljuc na email kao "strani kljuc"
        var emailKey=$"email:{user.Email}";
        var existingUserId=await _redisDb.StringGetAsync(emailKey);
        if(!existingUserId.IsNullOrEmpty){
            return BadRequest("Korisnik sa tim email-om vec postoji!");
        }
        //sad pravim novog korisnika
        var newUserId=await _redisService.GenerateIncrementalId("user:id");
        user.UserId=newUserId.ToString();
        user.LastActiveAt=DateTime.UtcNow;
        
        var userKey=$"user:{user.UserId}";
        await _redisDb.HashSetAsync(userKey,new HashEntry[]{
            new HashEntry("UserId", user.UserId),
            new HashEntry("Ime",user.Ime),
            new HashEntry("Prezime",user.Prezime),
            new HashEntry("Email",user.Email),
            new HashEntry("Password",user.Password),
            new HashEntry("LastActiveAt",user.LastActiveAt.ToString("o"))
        });

        //dodajem da bi mogla da nalazim po mail-u 
        await _redisDb.StringSetAsync(emailKey,user.UserId);

        return Ok("Korisnik je uspesno registrovan");
    }
    catch (Exception e)
    {
        return StatusCode(500, $"Došlo je do greške: {e.Message}");
    }
}
[HttpPost("login")]
public async Task<IActionResult> Login([FromBody]LoginRequest request){
    string emailKey=$"email:{request.Email}";

    if(!await _redisDb.KeyExistsAsync(emailKey)){
        return Unauthorized("Pogresan email ili lozinka");
    }

    //posto smo mapirali userid na email sad mozemo da dobijemo id
    string userId=await _redisDb.StringGetAsync(emailKey);
    string userKey=$"user:{userId}";
    

    var storedPassword=await _redisDb.HashGetAsync(userKey,"Password");
    if(storedPassword!=request.Password)
    {
    return Unauthorized("Pogresna lozinka");
    }
    
                string jwt = CreateToken(request.Email,request.Password);
                Response.ContentType = "text/plain";
                //zanemariti ????
                Response.Cookies.Append("jwt", jwt, new CookieOptions
                {
                    HttpOnly = true,
                    Expires = DateTime.UtcNow.AddHours(1) // Postavi vreme isteka kolačića
                });
                return Ok(jwt);
   
}
 [HttpPut("update/{userId}")]
 public async Task<IActionResult> UpdateUser(string userId,[FromBody]UserDTO request){
        
        string userKey=$"user:{userId}";

      
        if (!await _redisDb.KeyExistsAsync(userKey))
        {
            return NotFound("User not found.");
        }

        if (!string.IsNullOrEmpty(request.Ime))
        {
            await _redisDb.HashSetAsync(userKey, "Ime", request.Ime);
        }

        if (!string.IsNullOrEmpty(request.Prezime))
        {
            await _redisDb.HashSetAsync(userKey, "Prezime", request.Prezime);
        }

        if (!string.IsNullOrEmpty(request.Password))
        {
            await _redisDb.HashSetAsync(userKey, "Password", request.Password);
        }

        

        return Ok("User updated successfully.");
}
[HttpDelete("delete/{userId}")]
public async Task<IActionResult> DeleteUser(string userId){
    string userKey=$"user:{userId}";

    if(!await _redisDb.KeyExistsAsync(userKey)){
        return BadRequest("Korisnik nije pronadjen");
    }

    string email=await _redisDb.HashGetAsync(userKey,"Email");
    string emailKey=$"email:{email}";

    await _redisDb.KeyDeleteAsync(emailKey);
    await _redisDb.KeyDeleteAsync(userKey);

    return Ok("Korisnik je uspesno obrisan");
}

[HttpGet("GetAllUsers")]
public async Task<IActionResult> GetAllUsers(){

    var userKeys = _redisDb.Multiplexer.GetServer(_redisDb.Multiplexer.GetEndPoints()[0]).Keys(pattern: "user:*");

    var users=new List<User>();

    foreach(var key in userKeys){
         var keyType = await _redisDb.KeyTypeAsync(key);

        if (keyType != RedisType.Hash)
        {
            // Preskočite ako ključ nije tipa hash
            continue;
        }
        var hashEntries=await _redisDb.HashGetAllAsync(key);

        var user= new User{
            UserId=hashEntries.FirstOrDefault(x=> x.Name=="UserId").Value,
            Ime=hashEntries.FirstOrDefault(x=> x.Name=="Ime").Value,
            Prezime=hashEntries.FirstOrDefault(x=> x.Name=="Prezime").Value,
            Email=hashEntries.FirstOrDefault(x=> x.Name=="Email").Value,
            Password=hashEntries.FirstOrDefault(x=> x.Name=="Password").Value,
            LastActiveAt=DateTime.Parse(hashEntries.FirstOrDefault(x=> x.Name=="LastActiveAt").Value)
            
        };

        users.Add(user);
    }

    return Ok(users);
}
[HttpGet("GetUserChats/{userId}")]
public async Task<IActionResult> GetUserChats(string userId){
    var server = _redisDb.Multiplexer.GetServer(_redisDb.Multiplexer.GetEndPoints().First());
    var chatKeys = server.Keys(pattern: $"chat:*").ToArray();

    var chats=new List<Chat>();
    foreach(var key in chatKeys){
        var keyType = await _redisDb.KeyTypeAsync(key);
        if (keyType != RedisType.Hash)
        {
             continue; // Preskočite ključeve koji nisu hash
        }

        //sad uzimam listu ucesnika
        var hashEntries = await _redisDb.HashGetAllAsync(key);
        var participants=hashEntries.FirstOrDefault(x => x.Name == "Participants").Value.ToString().Split(',',StringSplitOptions.RemoveEmptyEntries).ToList();

        if(participants.Contains(userId)){
            var chat = new Chat
            {
                ChatId = hashEntries.FirstOrDefault(x => x.Name == "ChatId").Value,
                ChatName = hashEntries.FirstOrDefault(x => x.Name == "ChatName").Value,
                AdminId=hashEntries.FirstOrDefault(x=>x.Name=="AdminId").Value,
                ChatDescription = hashEntries.FirstOrDefault(x => x.Name == "ChatDescription").Value,
                Participants = hashEntries.FirstOrDefault(x => x.Name == "Participants").Value.ToString().Split(',').ToList()
            };
            chats.Add(chat);
        }


    }
    return Ok(chats);
}
private string CreateToken(string email, string sifra)
{
    List<Claim> claims = new List<Claim> {
                    new Claim(ClaimTypes.Name, email),
                    new Claim(ClaimTypes.Role, "user"),
                };
    Console.WriteLine($"Token kreiran za email: {email}");


    


            if(administratori.Contains(email))
            {
                claims.Add(new Claim(ClaimTypes.Role, "admin"));
                Console.WriteLine("admin");
            }

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
                _configuration.GetSection("AppSettings:Token").Value!));

            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256Signature);

            var token = new JwtSecurityToken(
                    claims: claims,
                    expires: DateTime.Now.AddDays(1),
                    signingCredentials: creds
                );

            var jwt = new JwtSecurityTokenHandler().WriteToken(token);

            return jwt;
}
[HttpPost("logout"), Authorize(Roles = "user")]
public IActionResult Logout()
{
    Response.Cookies.Delete("jwt"); //izbaci taj token iz cookie-ja

    return Ok(new
     {
                message = "success"
     });
 }
[Authorize]
[HttpGet("current-user")]
public async Task<IActionResult> GetCurrentUser()
{
    // Ekstrakcija email-a iz tokena
    var email = _userService.GetUser();
     if(email == null)
            {
                return StatusCode(401, $"Došlo je do greške prilikom preuzimanja informacija iz tokena");
            }

    
   Console.WriteLine($"Email iz tokena: {email}");
    


    // Logika za dobijanje korisničkih podataka
    var emailKey=$"email:{email}";
    
     if(!await _redisDb.KeyExistsAsync(emailKey)){
         
        return BadRequest("Pogresan email ili lozinka");
    }
    var existingUserId=await _redisDb.StringGetAsync(emailKey);
    string userKey=$"user:{existingUserId}";
    var hashEntries = await _redisDb.HashGetAllAsync(userKey);
    if (hashEntries == null || hashEntries.Length == 0)
    {
    return NotFound("Korisnik nije pronađen."); 
    Console.WriteLine("Korisnik nije pronadjen u bazi ");
    }

    var user= new User{
            UserId=hashEntries.FirstOrDefault(x=> x.Name=="UserId").Value,
            Ime=hashEntries.FirstOrDefault(x=> x.Name=="Ime").Value,
            Prezime=hashEntries.FirstOrDefault(x=> x.Name=="Prezime").Value,
            Email=hashEntries.FirstOrDefault(x=> x.Name=="Email").Value,
            Password=hashEntries.FirstOrDefault(x=> x.Name=="Password").Value,
            LastActiveAt=DateTime.Parse(hashEntries.FirstOrDefault(x=> x.Name=="LastActiveAt").Value)
            
     };
    if (user == null)
    {
        return NotFound(); // Ako korisnik nije pronađen, vraća 404
    }

    // Vraća podatke o korisniku, uključujući email i rolu
    return Ok(user);
}
[HttpGet("getChatsByAdmin/{idUser}")]
public async Task<IActionResult> GetChatsByAdmin(string idUser){
    try{
     //znaci izlvacim sve chatove, i gde se poklapa id admina sa id usera to vracam
        var server = _redisDb.Multiplexer.GetServer(_redisDb.Multiplexer.GetEndPoints().First());
        var chatKeys = server.Keys(pattern: $"chat:*").ToArray();

        var chats = new List<Chat>();
        foreach (var key in chatKeys)
        {
            var keyType = await _redisDb.KeyTypeAsync(key);
             if (keyType != RedisType.Hash)
              {
                  continue; //preskacem kljueceve koji nisu hash bacalo gresku
              }
            var hashEntries = await _redisDb.HashGetAllAsync(key);
            var adminId=hashEntries.FirstOrDefault(x=> x.Name=="AdminId").Value;
            if(adminId==idUser){
            var chat = new Chat
            {
                ChatId = hashEntries.FirstOrDefault(x => x.Name == "ChatId").Value,
                ChatName = hashEntries.FirstOrDefault(x => x.Name == "ChatName").Value,
                AdminId=hashEntries.FirstOrDefault(x=> x.Name=="AdminId").Value,
                ChatDescription = hashEntries.FirstOrDefault(x => x.Name == "ChatDescription").Value,
                Participants = hashEntries.FirstOrDefault(x => x.Name == "Participants").Value.ToString().Split(',').ToList()
            };
             chats.Add(chat);
            }
        }

        return Ok(chats);

    }
    catch(Exception e){
        return BadRequest(e.Message);
    }
}
[HttpGet("GetNewChats/{userId}")]
public async Task<IActionResult> GetNewChats(string userId){
    var server = _redisDb.Multiplexer.GetServer(_redisDb.Multiplexer.GetEndPoints().First());
    var chatKeys = server.Keys(pattern: $"chat:*").ToArray();

    var chats=new List<Chat>();
    foreach(var key in chatKeys){
        var keyType = await _redisDb.KeyTypeAsync(key);
        if (keyType != RedisType.Hash)
        {
             continue; // Preskočite ključeve koji nisu hash
        }

        //sad uzimam listu ucesnika
        var hashEntries = await _redisDb.HashGetAllAsync(key);
        var participants=hashEntries.FirstOrDefault(x => x.Name == "Participants").Value.ToString().Split(',',StringSplitOptions.RemoveEmptyEntries).ToList();

        if(!participants.Contains(userId)){
            var chat = new Chat
            {
                ChatId = hashEntries.FirstOrDefault(x => x.Name == "ChatId").Value,
                ChatName = hashEntries.FirstOrDefault(x => x.Name == "ChatName").Value,
                AdminId=hashEntries.FirstOrDefault(x=>x.Name=="AdminId").Value,
                ChatDescription = (hashEntries.FirstOrDefault(x => x.Name == "ChatDescription").Value),
                Participants = hashEntries.FirstOrDefault(x => x.Name == "Participants").Value.ToString().Split(',').ToList()
            };
            chats.Add(chat);
        }


    }
    return Ok(chats);
}
[HttpGet("getUser/{userId}")]
    public async Task<IActionResult> GetChatById(string userId)
    {
        string userKey = $"user:{userId}";

        if (!await _redisDb.KeyExistsAsync(userKey))
        {
            return NotFound("Chat not found.");
        }

        var hashEntries = await _redisDb.HashGetAllAsync(userKey);
        var user= new User{
            UserId=hashEntries.FirstOrDefault(x=> x.Name=="UserId").Value,
            Ime=hashEntries.FirstOrDefault(x=> x.Name=="Ime").Value,
            Prezime=hashEntries.FirstOrDefault(x=> x.Name=="Prezime").Value,
            Email=hashEntries.FirstOrDefault(x=> x.Name=="Email").Value,
            Password=hashEntries.FirstOrDefault(x=> x.Name=="Password").Value,
            LastActiveAt=DateTime.Parse(hashEntries.FirstOrDefault(x=> x.Name=="LastActiveAt").Value)
            
        };

        return Ok(user);
    }
}

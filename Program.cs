using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using StackExchange.Redis;
using Swashbuckle.AspNetCore.Filters;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();


builder.Services.AddHttpClient();

// Dodavanje registracije za Redis ConnectionMultiplexer

builder.Services.AddSingleton<RedisService>(sp => {
    var redisConnectionString="localhost:6379";
    return new RedisService(redisConnectionString);
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("CORS", policy =>
    {
        policy.AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials() //da bi front video cookies 
              .WithOrigins(
                           "http://localhost:3000", //valjda za front za React??
                           "https://localhost:3000",
                           "http://localhost:5185", //??
                           "https://localhost:5185",
                           "http://127.0.0.1:5185",
                           "https://127.0.0.1:5185");
    });
});

builder.Services.AddScoped<IUserService, UserService>(); //dodala

builder.Services.AddControllers(); // Ovo je bitno za rute
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddHttpContextAccessor(); //dodala
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
}).AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        ValidateAudience = false,
        ValidateIssuer = false,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
                builder.Configuration.GetSection("AppSettings:Token").Value!)),
        //da mapira tacno ovako
        //RoleClaimType = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"

    };
    options.Events = new JwtBearerEvents
{
    OnMessageReceived = context =>
    {
        var accessToken = context.Request.Query["access_token"];
        var path = context.HttpContext.Request.Path;

        if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs/chat"))
        {
            context.Token = accessToken;
        }
        return Task.CompletedTask;
    }
};
});
builder.Services.AddSignalR()
    // backplane je opcion, ostavi ako imaš više instanci ili planiraš scale-out
    .AddStackExchangeRedis("localhost:6379", opts => {
        opts.Configuration.ChannelPrefix = "chatapp";
    });

builder.Services.AddSwaggerGen(options => 
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.ApiKey,
        Name = "Authorization",
        In = ParameterLocation.Header,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        Description = "Unesite JWT token sa prefiksom 'Bearer '"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            new string[] { }
        }
    });
});


var app = builder.Build();
 // Mapira sve kontrolere
// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger(); // Učitaj Swagger middleware
    app.UseSwaggerUI(c =>  // Učitaj Swagger UI
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "My API V1");
        c.RoutePrefix = string.Empty;  // Ako želite da Swagger UI bude na osnovnoj stranici
    });
    
    
}



//app.UseHttpsRedirection();

app.UseCors("CORS");//dodala
app.MapHub<ChatApp.Hubs.ChatHub>("/hubs/chat");
app.UseAuthentication(); 
app.UseAuthorization();
app.MapControllers();
app.Run();


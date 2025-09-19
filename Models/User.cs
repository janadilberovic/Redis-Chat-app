using System;
using System.Collections.Generic;
namespace Models;

public class User
{
    public  string? UserId { get; set; } 
    public required string Ime { get; set; }
    public required string Prezime { get; set; }
    public required string Email { get; set; } 
    public required string Password { get; set; } 
    
    public DateTime LastActiveAt { get; set; } 

   
}

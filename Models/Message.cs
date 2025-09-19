namespace Models;
using System;
using System.Collections.Generic;

public class Message{

    public  string? MessageId {get; set;}
    public required string MessageContent {get; set;}
     public required string ChatId{get; set;}
    public required string SenderId{get; set;}
    public string? SenderName{get; set;}

    public DateTime? Timestamp{get; set;}
    
}
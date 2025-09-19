namespace Models;
using System;
using System.Collections.Generic;

public class Chat{

    public  string? ChatId{get; set;}
    public string? ChatName{get; set;} //za grupne chatove
    public string? AdminId{get; set;}
    public string ChatDescription{get; set;}

    public List<string> Participants{get; set;}

   


}
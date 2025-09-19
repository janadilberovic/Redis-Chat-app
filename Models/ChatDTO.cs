namespace Models;
using System;
using System.Collections.Generic;

public class ChatDTO{

  
    public string? ChatName{get; set;} //za grupne chatove
     
    public string ChatDescription{get; set;}

    public List<string> Participants{get; set;}

   


}
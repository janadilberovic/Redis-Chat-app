"use client";
import React from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '../popover';
import { SmileIcon } from 'lucide-react';
import Picker from "@emoji-mart/react"
import data from "@emoji-mart/data"

interface EmojiPickerProps {
	onChange: (emoji: string) => void;
}
const EmojiPicker = ({ onChange }: EmojiPickerProps) => {
  return (
   <Popover>
    <PopoverTrigger>
				<SmileIcon className='h-5 w-5 text-muted-foreground hover:text-foreground transition' />
			</PopoverTrigger>
			<PopoverContent className='w-full'>
				<Picker
					emojiSize={18}
					data={data}
					maxFrequentRows={1}
					onEmojiSelect={(emoji: any) => onChange(emoji.native)}
                    theme={"light"}
				/>
			</PopoverContent>
    </Popover>
  )
}

export default EmojiPicker

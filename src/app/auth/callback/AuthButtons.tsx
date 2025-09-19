"use client"
import { Button } from '@/components/ui/button';
import { LoginLink, RegisterLink } from '@kinde-oss/kinde-auth-nextjs/components';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react'

const AuthButtons = () => {
	const router = useRouter(); 

	return (
		<div className='flex gap-3 flex-1 md:flex-row flex-col relative z-50'>
			
			  <Button variant="darkblue" size="lg" onClick={()=>{
				 router.push('/auth/register')
			  }} >REGISTRUJ SE </Button>
			
			
				    <Button variant="pink" size="lg" onClick={()=>{
				 router.push('/auth/login')
			  }}>PRIJAVI SE </Button>
			
		</div>
	);
}

export default AuthButtons

import { useState } from 'react';
import type { OtpSentData, User } from '../types/auth.types';

export type RegisterStep = 'form' | 'otp' | 'success';


export function useRegisterFlow() {
  const [step, setStep] = useState<RegisterStep>('form');
  const [pendingOtp, setPendingOtp] = useState<OtpSentData | null>(null);
  const [verifiedUser, setVerifiedUser] = useState<User | null>(null);

  const handleOtpSent = (data: OtpSentData) => {
    setPendingOtp(data);
    setStep('otp');
  };

  const handleVerified = (user: User) => {
    setVerifiedUser(user);
    setPendingOtp(null);
    setStep('success');
  };

  const resetFlow = () => {
    setPendingOtp(null);
    setVerifiedUser(null);
    setStep('form');
  };

  return {
    step,
    pendingOtp,
    verifiedUser,
    handleOtpSent,
    handleVerified,
    resetFlow,
  };
}

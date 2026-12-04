import { type FormEvent, useState } from 'react';
import { REGISTER_VALIDATION_MESSAGES } from '../constants/authMessages';
import type { LoginPayload } from '../types/auth.types';
import { useLogin } from './useLogin';

export type LoginFieldName = keyof LoginPayload;
export type LoginFieldErrors = Partial<Record<LoginFieldName, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginFields(values: LoginPayload): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  const trimmedEmail = values.email.trim();

  if (!trimmedEmail) {
    errors.email = REGISTER_VALIDATION_MESSAGES.EMAIL_REQUIRED;
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = REGISTER_VALIDATION_MESSAGES.EMAIL_INVALID;
  }

  if (!values.password) {
    errors.password = REGISTER_VALIDATION_MESSAGES.PASSWORD_REQUIRED;
  }

  return errors;
}

const INITIAL_VALUES: LoginPayload = {
  email: '',
  password: '',
};

export function useLoginForm() {
  const [values, setValues] = useState<LoginPayload>(INITIAL_VALUES);
  const [clientErrors, setClientErrors] = useState<LoginFieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  const mutation = useLogin();

  const handleChange = (field: LoginFieldName, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));

    if (clientErrors[field]) {
      setClientErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }

    if (mutation.error) {
      mutation.reset();
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors = validateLoginFields(values);
    if (Object.keys(validationErrors).length > 0) {
      setClientErrors(validationErrors);
      return;
    }

    setClientErrors({});
    mutation.mutate({
      email: values.email.trim(),
      password: values.password,
    });
  };

  return {
    values,
    fieldErrors: clientErrors,
    showPassword,
    isPending: mutation.isPending,
    serverErrorMessage: mutation.error?.message ?? null,
    handleChange,
    togglePasswordVisibility,
    handleSubmit,
  };
}

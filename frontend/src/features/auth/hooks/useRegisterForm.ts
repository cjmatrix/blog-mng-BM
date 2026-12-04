import { type FormEvent, useMemo, useState } from 'react';
import { REGISTER_VALIDATION_MESSAGES } from '../constants/authMessages';
import type { OtpSentData, RegisterUserPayload } from '../types/auth.types';
import { useRegisterUser } from './useRegisterUser';

export type RegisterFieldName = keyof RegisterUserPayload;
export type RegisterFieldErrors = Partial<Record<RegisterFieldName, string>>;

export interface PasswordRuleStatus {
  id: string;
  label: string;
  met: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterFields(
  values: RegisterUserPayload,
): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {};
  const trimmedName = values.name.trim();
  const trimmedEmail = values.email.trim();

  if (!trimmedName) {
    errors.name = REGISTER_VALIDATION_MESSAGES.NAME_REQUIRED;
  } else if (trimmedName.length < 2) {
    errors.name = REGISTER_VALIDATION_MESSAGES.NAME_MIN;
  } else if (trimmedName.length > 100) {
    errors.name = REGISTER_VALIDATION_MESSAGES.NAME_MAX;
  }

  if (!trimmedEmail) {
    errors.email = REGISTER_VALIDATION_MESSAGES.EMAIL_REQUIRED;
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = REGISTER_VALIDATION_MESSAGES.EMAIL_INVALID;
  }

  if (!values.password) {
    errors.password = REGISTER_VALIDATION_MESSAGES.PASSWORD_REQUIRED;
  } else if (values.password.length < 8) {
    errors.password = REGISTER_VALIDATION_MESSAGES.PASSWORD_MIN;
  } else if (!/[A-Z]/.test(values.password)) {
    errors.password = REGISTER_VALIDATION_MESSAGES.PASSWORD_UPPERCASE;
  } else if (!/[a-z]/.test(values.password)) {
    errors.password = REGISTER_VALIDATION_MESSAGES.PASSWORD_LOWERCASE;
  } else if (!/[0-9]/.test(values.password)) {
    errors.password = REGISTER_VALIDATION_MESSAGES.PASSWORD_NUMBER;
  }

  return errors;
}

const INITIAL_VALUES: RegisterUserPayload = {
  name: '',
  email: '',
  password: '',
};

/**
 * Custom hook managing the registration form state, validation, and OTP dispatch.
 */
export function useRegisterForm(onOtpSent: (data: OtpSentData) => void) {
  const [values, setValues] = useState<RegisterUserPayload>(INITIAL_VALUES);
  const [clientErrors, setClientErrors] = useState<RegisterFieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  const mutation = useRegisterUser();

  const passwordRules = useMemo<PasswordRuleStatus[]>(
    () => [
      {
        id: 'minLength',
        label: 'At least 8 characters',
        met: values.password.length >= 8,
      },
      {
        id: 'uppercase',
        label: 'One uppercase letter',
        met: /[A-Z]/.test(values.password),
      },
      {
        id: 'lowercase',
        label: 'One lowercase letter',
        met: /[a-z]/.test(values.password),
      },
      {
        id: 'number',
        label: 'One number',
        met: /[0-9]/.test(values.password),
      },
    ],
    [values.password],
  );

  const serverFieldErrors = useMemo<RegisterFieldErrors>(() => {
    if (!mutation.error?.fieldErrors.length) {
      return {};
    }

    const mapped: RegisterFieldErrors = {};
    for (const item of mutation.error.fieldErrors) {
      if (
        item.field === 'name' ||
        item.field === 'email' ||
        item.field === 'password'
      ) {
        if (!mapped[item.field]) {
          mapped[item.field] = item.message;
        }
      }
    }
    return mapped;
  }, [mutation.error]);

  const fieldErrors: RegisterFieldErrors = {
    ...serverFieldErrors,
    ...clientErrors,
  };

  const handleChange = (field: RegisterFieldName, value: string) => {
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

    const validationErrors = validateRegisterFields(values);
    if (Object.keys(validationErrors).length > 0) {
      setClientErrors(validationErrors);
      return;
    }

    setClientErrors({});
    mutation.mutate(
      {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      },
      {
        onSuccess: (response) => {
          onOtpSent(response.data);
        },
      },
    );
  };

  const resetForm = () => {
    setValues(INITIAL_VALUES);
    setClientErrors({});
    setShowPassword(false);
    mutation.reset();
  };

  return {
    values,
    fieldErrors,
    passwordRules,
    showPassword,
    isPending: mutation.isPending,
    serverErrorMessage: mutation.error?.message ?? null,
    handleChange,
    togglePasswordVisibility,
    handleSubmit,
    resetForm,
  };
}

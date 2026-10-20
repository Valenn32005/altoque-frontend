export interface PasswordRequirementListProps {
  password: string;
}

interface Requirement {
  id: string;
  label: string;
  met: boolean;
}

export function getPasswordRequirements(password: string): Requirement[] {
  const allowedCharacters = password.length > 0 && /^[A-Za-z0-9/#$%]+$/.test(password);
  const hasSpecialCharacter = /[/#$%]/.test(password);

  return [
    {
      id: 'length',
      label: 'Entre 8 y 20 caracteres',
      met: password.length >= 8 && password.length <= 20,
    },
    {
      id: 'uppercase',
      label: 'Al menos una letra mayúscula',
      met: /[A-Z]/.test(password),
    },
    {
      id: 'lowercase',
      label: 'Al menos una letra minúscula',
      met: /[a-z]/.test(password),
    },
    {
      id: 'special-character',
      label: 'Al menos un carácter especial (/ # $ %)',
      met: hasSpecialCharacter,
    },
    {
      id: 'allowed-characters',
      label: 'Solo caracteres permitidos (/ # $ %)',
      met: allowedCharacters,
    },
  ];
}

export function PasswordRequirementList({ password }: PasswordRequirementListProps) {
  const requirements = getPasswordRequirements(password);

  return (
    <ul className="req" aria-label="Requisitos de la contraseña" aria-live="polite">
      {requirements.map((requirement) => (
        <li key={requirement.id} data-requirement={requirement.id} data-state={requirement.met ? 'met' : 'pending'}>
          {requirement.label}
        </li>
      ))}
    </ul>
  );
}

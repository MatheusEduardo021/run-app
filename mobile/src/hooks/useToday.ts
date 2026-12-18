import { useState } from 'react';

/**
 * Momento em que a tela foi aberta (timestamp).
 * Componentes React devem ser "puros": chamar Date.now() direto na
 * renderização daria um valor diferente a cada redesenho. Guardando o
 * valor em estado, ele fica estável enquanto a tela estiver aberta.
 */
export function useToday(): number {
  const [today] = useState(() => Date.now());
  return today;
}

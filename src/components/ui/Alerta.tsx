import { useEffect, useState } from 'react';
import { ModalAlerta, TipoAlerta } from '../modals/ModalAlerta';

// Reemplazo de Alert.alert con el estilo de la app: misma firma, así que basta cambiar el nombre.
// <AlertaHost /> va una sola vez en app/_layout.tsx.

type Boton = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type Pedido = { titulo: string; mensaje: string; botones: Boton[] };

let mostrar: ((p: Pedido) => void) | null = null;

const tipoDe = (titulo: string, botones: Boton[]): TipoAlerta => {
  if (botones.some((b) => b.style === 'destructive')) return 'error';
  if (botones.length > 1) return 'confirmacion';
  if (/error|no se pudo|fall/i.test(titulo)) return 'error';
  if (/éxito|exito|guardad|list[oa]|actualizad|complet|procesad/i.test(titulo)) return 'exito';
  return 'advertencia';
};

export const alerta = (titulo: string, mensaje = '', botones: Boton[] = []) => mostrar?.({ titulo, mensaje, botones });

export const AlertaHost = () => {
  const [pedido, setPedido] = useState<Pedido | null>(null);

  useEffect(() => {
    mostrar = setPedido;
    return () => {
      mostrar = null;
    };
  }, []);

  if (!pedido) return null;

  const cancelar = pedido.botones.find((b) => b.style === 'cancel');
  const principal = pedido.botones.find((b) => b !== cancelar);
  const cerrarCon = (boton?: Boton) => {
    setPedido(null);
    boton?.onPress?.();
  };

  return (
    <ModalAlerta
      visible
      tipo={tipoDe(pedido.titulo, pedido.botones)}
      titulo={pedido.titulo}
      mensaje={pedido.mensaje}
      textoBotonPrincipal={principal?.text ?? 'Aceptar'}
      textoBotonCancelar={cancelar?.text ?? 'Cancelar'}
      onClose={() => cerrarCon(cancelar ?? principal)}
      onConfirmar={cancelar ? () => cerrarCon(principal) : undefined}
    />
  );
};

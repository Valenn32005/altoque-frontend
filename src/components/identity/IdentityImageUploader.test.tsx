import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IdentityImageUploader } from './IdentityImageUploader';

const jpg = (name = 'f.jpg') => new File(['x'], name, { type: 'image/jpeg' });

describe('IdentityImageUploader', () => {
  afterEach(() => vi.restoreAllMocks());

  it('expone un input etiquetado con accept y sin capture', () => {
    render(
      <IdentityImageUploader
        kind="SELFIE"
        file={null}
        onSelect={vi.fn()}
        onRemove={vi.fn()}
      />
    );
    const input = screen.getByLabelText('Selfie con el gesto');
    expect(input).toHaveAttribute(
      'accept',
      '.jpg,.jpeg,.png,image/jpeg,image/png'
    );
    expect(input).not.toHaveAttribute('capture');
    expect(screen.getByRole('button', { name: /Adjuntar foto/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /selfie ahora|tomar/i })).not.toBeInTheDocument();
  });

  it('notifica la selección', () => {
    const onSelect = vi.fn();
    render(
      <IdentityImageUploader
        kind="DNI_FRONT"
        file={null}
        onSelect={onSelect}
        onRemove={vi.fn()}
      />
    );
    const file = jpg();
    fireEvent.change(screen.getByLabelText('Frente del DNI'), {
      target: { files: [file] },
    });
    expect(onSelect).toHaveBeenCalledWith('DNI_FRONT', file);
  });

  it('muestra vista previa y permite quitar', async () => {
    const onRemove = vi.fn();
    render(
      <IdentityImageUploader
        kind="DNI_BACK"
        file={jpg()}
        onSelect={vi.fn()}
        onRemove={onRemove}
      />
    );
    expect(
      screen.getByAltText('Vista previa del dorso del DNI')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Reemplazar/ })
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Quitar/ }));
    expect(onRemove).toHaveBeenCalledWith('DNI_BACK');
  });

  it('asocia el error con aria-describedby', () => {
    render(
      <IdentityImageUploader
        kind="DNI_FRONT"
        file={null}
        error="La foto del frente del DNI debe ser JPG, JPEG o PNG."
        onSelect={vi.fn()}
        onRemove={vi.fn()}
      />
    );
    const input = screen.getByLabelText('Frente del DNI');
    const alert = screen.getByRole('alert');
    expect(input).toHaveAttribute('aria-describedby', alert.id);
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('deshabilita los controles mientras se envía', () => {
    render(
      <IdentityImageUploader
        kind="DNI_FRONT"
        file={jpg()}
        disabled
        onSelect={vi.fn()}
        onRemove={vi.fn()}
      />
    );
    screen
      .getAllByRole('button')
      .forEach((button) => expect(button).toBeDisabled());
  });

  it('revoca el Object URL al reemplazar, quitar el archivo y desmontar', () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    const props = {
      kind: 'SELFIE' as const,
      onSelect: vi.fn(),
      onRemove: vi.fn(),
    };
    const { rerender, unmount } = render(
      <IdentityImageUploader {...props} file={jpg('a.jpg')} />
    );
    rerender(<IdentityImageUploader {...props} file={jpg('b.jpg')} />);
    expect(revoke).toHaveBeenCalledTimes(1);
    rerender(<IdentityImageUploader {...props} file={null} />);
    expect(revoke).toHaveBeenCalledTimes(2);
    rerender(<IdentityImageUploader {...props} file={jpg('c.jpg')} />);
    unmount();
    expect(revoke).toHaveBeenCalledTimes(3);
  });

  it('muestra una ilustración del lado del DNI solicitado y ninguna para la selfie', () => {
    const props = { file: null, onSelect: vi.fn(), onRemove: vi.fn() };
    const { rerender } = render(<IdentityImageUploader kind="DNI_FRONT" {...props} />);
    expect(screen.getByTestId('dni-illustration-front')).toBeInTheDocument();
    rerender(<IdentityImageUploader kind="DNI_BACK" {...props} />);
    expect(screen.getByTestId('dni-illustration-back')).toBeInTheDocument();
    rerender(<IdentityImageUploader kind="SELFIE" {...props} />);
    expect(screen.queryByTestId(/dni-illustration/)).not.toBeInTheDocument();
  });
});

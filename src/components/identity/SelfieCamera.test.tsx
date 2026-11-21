import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IdentityImageUploader } from './IdentityImageUploader';

function fakeStream() {
  const stop = vi.fn();
  return { stream: { getTracks: () => [{ stop }] } as unknown as MediaStream, stop };
}

function mockCamera(getUserMedia: () => Promise<MediaStream>) {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  });
}

describe('Selfie con cámara en vivo', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, value: 640 });
    Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', { configurable: true, value: 480 });
  });

  afterEach(() => vi.restoreAllMocks());

  it('solo la selfie ofrece sacarse la foto en el momento, al lado de adjuntar', () => {
    const props = { file: null, onSelect: vi.fn(), onRemove: vi.fn() };
    const { rerender } = render(<IdentityImageUploader kind="SELFIE" {...props} />);
    expect(screen.getByRole('button', { name: /Adjuntar o tomar foto/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sacarme la selfie ahora' })).toBeInTheDocument();

    rerender(<IdentityImageUploader kind="DNI_FRONT" {...props} />);
    expect(screen.queryByRole('button', { name: 'Sacarme la selfie ahora' })).not.toBeInTheDocument();
  });

  it('abre la cámara, saca la foto y la entrega como archivo JPG', async () => {
    const user = userEvent.setup();
    const { stream, stop } = fakeStream();
    mockCamera(() => Promise.resolve(stream));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      callback(new Blob(['x'], { type: 'image/jpeg' }));
    });
    const onSelect = vi.fn();
    render(<IdentityImageUploader kind="SELFIE" file={null} onSelect={onSelect} onRemove={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Sacarme la selfie ahora' }));
    expect(await screen.findByTestId('selfie-camera')).toBeInTheDocument();
    const shoot = screen.getByRole('button', { name: 'Sacar foto' });
    await waitFor(() => expect(shoot).toBeEnabled());
    await user.click(shoot);

    expect(onSelect).toHaveBeenCalledTimes(1);
    const [kind, file] = onSelect.mock.calls[0] as [string, File];
    expect(kind).toBe('SELFIE');
    expect(file.name).toBe('selfie.jpg');
    expect(file.type).toBe('image/jpeg');
    // Al terminar se cierra la cámara y se libera el dispositivo.
    expect(screen.queryByTestId('selfie-camera')).not.toBeInTheDocument();
    expect(stop).toHaveBeenCalled();
  });

  it('cerrar la cámara libera el dispositivo sin elegir ninguna foto', async () => {
    const user = userEvent.setup();
    const { stream, stop } = fakeStream();
    mockCamera(() => Promise.resolve(stream));
    const onSelect = vi.fn();
    render(<IdentityImageUploader kind="SELFIE" file={null} onSelect={onSelect} onRemove={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Sacarme la selfie ahora' }));
    await screen.findByTestId('selfie-camera');
    await user.click(screen.getByRole('button', { name: 'Cerrar cámara' }));

    expect(screen.queryByTestId('selfie-camera')).not.toBeInTheDocument();
    expect(stop).toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('si no hay permiso o cámara muestra un error y permite seguir adjuntando', async () => {
    const user = userEvent.setup();
    mockCamera(() => Promise.reject(new Error('denied')));
    render(<IdentityImageUploader kind="SELFIE" file={null} onSelect={vi.fn()} onRemove={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Sacarme la selfie ahora' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/No pudimos acceder a la cámara/);
    expect(screen.queryByRole('button', { name: 'Sacar foto' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cerrar cámara' }));
    expect(screen.getByRole('button', { name: /Adjuntar o tomar foto/ })).toBeInTheDocument();
  });
});

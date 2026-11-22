/**
 * Tests del chat interno (US 9, extendido en US 16): bandeja, thread con
 * polling, envío de texto e imágenes, validación local, lightbox y modo
 * solo lectura.
 */
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { chatService } from '../services/chatService';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import {
  ChatApiError,
  type ChatAttachment,
  type ChatMessage,
  type ConversationSummary,
} from '../types/chat';
import { ChatPage } from './ChatPage';

vi.mock('../services/chatService', () => ({
  chatService: {
    listConversations: vi.fn(),
    listMessages: vi.fn(),
    sendMessage: vi.fn(),
    sendImage: vi.fn(),
  },
}));

const mockedChatService = chatService as unknown as {
  listConversations: ReturnType<typeof vi.fn>;
  listMessages: ReturnType<typeof vi.fn>;
  sendMessage: ReturnType<typeof vi.fn>;
  sendImage: ReturnType<typeof vi.fn>;
};

const conversation: ConversationSummary = {
  id: 15,
  serviceRequestId: 2003,
  serviceRequestTitle: 'Reparación de parches',
  counterpartUserId: 10,
  counterpartName: 'Profesional Contratado',
  myRole: 'CLIENT',
  lastMessageType: 'TEXT',
  lastMessagePreview: '¿Cuándo podés empezar?',
  lastMessageAt: '2026-10-30T21:05:00Z',
  createdAt: '2026-10-30T21:00:00Z',
  counterpartOnline: true,
};

const message: ChatMessage = {
  id: 900,
  conversationId: 15,
  senderUserId: 303,
  mine: true,
  type: 'TEXT',
  content: '¿Cuándo podés empezar?',
  attachment: null,
  readAt: null,
  createdAt: '2026-10-30T21:05:00Z',
};

const imageMessage: ChatMessage = {
  id: 901,
  conversationId: 15,
  senderUserId: 303,
  mine: true,
  type: 'IMAGE',
  content: null,
  attachment: {
    imageUrl: 'http://localhost:8080/media/falla-bano.jpg',
    contentType: 'image/jpeg',
    sizeBytes: 3 * 1024 * 1024,
    originalFilename: 'falla-bano.jpg',
  } satisfies ChatAttachment,
  readAt: null,
  createdAt: '2026-10-30T21:06:00Z',
};

function createImageFile(): File {
  const file = new File(['x'], 'falla-bano.jpg', { type: 'image/jpeg' });
  Object.defineProperty(file, 'size', { value: 3 * 1024 * 1024 });
  return file;
}

function createGifFile(): File {
  const file = new File(['x'], 'falla.gif', { type: 'image/gif' });
  Object.defineProperty(file, 'size', { value: 1024 });
  return file;
}

function createOversizedFile(): File {
  const file = new File(['x'], 'falla.jpg', { type: 'image/jpeg' });
  Object.defineProperty(file, 'size', { value: 6 * 1024 * 1024 });
  return file;
}

function renderPage(initialEntry = '/chat') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <ChatPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ChatPage (US 9, extendido en US 16)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 303,
        fullName: 'Cliente',
        email: 'cliente@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-789',
        authenticatedAt: Date.now(),
      }),
    );
    mockedChatService.listConversations.mockResolvedValue([conversation]);
    mockedChatService.listMessages.mockResolvedValue([message]);
    mockedChatService.sendMessage.mockResolvedValue({
      ...message,
      id: 901,
      content: 'Mañana a la mañana.',
    });
    mockedChatService.sendImage.mockResolvedValue(imageMessage);
  });

  it('lista las conversaciones con contraparte, solicitud y vista previa', async () => {
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Mensajes' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Profesional Contratado')).toBeInTheDocument();
    expect(screen.getByText('Reparación de parches')).toBeInTheDocument();
    expect(
      screen.getAllByTestId('chat-conversation-item').length,
    ).toBeGreaterThan(0);
  });

  it('muestra el estado vacío sin conversaciones para el cliente', async () => {
    mockedChatService.listConversations.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Todavía no tenés conversaciones')).toBeInTheDocument();
    expect(
      screen.getByText('Cuando aceptes una cotización se abre el chat con el profesional.'),
    ).toBeInTheDocument();
  });

  it('muestra el estado vacío con el texto del profesional', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 404,
        fullName: 'Profesional',
        email: 'profesional@altoque.com',
        role: 'PROFESSIONAL',
        professionalProfileImageUrl: null,
        token: 'jwt-token-456',
        authenticatedAt: Date.now(),
      }),
    );
    mockedChatService.listConversations.mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText('Cuando te acepten una cotización se abre el chat con el cliente.'),
    ).toBeInTheDocument();
  });

  it('abre el thread por query param y envía un mensaje', async () => {
    renderPage('/chat?conversation=15');

    expect(await screen.findByTestId('chat-message')).toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Mensajes del chat')).getByText(
        '¿Cuándo podés empezar?',
      ),
    ).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Nuevo mensaje'),
      'Mañana a la mañana.',
    );
    await userEvent.click(screen.getByTestId('send-chat-message'));

    await waitFor(() => {
      expect(mockedChatService.sendMessage).toHaveBeenCalledWith(
        15,
        'Mañana a la mañana.',
      );
    });
  });

  it('no mezcla los mensajes al cambiar de conversación', async () => {
    const otherConversation: ConversationSummary = {
      ...conversation,
      id: 16,
      serviceRequestId: 2004,
      serviceRequestTitle: 'Otra solicitud',
      counterpartName: 'Otro Profesional',
      lastMessagePreview: 'Mensaje de la otra conversación',
    };
    const otherMessage: ChatMessage = {
      ...message,
      id: 950,
      conversationId: 16,
      content: 'Mensaje de la otra conversación',
    };
    mockedChatService.listConversations.mockResolvedValue([
      conversation,
      otherConversation,
    ]);
    mockedChatService.listMessages.mockImplementation((id: number) =>
      Promise.resolve(id === 15 ? [message] : [otherMessage]),
    );

    renderPage('/chat?conversation=15');

    const getThread = () => within(screen.getByLabelText('Mensajes del chat'));

    expect(
      await getThread().findByText('¿Cuándo podés empezar?'),
    ).toBeInTheDocument();

    const otherItem = screen
      .getAllByTestId('chat-conversation-item')
      .find((item) => within(item).queryByText('Otro Profesional') !== null);

    if (!otherItem) {
      throw new Error('No se encontró la conversación 16');
    }

    await userEvent.click(otherItem);

    expect(
      await getThread().findByText('Mensaje de la otra conversación'),
    ).toBeInTheDocument();
    expect(
      getThread().queryByText('¿Cuándo podés empezar?'),
    ).not.toBeInTheDocument();
  });

  it('no permite enviar mensajes vacíos', async () => {
    renderPage('/chat?conversation=15');

    const sendButton = await screen.findByTestId('send-chat-message');
    expect(sendButton).toBeDisabled();
    expect(mockedChatService.sendMessage).not.toHaveBeenCalled();
  });

  it('envía una imagen adjunta y la renderiza como miniatura', async () => {
    renderPage('/chat?conversation=15');

    expect(await screen.findByTestId('chat-message')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('chat-image-input'), {
      target: { files: [createImageFile()] },
    });

    await waitFor(() => {
      expect(mockedChatService.sendImage).toHaveBeenCalled();
    });

    expect(
      await screen.findByTestId('chat-message-image'),
    ).toBeInTheDocument();
  });

  it('muestra un error y no envía un adjunto con formato no permitido', async () => {
    renderPage('/chat?conversation=15');

    expect(await screen.findByTestId('chat-image-input')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('chat-attach-image'));

    fireEvent.change(screen.getByTestId('chat-image-input'), {
      target: { files: [createGifFile()] },
    });

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes .jpg, .jpeg, .png o .webp.'),
    ).toBeInTheDocument();
    expect(mockedChatService.sendImage).not.toHaveBeenCalled();
  });

  it('muestra un error y no envía un adjunto superior a 5 MB', async () => {
    renderPage('/chat?conversation=15');

    expect(await screen.findByTestId('chat-image-input')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('chat-attach-image'));

    fireEvent.change(screen.getByTestId('chat-image-input'), {
      target: { files: [createOversizedFile()] },
    });

    expect(
      await screen.findByText('La imagen supera el tamaño máximo permitido de 5 MB.'),
    ).toBeInTheDocument();
    expect(mockedChatService.sendImage).not.toHaveBeenCalled();
  });

  it('abre y cierra el lightbox de la imagen del chat', async () => {
    mockedChatService.listMessages.mockResolvedValue([imageMessage]);
    renderPage('/chat?conversation=15');

    const image = await screen.findByTestId('chat-message-image');
    await userEvent.click(image);

    expect(screen.getByTestId('chat-image-dialog')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByTestId('chat-image-dialog')).not.toBeInTheDocument();
  });

  it('pasa a modo solo lectura ante un conflicto de contratación', async () => {
    mockedChatService.sendMessage.mockRejectedValue(
      new ChatApiError(
        'La contratación finalizó o fue cancelada: el chat es de solo lectura.',
        'CHAT_READ_ONLY',
        409,
      ),
    );

    renderPage('/chat?conversation=15');

    expect(await screen.findByTestId('chat-message')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Nuevo mensaje'), 'Hola');
    await userEvent.click(screen.getByTestId('send-chat-message'));

    expect(
      await screen.findByTestId('chat-read-only-notice'),
    ).toHaveTextContent('La contratación finalizó o fue cancelada');
    expect(screen.getByTestId('chat-read-only-notice')).toBeInTheDocument();
    expect(mockedChatService.sendMessage).toHaveBeenCalledTimes(1);
  });

  it('renderiza mensajes con enlaces a mapas en pestaña nueva', async () => {
    mockedChatService.listMessages.mockResolvedValue([
      {
        ...message,
        id: 902,
        type: 'TEXT',
        content: 'Av. Corrientes 1234, piso 3.',
      },
      {
        ...message,
        id: 903,
        senderUserId: 10,
        type: 'TEXT',
        content: 'Mirá el mapa: https://maps.google.com/?q=Corrientes+1234',
      },
    ]);

    renderPage('/chat?conversation=15');

    expect(
      await screen.findByText('Av. Corrientes 1234, piso 3.'),
    ).toBeInTheDocument();

    const mapLink = screen.getByRole('link', { name: 'https://maps.google.com/?q=Corrientes+1234' });
    expect(mapLink).toHaveAttribute('href', 'https://maps.google.com/?q=Corrientes+1234');
    expect(mapLink).toHaveAttribute('target', '_blank');
    expect(mapLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('no genera enlaces para mensajes sin URL', async () => {
    mockedChatService.listMessages.mockResolvedValue([
      { ...message, id: 904, type: 'TEXT', content: 'Sin link acá.' },
    ]);

    renderPage('/chat?conversation=15');

    expect(await screen.findByText('Sin link acá.')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /maps\.google\.com/ }),
    ).not.toBeInTheDocument();
  });

  it('muestra la cabecera del hilo con servicio y presencia', async () => {
    renderPage('/chat?conversation=15');

    expect(await screen.findByTestId('chat-message')).toBeInTheDocument();
    expect(
      screen.getByText('Reparación de parches · Cotización aceptada'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('chat-presence')).toHaveTextContent('En línea');
  });

  it('muestra el trabajo a realizar en cursiva en la cabecera y en la lista', async () => {
    renderPage('/chat?conversation=15');

    await screen.findByTestId('chat-message');
    expect(screen.getByText('Reparación de parches · Cotización aceptada')).toHaveClass('italic');
    expect(screen.getAllByText('Reparación de parches').some((el) => el.classList.contains('italic'))).toBe(true);
  });

  it('adjunta varias fotos y marca los archivos inválidos', async () => {
    renderPage('/chat?conversation=15');
    await screen.findByTestId('chat-message');
    await userEvent.click(screen.getByTestId('chat-attach-image'));

    const pdf = new File(['x'], 'medidas.pdf', { type: 'application/pdf' });
    Object.defineProperty(pdf, 'size', { value: 800 * 1024 });

    fireEvent.change(screen.getByTestId('chat-image-input'), {
      target: { files: [createImageFile(), pdf, createOversizedFile()] },
    });

    await waitFor(() => {
      expect(mockedChatService.sendImage).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText(/medidas\.pdf/)).toBeInTheDocument();
    expect(
      screen.getByText(
        'Formato no permitido. Solo se aceptan imágenes .jpg, .jpeg, .png o .webp.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('La imagen supera el tamaño máximo permitido de 5 MB.'),
    ).toBeInTheDocument();
  });

  it('comparte una ubicación como mensaje de texto', async () => {
    renderPage('/chat?conversation=15');
    await screen.findByTestId('chat-message');

    await userEvent.click(screen.getByTestId('chat-location-toggle'));
    await userEvent.type(
      screen.getByTestId('chat-location-input'),
      'Timbre 3B, Av. Corrientes 1234',
    );
    await userEvent.click(screen.getByTestId('chat-location-send'));

    await waitFor(() => {
      expect(mockedChatService.sendMessage).toHaveBeenCalledWith(
        15,
        'Timbre 3B, Av. Corrientes 1234',
      );
    });
    await waitFor(() => {
      expect(
        screen.queryByTestId('chat-location-panel'),
      ).not.toBeInTheDocument();
    });
  });

  describe('colores por rol', () => {
    function setRole(role: 'CLIENT' | 'PROFESSIONAL') {
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          id: 303,
          fullName: role === 'CLIENT' ? 'Cliente' : 'Profesional',
          email: 'usuario@altoque.com',
          role,
          token: 'jwt-token-789',
          authenticatedAt: Date.now(),
        }),
      );
      mockedChatService.listConversations.mockResolvedValue([{ ...conversation, myRole: role }]);
    }

    it('el profesional ve el ícono del estado vacío en azul, no en verde', async () => {
      setRole('PROFESSIONAL');
      renderPage('/chat');

      const heading = await screen.findByRole('heading', { name: 'Elegí una conversación' });
      const iconBox = heading.previousElementSibling as HTMLElement;
      expect(iconBox.className).toMatch(/text-brand-blue/);
      expect(iconBox.className).not.toMatch(/green/);
    });

    it('el cliente conserva el ícono del estado vacío en verde', async () => {
      setRole('CLIENT');
      renderPage('/chat');

      const heading = await screen.findByRole('heading', { name: 'Elegí una conversación' });
      expect((heading.previousElementSibling as HTMLElement).className).toMatch(/text-brand-green/);
    });

    it('el profesional ve en azul la conversación seleccionada, sus mensajes y el estado "En línea"', async () => {
      setRole('PROFESSIONAL');
      const { container } = renderPage('/chat?conversation=15');

      const selected = await screen.findByRole('link', { current: 'page' });
      expect(selected.className).toMatch(/bg-brand-blue-tint/);
      expect(selected.className).not.toMatch(/green/);

      const bubble = await waitFor(() => {
        const element = container.querySelector('.rounded-br-lg') as HTMLElement | null;
        expect(element).not.toBeNull();
        return element as HTMLElement;
      });
      expect(bubble.className).toMatch(/bg-brand-blue/);
      expect(bubble.className).not.toMatch(/green/);

      expect(screen.getByTestId('chat-presence').className).toMatch(/text-brand-blue/);
      expect(screen.getByTestId('chat-presence').className).not.toMatch(/green/);
    });

    it('el cliente conserva en verde la conversación seleccionada, sus mensajes y el estado "En línea"', async () => {
      setRole('CLIENT');
      const { container } = renderPage('/chat?conversation=15');

      const selected = await screen.findByRole('link', { current: 'page' });
      expect(selected.className).toMatch(/bg-brand-green-tint/);

      await waitFor(() => {
        expect((container.querySelector('.rounded-br-lg') as HTMLElement | null)?.className).toMatch(
          /bg-brand-green/,
        );
      });
      expect(screen.getByTestId('chat-presence').className).toMatch(/text-brand-green/);
    });

    it('las iniciales del avatar de la contraparte son azules para el profesional y verdes para el cliente', async () => {
      setRole('PROFESSIONAL');
      const professional = renderPage('/chat?conversation=15');
      const professionalAvatars = await screen.findAllByTestId('chat-avatar');
      for (const avatar of professionalAvatars) {
        expect(avatar.className).toMatch(/text-brand-blue/);
        expect(avatar.className).not.toMatch(/green/);
      }
      professional.unmount();

      setRole('CLIENT');
      renderPage('/chat?conversation=15');
      const clientAvatars = await screen.findAllByTestId('chat-avatar');
      for (const avatar of clientAvatars) {
        expect(avatar.className).toMatch(/text-brand-green/);
        expect(avatar.className).not.toMatch(/blue/);
      }
    });

    it('el compositor del profesional usa azul en los controles y el anillo de foco del campo', async () => {
      setRole('PROFESSIONAL');
      renderPage('/chat?conversation=15');

      const field = await screen.findByPlaceholderText(/mensaje/i);
      expect(field.className).toMatch(/focus:ring-brand-blue/);
      expect(field.className).not.toMatch(/green/);
    });
  });
});

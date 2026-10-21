import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useMyProfessionalProfile } from '../hooks/useMyProfessionalProfile';
import { useCredentialDocument } from '../hooks/useCredentialDocument';
import { ClientProfileEditForm } from '../components/profile/edit/ClientProfileEditForm';
import { ProfessionalProfileEditForm } from '../components/profile/edit/ProfessionalProfileEditForm';
import { CredentialsEditList } from '../components/profile/edit/CredentialsEditList';
import { CredentialFormModal } from '../components/profile/edit/CredentialFormModal';
import { DocumentUploadModal } from '../components/profile/edit/DocumentUploadModal';
import { DocumentViewerModal } from '../components/profile/DocumentViewerModal';
import type {
  CreateCredentialRequest,
  Credential,
} from '../types/professional';

function EditClientProfileView() {
  const navigate = useNavigate();
  return <ClientProfileEditForm onCancel={() => navigate('/mi-perfil')} />;
}

function EditProfessionalProfileView() {
  const navigate = useNavigate();
  const proHook = useMyProfessionalProfile();
  const docHook = useCredentialDocument();

  const [isCredentialModalOpen, setIsCredentialModalOpen] = useState(false);
  const [credentialForUpload, setCredentialForUpload] = useState<Credential | null>(null);
  const [viewingCredentialTitle, setViewingCredentialTitle] = useState('Comprobante de credencial');
  const [isDocViewerOpen, setIsDocViewerOpen] = useState(false);

  const { profile, addCredential, uploadDocument } = proHook;

  const handleAddCredential = async (data: CreateCredentialRequest) => {
    return await addCredential(data);
  };

  const handleUploadDocument = async (credentialId: string, file: File) => {
    return await uploadDocument(credentialId, file);
  };

  const handleViewDocument = (credential: Credential) => {
    if (!profile) return;
    setViewingCredentialTitle(credential.title);
    setIsDocViewerOpen(true);
    docHook.fetchDocument(profile.id, credential.id);
  };

  const handleCloseDocViewer = () => {
    setIsDocViewerOpen(false);
    docHook.closeDocument();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Formulario principal de edición técnica */}
      <ProfessionalProfileEditForm
        hook={proHook}
        onCancel={() => navigate('/mi-perfil')}
      />

      {/* Lista de credenciales técnicas y gestión documental */}
      <CredentialsEditList
        credentials={profile?.credentials ?? []}
        onAddCredentialClick={() => setIsCredentialModalOpen(true)}
        onUploadDocumentClick={(cred) => setCredentialForUpload(cred)}
        onViewDocumentClick={handleViewDocument}
        disabled={proHook.isSubmitting}
      />

      {/* Modal para declarar nueva credencial */}
      <CredentialFormModal
        isOpen={isCredentialModalOpen}
        onClose={() => setIsCredentialModalOpen(false)}
        onSubmit={handleAddCredential}
        isSubmitting={proHook.isSubmitting}
      />

      {/* Modal para subir comprobante respaldatorio */}
      <DocumentUploadModal
        isOpen={Boolean(credentialForUpload)}
        credential={credentialForUpload}
        onClose={() => setCredentialForUpload(null)}
        onUpload={handleUploadDocument}
        isUploading={proHook.isSubmitting}
      />

      {/* Visor modal para visualizar comprobante descargado */}
      <DocumentViewerModal
        isOpen={isDocViewerOpen}
        title={viewingCredentialTitle}
        blobUrl={docHook.blobUrl}
        isLoading={docHook.isLoading}
        errorMessage={docHook.errorMessage}
        onClose={handleCloseDocViewer}
      />
    </div>
  );
}

export function EditProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (user?.role === undefined) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-xl border border-brand-line bg-white p-8 text-center shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-brand-ink">
          Para ver tu perfil necesitamos que vuelvas a iniciar sesión
        </h2>
        <p className="mb-6 text-sm text-brand-muted">
          Para acceder a esta sección se requiere actualizar los datos de tu sesión activa.
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="w-full rounded-lg bg-brand-blue px-4 py-2.5 font-bold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Iniciar sesión
        </button>
      </div>
    );
  }

  if (user.role === 'CLIENT') {
    return <EditClientProfileView />;
  }

  return <EditProfessionalProfileView />;
}

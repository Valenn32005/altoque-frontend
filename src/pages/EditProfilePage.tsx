import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useMyProfessionalProfile } from '../hooks/useMyProfessionalProfile';
import { useCredentialDocument } from '../hooks/useCredentialDocument';
import { ClientProfileEditForm } from '../components/profile/edit/ClientProfileEditForm';
import { ProfessionalProfileEditForm } from '../components/profile/edit/ProfessionalProfileEditForm';
import { ProfessionalScheduleSection } from '../components/profile/ProfessionalScheduleSection';
import { CredentialsEditList } from '../components/profile/edit/CredentialsEditList';
import { CredentialFormModal } from '../components/profile/edit/CredentialFormModal';
import { CredentialDeleteDialog } from '../components/profile/edit/CredentialDeleteDialog';
import { DeleteAccountSection } from '../components/profile/edit/DeleteAccountSection';
import { DocumentUploadModal } from '../components/profile/edit/DocumentUploadModal';
import { DocumentViewerModal } from '../components/profile/DocumentViewerModal';
import { PROFESSIONAL_BANK_ACCOUNT_PATH } from '../constants/routes';
import type {
  CreateCredentialRequest,
  Credential,
} from '../types/professional';
import { PageContainer } from '../components/ui/PageContainer';

function EditClientProfileView() {
  const navigate = useNavigate();
  return (
    <PageContainer variant="reading" className="space-y-8">
      <ClientProfileEditForm onCancel={() => navigate('/mi-perfil')} />

      {/* Baja de cuenta al final de la página */}
      <DeleteAccountSection />
    </PageContainer>
  );
}

function EditProfessionalProfileView() {
  const navigate = useNavigate();
  const proHook = useMyProfessionalProfile();
  const docHook = useCredentialDocument();

  const [isCredentialModalOpen, setIsCredentialModalOpen] = useState(false);
  const [credentialToEdit, setCredentialToEdit] = useState<Credential | null>(null);
  const [credentialToDelete, setCredentialToDelete] = useState<Credential | null>(null);
  const [credentialForUpload, setCredentialForUpload] = useState<Credential | null>(null);
  const [viewingCredentialTitle, setViewingCredentialTitle] = useState('Comprobante de credencial');
  const [isDocViewerOpen, setIsDocViewerOpen] = useState(false);

  const { profile, addCredential, updateCredential, deleteCredential, uploadDocument } = proHook;

  const handleOpenCreateCredential = () => {
    setCredentialToEdit(null);
    setIsCredentialModalOpen(true);
  };

  const handleOpenEditCredential = (credential: Credential) => {
    setCredentialToEdit(credential);
    setIsCredentialModalOpen(true);
  };

  const handleCloseCredentialModal = () => {
    setIsCredentialModalOpen(false);
    setCredentialToEdit(null);
  };

  const handleSaveCredential = async (data: CreateCredentialRequest) => {
    if (credentialToEdit) {
      return await updateCredential(credentialToEdit.id, data);
    }
    return await addCredential(data);
  };

  const handleConfirmDeleteCredential = async () => {
    if (!credentialToDelete) {
      return;
    }

    const deleted = await deleteCredential(credentialToDelete.id);
    if (deleted) {
      setCredentialToDelete(null);
    }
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
    <PageContainer variant="reading" className="space-y-8">
      {/* Formulario principal de edición técnica */}
      <ProfessionalProfileEditForm
        hook={proHook}
        onCancel={() => navigate('/mi-perfil')}
      />

      {/* US 13: acceso a la cuenta bancaria donde se transfieren las liquidaciones */}
      <section
        aria-label="Cuenta bancaria"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-brand-line bg-white p-5 shadow-sm"
      >
        <div>
          <h2 className="font-heading text-base font-bold text-slate-900">Cuenta bancaria</h2>
          <p className="mt-1 text-sm text-slate-600">
            Vinculá tu CBU o alias para recibir las liquidaciones de tus servicios.
          </p>
        </div>
        <Link
          to={PROFESSIONAL_BANK_ACCOUNT_PATH}
          data-testid="edit-profile-bank-account-link"
          className="inline-flex items-center justify-center rounded-md bg-brand-blue px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-blue-dark"
        >
          Gestionar cuenta bancaria
        </Link>
      </section>

      {/* Agenda semanal para alertas de solicitudes urgentes (US 19A) */}
      <ProfessionalScheduleSection />

      {/* Certificaciones y matrículas en formato de tarjetas de texto */}
      <CredentialsEditList
        credentials={profile?.credentials ?? []}
        onAddCredentialClick={handleOpenCreateCredential}
        onEditCredentialClick={handleOpenEditCredential}
        onDeleteCredentialClick={(cred) => setCredentialToDelete(cred)}
        onUploadDocumentClick={(cred) => setCredentialForUpload(cred)}
        onViewDocumentClick={handleViewDocument}
        disabled={proHook.isSubmitting}
      />

      {/* Modal para crear o editar una certificación o matrícula */}
      <CredentialFormModal
        isOpen={isCredentialModalOpen}
        credential={credentialToEdit}
        onClose={handleCloseCredentialModal}
        onSubmit={handleSaveCredential}
        isSubmitting={proHook.isSubmitting}
      />

      {/* Confirmación de eliminación */}
      <CredentialDeleteDialog
        credential={credentialToDelete}
        isDeleting={proHook.isSubmitting}
        onCancel={() => setCredentialToDelete(null)}
        onConfirm={handleConfirmDeleteCredential}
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

      {/* Baja de cuenta al final de la página */}
      <DeleteAccountSection />
    </PageContainer>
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

  if (user.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  if (user.role === 'CLIENT') {
    return <EditClientProfileView />;
  }

  return <EditProfessionalProfileView />;
}
